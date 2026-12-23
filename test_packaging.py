"""Smoke-test the Docker payload under the host interpreter without a Docker daemon."""

import os
from pathlib import Path
import secrets
import subprocess
import sys


def test_runtime_payload():
    root = Path(__file__).parent
    image = (root / "Dockerfile").read_text()
    assert "USER mukti" in image and "/health" in image
    assert (root / ".dockerignore").read_text().splitlines()[0] == "*"
    payload = ["community.py", "qr_svg.py", "xlsx_io.py", "app.py", "ai.py", "schema.sql", "requirements.txt"]
    for folder in ("static", "knowledge"):
        assert f"COPY {folder} {folder}" in image
        payload.extend(
            str(p.relative_to(root)) for p in (root / folder).iterdir() if p.is_file()
        )
    assert all(
        Path(p).suffix in {".py", ".sql", ".js", ".css", ".html", ".txt"}
        for p in payload
    )
    # Only copy the explicitly selected project assets. Never load the workspace .env.
    stage = root / "local" / ("pack-" + secrets.token_hex(8))
    stage.mkdir(parents=True)
    created = []
    try:
        for name in payload:
            dest = stage / name
            dest.parent.mkdir(exist_ok=True)
            dest.write_bytes((root / name).read_bytes())
            created.append(dest)
        env = {
            **os.environ,
            "MUKTI_ADMIN_PASSWORD": secrets.token_urlsafe(24),
            "MUKTI_DB": str(stage / "demo.db"),
            "MUKTI_LLM_MODEL": "",
            "MUKTI_EMBED_MODEL": "",
        }
        subprocess.run(
            [
                sys.executable,
                "-B",
                "-c",
                """
import app
from fastapi.testclient import TestClient
with TestClient(app.app,base_url='http://localhost') as c:
    for path in ['/health','/','/admin','/static/admin.js','/static/site.js','/openapi.json']:
        assert c.get(path).status_code==200,path
    assert c.post('/api/chat',json={'text':'freezer'}).json()['sources']
""",
            ],
            env=env,
            cwd=stage,
            check=True,
            timeout=60,
        )
    finally:
        for path in [*created, stage / "demo.db"]:
            path.unlink(missing_ok=True)
        for folder in [stage / "static", stage / "knowledge", stage]:
            if folder.exists():
                folder.rmdir()
