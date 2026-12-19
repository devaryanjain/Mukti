# Optional Qwen CPU demo

Use the repository root in PowerShell on Windows x64 with Python 3.11+. No API key needed. The first run downloads a 491 MB model and a 28 MB runtime archive into the ignored local folder. Use synthetic requests only.

```powershell
python inference/download.py
python inference/server.py
```

Leave that terminal running. Set these variables in a second terminal before launching the application or benchmark.

```powershell
$env:MUKTI_AI_URL="http://127.0.0.1:18081/v1"
$env:MUKTI_LLM_MODEL="qwen05"
$env:PYTHONUTF8="1"
.\.venv\Scripts\python evaluate.py
```

Stop the model with Ctrl+C. The adapter is single-user, loopback-only and specific to Mukti's two structured prompts. Keep ports 18081 and 18082 private. The downloader checks SHA-256 against the pinned [Qwen2.5-0.5B-Instruct-GGUF](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/tree/9217f5db79a29953eb74d5343926648285ec7e67) release (Apache 2.0) and [llama.cpp b13494](https://github.com/ggml-org/llama.cpp/releases/tag/b13494) archive (MIT). Use trusted local files only. On this machine the Python llama-cpp-python 0.3.38 wheel raised an illegal instruction error, so the adapter uses the standalone server.

Qwen uses greedy decoding with JSON schema constraints. Chat is strictly extractive. Its output options are the retrieved source and passage pairs or an abstention. The model chooses among them and generates the selected JSON. This evaluates evidence selection, not free-form factual accuracy. Intake allows generated summaries. In a smoke test, the Hindi freezer request produced the correct service and location but a poor summary, and two ordinary requests received urgent labels. Do not rely on those suggestions without review.

Inspect response modes to spot fallback. Short context and a very small model limit accuracy, especially with multilingual input. Format constraints do not ensure correctness. Human verification remains essential.
