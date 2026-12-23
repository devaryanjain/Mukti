"""Optional local embeddings endpoint. Run from the project directory."""

import json, hashlib, urllib.request
from pathlib import Path
from http.server import BaseHTTPRequestHandler, HTTPServer
import sys

BASE = "https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2/resolve/2c4055b12046f11709e9df2c122e59ffbdc2f900/"
FILES = {
    "onnx/model_quantized.onnx": "66fc00f5f29afcaff34092e1bdd20008ca3918265a82fb9695a551e510cc4ebc",
    "tokenizer.json": "b60b6b43406a48bf3638526314f3d232d97058bc93472ff2de930d43686fa441",
}
root = Path("local/minilm")


def prepare():
    for name, expected in FILES.items():
        path = root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        if not path.exists() or "--download" in sys.argv:
            urllib.request.urlretrieve(BASE + name, path)
        with path.open("rb") as file:
            if hashlib.file_digest(file, "sha256").hexdigest() != expected:
                raise ValueError("Checksum mismatch, retry with --download")
        print(name, "verified", flush=True)


def embed(texts):
    batch = tok.encode_batch(texts)
    width = min(128, max(len(e.ids) for e in batch))
    inputs = {
        k: np.array(
            [
                list(getattr(e, a))[:width]
                + [int(a == "ids")] * max(0, width - len(e.ids))
                for e in batch
            ],
            dtype=np.int64,
        )
        for k, a in [
            ("input_ids", "ids"),
            ("attention_mask", "attention_mask"),
            ("token_type_ids", "type_ids"),
        ]
    }
    output = model.run(None, {x.name: inputs[x.name] for x in model.get_inputs()})[0]
    mask = inputs["attention_mask"][:, :, None]
    return ((output * mask).sum(1) / mask.sum(1)).tolist()


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path != "/mukti-ready" or self.headers.get("Origin"):
            return self.send_error(404)
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b"mukti-8198")

    def do_POST(self):
        if self.path != "/v1/embeddings":
            return self.send_error(404)
        try:
            n = int(self.headers["Content-Length"])
            if not 0 < n < 100000:
                raise ValueError()
            items = json.loads(self.rfile.read(n))["input"]
            if not isinstance(items, list) or not 1 <= len(items) <= 64:
                raise ValueError()
            payload = json.dumps(
                {
                    "data": [
                        dict(index=i, embedding=v) for i, v in enumerate(embed(items))
                    ]
                }
            ).encode()
        except (KeyError, ValueError, TypeError):
            return self.send_error(400)
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(payload)


if __name__ == "__main__":
    prepare()
    if "--download" in sys.argv:
        sys.exit()
    import onnxruntime as ort
    import numpy as np
    from tokenizers import Tokenizer

    tok = Tokenizer.from_file(str(root / "tokenizer.json"))
    tok = tok.compile()
    model = ort.InferenceSession(
        str(root / "onnx/model_quantized.onnx"), providers=["CPUExecutionProvider"]
    )
    HTTPServer(("127.0.0.1", 8198), Handler).serve_forever()
