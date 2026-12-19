"""Download the pinned public Qwen model once, without credentials."""

import hashlib
import shutil
import tempfile
import zipfile
from pathlib import Path
from urllib.request import urlopen

from server import EXPECTED, WEIGHTS

URL = (
    "https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/"
    "9217f5db79a29953eb74d5343926648285ec7e67/qwen2.5-0.5b-instruct-q4_k_m.gguf"
)


def download():
    WEIGHTS.parent.mkdir(parents=True, exist_ok=True)
    if WEIGHTS.exists():
        with WEIGHTS.open("rb") as f:
            if hashlib.file_digest(f, "sha256").hexdigest() == EXPECTED:
                print("Model already verified.")
                return
        raise FileExistsError(f"Check {WEIGHTS} before retrying. Hash mismatch.")
    with tempfile.TemporaryDirectory(dir=WEIGHTS.parent) as directory:
        partial = Path(directory) / "qwen.part"
        with urlopen(URL, timeout=120) as response, partial.open("wb") as out:
            shutil.copyfileobj(response, out)
        with partial.open("rb") as f:
            if hashlib.file_digest(f, "sha256").hexdigest() != EXPECTED:
                raise ValueError("Model checksum mismatch")
        partial.rename(WEIGHTS)
        print("Model verified.")


def runtime():
    url = "https://github.com/ggml-org/llama.cpp/releases/download/b13494/llama-b13494-bin-win-cpu-x64.zip"
    digest = "60d3182c9ef369847771545e47a28904823e3309ca5c36044f1ab503c00acf9f"
    folder = WEIGHTS.parent / "llama13494"
    archive = folder.with_suffix(".zip")
    if not archive.exists():
        with urlopen(url, timeout=120) as response, archive.open("xb") as out:
            shutil.copyfileobj(response, out)
    with archive.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != digest:
            raise ValueError(
                f"Runtime checksum mismatch. Check {archive} before retrying."
            )
    if not folder.exists():
        with zipfile.ZipFile(archive) as z:
            z.extractall(folder)


if __name__ == "__main__":
    download()
    runtime()
