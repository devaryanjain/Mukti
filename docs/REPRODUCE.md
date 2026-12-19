# Reproduce the full local Mukti demonstration

Use Windows x64 and PowerShell from the repository root. This path runs all inference on the CPU. No external AI account, key, GPU, Docker, Node build or separate database server is required. Network access is needed for the initial private clone, [PyPI](https://pypi.org/simple/) packages and the four artifacts below.

## Verified configuration

- Windows 11 x64, Intel Core i5-1235U, 12 logical CPUs, 15.68 GiB usable RAM. The native runtime is Windows x64, configured for four CPU threads, one generation slot and 2,048 context tokens. A four-thread x64 CPU with 8 GiB RAM and 4 GiB free disk is a planning estimate for the project excluding Windows, Python and Chrome installation. Minimum hardware and other operating systems have not been benchmarked.
- [CPython for Windows](https://www.python.org/downloads/windows/) x64 3.14.7 for the app, tests and Qwen adapter, with SQLite 3.53.2 bundled on the tested host. CPython x64 3.11.5 for the embedding process. Use the Python launcher or substitute full interpreter paths. Check both versions before installation.
- [Google Chrome](https://www.google.com/chrome/) installed locally for browser tests, tested at 159.0.8154.59. Use a supported updated Chrome. Playwright 1.66.1 explicitly selects the Chrome channel. Its default bundled Chromium alone does not satisfy these scripts.

## Fresh clone only

Use an already authenticated Git installation. Keep credentials out of the URL. Skip the first two commands if already in the repository. Use a clean shell without inherited MUKTI_* overrides, especially MUKTI_DB.

```powershell
git clone https://github.com/devaryanjain/Mukti.git
Set-Location Mukti
git rev-parse HEAD
python -V
py -3.11 -V
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt -r requirements-browser.txt
.\.venv\Scripts\python -m pip check
py -3.11 -m venv local/vectors
.\local\vectors\Scripts\python -m pip install -r requirements-vectors.txt
.\local\vectors\Scripts\python -m pip check
.\.venv\Scripts\python -c "import secrets;open('.env','x').write('MUKTI_ADMIN_PASSWORD='+secrets.token_urlsafe(24))"
.\local\vectors\Scripts\python embeddings.py --download
.\.venv\Scripts\python inference/download.py
```

Confirm that `python -V` reports 3.14 and `py -3.11 -V` reports 3.11 before creating environments. The tested host exposes 3.14 on PATH but does not register it with the Windows launcher. If needed, use `py -3.14` on hosts where it is registered or invoke the full interpreter path instead.

Stop on any failure. If ensurepip fails on the main interpreter, use the fallback in README and install requirements-browser.txt afterward. The exclusive .env creation deliberately fails if the file exists. Leave any existing .env untouched. The generated value is the initial admin password. No other variable is required. The failed experimental local/infer Python environment is unnecessary.

## Exact model and runtime inventory

The download scripts check SHA-256 against constants in embeddings.py, inference/download.py and inference/server.py. No floating model tags are used. Total downloads excluding Python packages are about 655 MB.

| Artifact and pinned source | Local destination | SHA-256 |
|---|---|---|
| [Qwen2.5-0.5B-Instruct-GGUF Q4_K_M](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/9217f5db79a29953eb74d5343926648285ec7e67/qwen2.5-0.5b-instruct-q4_k_m.gguf) | local/qwen05.gguf | `74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db` |
| [llama.cpp b13494 Windows CPU x64](https://github.com/ggml-org/llama.cpp/releases/download/b13494/llama-b13494-bin-win-cpu-x64.zip) | local/llama13494.zip and local/llama13494/ | `60d3182c9ef369847771545e47a28904823e3309ca5c36044f1ab503c00acf9f` |
| [Xenova/paraphrase-multilingual-MiniLM-L12-v2 quantized ONNX](https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2/resolve/2c4055b12046f11709e9df2c122e59ffbdc2f900/onnx/model_quantized.onnx) | local/minilm/onnx/model_quantized.onnx | `66fc00f5f29afcaff34092e1bdd20008ca3918265a82fb9695a551e510cc4ebc` |
| [MiniLM tokenizer at the same revision](https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2/resolve/2c4055b12046f11709e9df2c122e59ffbdc2f900/tokenizer.json) | local/minilm/tokenizer.json | `b60b6b43406a48bf3638526314f3d232d97058bc93472ff2de930d43686fa441` |

Qwen revision is `9217f5db79a29953eb74d5343926648285ec7e67`. Both MiniLM files use `2c4055b12046f11709e9df2c122e59ffbdc2f900`. The model aliases qwen05 and minilm refer to these local artifacts. ONNX Runtime 1.32.0, Tokenizers 1.0.0 and NumPy 2.4.6 produce 384-dimensional vectors. Keep all assets inside ignored local/. On a mismatch, stop and inspect the reported path. Preserve the suspect file separately and retry the pinned download. Never disable verification. Use the standalone runtime, since the Python llama-cpp wheel failed on the test machine.

## Start and verify

Open three PowerShell terminals in the project folder. Run one command per terminal in order.

```powershell
.\local\vectors\Scripts\python embeddings.py
.\.venv\Scripts\python inference/server.py
.\.venv\Scripts\python start_ai.py
```

The first process verifies both files and serves embeddings on 8198. The second opens the adapter on 18081 and starts llama-server on 18082. The adapter can announce readiness before model loading finishes. Wait for `Invoke-RestMethod http://127.0.0.1:18082/health` to return ok before starting the third terminal. If a port is occupied, identify its owner before starting another instance. Stop the app first and then each model terminal with Ctrl+C.

First startup applies schema.sql to mukti.db and seeds the three demo locations, resources and admin. There is no manual migration or seed command. Reuse the same file on restart. Changing .env does not replace an existing password. For a separate database, set `$env:MUKTI_DB='local/isolated-demo.db'` in the web terminal before launching. Keep secrets and records local.

In a fourth terminal run the following in sequence. Allow CPU inference time. Browser suites use separate synthetic databases on ports 8195–8197. The live model test creates temporary knowledge and requires a writable local/ folder.

```powershell
Invoke-RestMethod http://127.0.0.1:8000/health
.\.venv\Scripts\python -m pytest -q
.\.venv\Scripts\python -X utf8 evaluate.py
.\.venv\Scripts\python -X utf8 verify_models.py
.\.venv\Scripts\python public_checks.py
.\.venv\Scripts\python staff_checks.py
.\.venv\Scripts\python browser_test.py
.\.venv\Scripts\python browser_test.py --ai
.\.venv\Scripts\python -X utf8 start_ai.py --evaluate
```

Expect 20 pytest passes at this revision. The health route checks storage only. verify_models.py checks the actual runtime, distinct vectors and changing document evidence. The AI browser test requires a model-backed response with a citation. A rules-only answer can occur if inference fails. Inspect the displayed mode and each server terminal. See [study commands](STUDY.md) for the longer comparison.

Open [the website](http://127.0.0.1:8000/) and [staff console](http://127.0.0.1:8000/admin). Use the synthetic walkthrough in [README](../README.md). Sign in as admin using the locally generated secret. Do not paste it into logs, screenshots or chat.
