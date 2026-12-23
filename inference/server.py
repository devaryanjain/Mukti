"""Minimal single-user loopback adapter for Mukti's optional CPU demo."""

import hashlib
import json
import subprocess
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.request import Request, urlopen

WEIGHTS = Path(__file__).resolve().parents[1] / "local" / "qwen05.gguf"
EXPECTED = "74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db"


def load_model():
    with WEIGHTS.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != EXPECTED:
            raise ValueError("Incomplete or unexpected model file")
    exe = next((WEIGHTS.parent / "llama13494").rglob("llama-server.exe"))
    return subprocess.Popen(
        [
            str(exe),
            "-m",
            str(WEIGHTS),
            "-c",
            "2048",
            "-t",
            "4",
            "-np",
            "1",
            "--host",
            "127.0.0.1",
            "--port",
            "18082",
            "--no-webui",
            "--log-disable",
        ]
    )


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path != "/mukti-ready" or self.headers.get("Origin"):
            return self.send_error(404)
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b"mukti-18081")

    def do_POST(self):
        if self.path != "/v1/chat/completions":
            return self.send_error(404)
        if self.headers.get("Origin") or self.headers.get("Host") != "127.0.0.1:18081":
            return self.send_error(403)
        try:
            n = int(self.headers.get("Content-Length", 0))
            if not 0 < n <= 65536:
                return self.send_error(413)
            data = json.loads(self.rfile.read(n))
            messages = data["messages"]
            if data["model"] != "qwen05":
                return self.send_error(404)
            args = json.loads(messages[-1]["content"])
            if "excerpts" in args:
                messages[0]["content"] += (
                    " Select the best title first. Use No evidence if unrelated."
                )
                schema = {
                    "enum": [
                        {"sources": [title], "answer": passage}
                        for title, passage in args["excerpts"].items()
                    ]
                    + [{"sources": ["No evidence"], "answer": ""}]
                }
            else:
                fields = {
                    "service": {
                        "enum": [
                            "rath",
                            "freezer",
                            "rites",
                            "blood",
                            "plantation",
                            "help",
                        ]
                    },
                    "location": {"enum": ["Lalitpur", "Mahroni", "Talbehat", ""]},
                    "urgency": {"enum": ["normal", "urgent"]},
                    "summary": {"type": "string"},
                }
                schema = {
                    "type": "object",
                    "properties": fields,
                    "required": list(fields),
                    "additionalProperties": False,
                }
            payload = {
                "messages": messages,
                "max_tokens": 180,
                "temperature": 0,
                "response_format": {"type": "json_object", "schema": schema},
            }
            req = Request(
                "http://127.0.0.1:18082/v1/chat/completions",
                json.dumps(payload).encode(),
                {"Content-Type": "application/json"},
            )
            with urlopen(req, timeout=24) as response:
                result = json.load(response)
            reply = result["choices"][0]["message"]
            if json.loads(reply["content"]).get("sources") == ["No evidence"]:
                reply["content"] = '{"sources":[],"answer":""}'
            content = json.dumps(result).encode()
        except (ValueError, TypeError, LookupError, RuntimeError, OSError):
            return self.send_error(400)
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)


if __name__ == "__main__":
    model = load_model()
    try:
        with HTTPServer(("127.0.0.1", 18081), Handler) as server:
            print("Local Qwen adapter ready", flush=True)
            server.serve_forever()
    finally:
        model.terminate()
        model.wait()
