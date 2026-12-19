# Provenance

The verified Qwen adapter uses [llama.cpp b13494](https://github.com/ggml-org/llama.cpp/releases/tag/b13494) (MIT) on Windows x64. The optional Python binding mentioned below was tried and is unused in the working path. The extension dataset in study.py is original synthetic material. No downloaded model, executable or third-party dataset is included in Git.
The demonstration cases and bilingual knowledge text were authored for this repository using internally reported context. No field dataset, authenticated media or official procedures were supplied. The SVG illustration is project artwork.

Python packages are pinned in requirements.txt. FastAPI, Pydantic, pytest and python-dotenv use MIT-style or BSD licenses (python-dotenv is BSD-3-Clause). Starlette, HTTPX and Uvicorn use BSD licenses. SQLite is public domain. Optional Playwright uses Apache-2.0 and Ruff MIT. Review installed distribution metadata for transitive notices before redistribution.

Optional CPU inference uses ONNX Runtime (MIT), NumPy (BSD), Tokenizers (Apache-2.0), llama-cpp-python (MIT), [multilingual MiniLM](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2) via [Xenova ONNX conversion](https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2) and [Qwen2.5 0.5B Instruct GGUF](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF). Check model cards and upstream license terms before distribution. Weights stay outside Git.
