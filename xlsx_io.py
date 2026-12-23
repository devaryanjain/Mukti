"""Minimal pure-Python CSV and XLSX reader/writer for Mukti staff imports & exports.

Zero external dependencies: uses stdlib csv, io, zipfile, and xml.etree.ElementTree.
Includes formula-injection protection for spreadsheet exports.
"""

import csv
import io
import re
import zipfile
import unicodedata
import xml.etree.ElementTree as ET
from xml.sax.saxutils import escape as xml_escape

_NS_MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"


def _safe_cell(value) -> str:
    s = "" if value is None else str(value)
    normalized = unicodedata.normalize("NFKC", s).lstrip("\ufeff\u200b")
    if re.match(r"^\s*[=+\-@]", normalized) or s.startswith(("\t", "\r", "\n")):
        return "'" + s
    return s


def write_csv_bytes(headers: list[str], rows: list[list]) -> bytes:
    buf = io.StringIO()
    writer = csv.writer(buf, lineterminator="\r\n")
    writer.writerow([_safe_cell(h) for h in headers])
    for row in rows:
        writer.writerow([_safe_cell(v) for v in row])
    return ("\ufeff" + buf.getvalue()).encode("utf-8")


def _col_name(idx: int) -> str:
    name = ""
    n = idx + 1
    while n > 0:
        n, rem = divmod(n - 1, 26)
        name = chr(65 + rem) + name
    return name


def write_xlsx_bytes(
    headers: list[str], rows: list[list], sheet_name: str = "Mukti"
) -> bytes:
    """Create a clean OOXML .xlsx workbook from headers and rows."""
    safe_sheet = re.sub(r"[\\/*?:\[\]]", " ", sheet_name).strip()[:31] or "Mukti"
    all_rows = [headers, *rows]
    sheet_lines = [
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
        f'<worksheet xmlns="{_NS_MAIN}"><sheetData>',
    ]
    for ri, row in enumerate(all_rows, 1):
        sheet_lines.append(f'<row r="{ri}">')
        for ci, val in enumerate(row):
            ref = f"{_col_name(ci)}{ri}"
            if isinstance(val, (int, float)) and not isinstance(val, bool) and ri > 1:
                sheet_lines.append(f'<c r="{ref}"><v>{val}</v></c>')
            else:
                text = xml_escape(_safe_cell(val))
                sheet_lines.append(
                    f'<c r="{ref}" t="inlineStr"><is><t>{text}</t></is></c>'
                )
        sheet_lines.append("</row>")
    sheet_lines.append("</sheetData></worksheet>")

    content_types = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
        "</Types>"
    )
    rels = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
        "</Relationships>"
    )
    wb = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        f'<workbook xmlns="{_NS_MAIN}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
        f'<sheets><sheet name="{xml_escape(safe_sheet)}" sheetId="1" r:id="rId1"/></sheets>'
        "</workbook>"
    )
    wb_rels = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
        "</Relationships>"
    )

    out = io.BytesIO()
    with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("[Content_Types].xml", content_types)
        zf.writestr("_rels/.rels", rels)
        zf.writestr("xl/workbook.xml", wb)
        zf.writestr("xl/_rels/workbook.xml.rels", wb_rels)
        zf.writestr("xl/worksheets/sheet1.xml", "".join(sheet_lines))
    return out.getvalue()


def _col_index(ref: str) -> int:
    m = re.fullmatch(r"([A-Z]{1,3})[1-9][0-9]{0,6}", ref.upper())
    if not m:
        raise ValueError("Invalid cell address")
    idx = 0
    for ch in m.group(1):
        idx = idx * 26 + (ord(ch) - 64)
    return idx - 1


def _xml(zf, filename):
    data = zf.read(filename)
    if b"\0" in data or b"<!DOCTYPE" in data or b"<!ENTITY" in data:
        raise ValueError("Unsupported XML")
    return ET.fromstring(data)


def parse_table_bytes(filename: str, data: bytes) -> tuple[list[str], list[list[str]]]:
    """Parse CSV or XLSX bytes into (headers, rows). Rejects unsafe/oversized archives."""
    if len(data) > 1_000_000:
        raise ValueError("File too large")
    ext = filename.lower().rsplit(".", 1)[-1] if "." in filename else ""
    if ext == "csv":
        text = data.decode("utf-8-sig", errors="strict")
        reader = csv.reader(io.StringIO(text), strict=True)
        parsed = []
        for row in reader:
            if len(row) > 64 or len(parsed) > 500:
                raise ValueError("Table too large")
            if any(c.strip() for c in row):
                parsed.append([c.strip() for c in row])
        if not parsed:
            return [], []
        return parsed[0], parsed[1:]
    if ext == "xlsx":
        if len(data) > 1_000_000:
            raise ValueError("Workbook too large")
        with zipfile.ZipFile(io.BytesIO(data), "r") as zf:
            names = zf.namelist()
            if len(names) > 256 or len(names) != len(set(names)):
                raise ValueError("Invalid worksheet archive")
            # Guard against zip bombs
            if sum(i.file_size for i in zf.infolist()) > 4_000_000:
                raise ValueError("Uncompressed workbook exceeds safety limit")
            shared: list[str] = []
            if "xl/sharedStrings.xml" in zf.namelist():
                root = _xml(zf, "xl/sharedStrings.xml")
                for si in root.findall(f"{{{_NS_MAIN}}}si"):
                    parts = [t.text or "" for t in si.iter(f"{{{_NS_MAIN}}}t")]
                    shared.append("".join(parts))
            sheet_name = next(
                (
                    n
                    for n in sorted(zf.namelist())
                    if n.startswith("xl/worksheets/sheet") and n.endswith(".xml")
                ),
                None,
            )
            if not sheet_name:
                raise ValueError("No worksheet found in workbook")
            sroot = _xml(zf, sheet_name)
            rows_out: list[list[str]] = []
            for row_el in sroot.iter(f"{{{_NS_MAIN}}}row"):
                cells: dict[int, str] = {}
                max_col = -1
                for c_el in row_el.findall(f"{{{_NS_MAIN}}}c"):
                    ci = _col_index(c_el.attrib.get("r", "A1"))
                    if (
                        ci < 0
                        or ci >= 64
                        or ci in cells
                        or c_el.find(f"{{{_NS_MAIN}}}f") is not None
                    ):
                        raise ValueError("Unsupported column or formula")
                    max_col = max(max_col, ci)
                    ctype = c_el.attrib.get("t", "")
                    if ctype == "s":
                        v = c_el.find(f"{{{_NS_MAIN}}}v")
                        idx = (
                            int(v.text)
                            if v is not None and (v.text or "").isdigit()
                            else -1
                        )
                        cells[ci] = shared[idx] if 0 <= idx < len(shared) else ""
                    elif ctype == "inlineStr":
                        cells[ci] = "".join(
                            t.text or "" for t in c_el.iter(f"{{{_NS_MAIN}}}t")
                        )
                    else:
                        v = c_el.find(f"{{{_NS_MAIN}}}v")
                        cells[ci] = (v.text or "") if v is not None else ""
                if max_col >= 0:
                    row_vals = [cells.get(i, "").strip() for i in range(max_col + 1)]
                    if any(row_vals):
                        if len(rows_out) > 500:
                            raise ValueError("Too many rows")
                        rows_out.append(row_vals)
            if not rows_out:
                return [], []
            return rows_out[0], rows_out[1:]
    raise ValueError("Only .csv and .xlsx files are supported")
