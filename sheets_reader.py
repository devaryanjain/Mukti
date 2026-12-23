"""Optional server-side Sheets adapter. No client or credentials are loaded here."""

from xlsx_io import write_csv_bytes

READ_SCOPE = "https://www.googleapis.com/auth/spreadsheets.readonly"


def synthetic_sheet_csv(client, spreadsheet_id, *, authorized_synthetic=False):
    """Read a dedicated, consented synthetic range with a caller-supplied read-only client.

    The output belongs in the administrator preview flow. This never writes to Sheets
    or the Mukti database. No API route enables network access to this adapter.
    """
    if authorized_synthetic is not True:
        raise PermissionError("Separate approval for a synthetic sheet is required")
    result = (
        client.spreadsheets()
        .values()
        .get(
            spreadsheetId=spreadsheet_id,
            range="MuktiDemo!A1:C502",
            majorDimension="ROWS",
            valueRenderOption="FORMULA",
        )
        .execute()
    )
    rows = result.get("values", [])
    if not 2 <= len(rows) <= 501 or rows[0] != ["service", "location", "external_ref"]:
        raise ValueError("Expected a synthetic service register of at most 500 rows")
    if any(
        len(row) != 3 or any(str(x).strip().startswith("=") for x in row)
        for row in rows
    ):
        raise ValueError("Use three plain values per row")
    return write_csv_bytes(rows[0], rows[1:])
