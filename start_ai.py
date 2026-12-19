"""Launch the web app with already-running local inference services."""

import os
import sys
import socket

import uvicorn


def configure():
    for port in (8198, 18081, 18082):
        try:
            with socket.create_connection(("127.0.0.1", port), timeout=2):
                pass
        except OSError:
            sys.exit(
                f"Local model port {port} offline. Start embeddings.py and inference/server.py first."
            )
    os.environ.update(
        MUKTI_EMBED_URL="http://127.0.0.1:8198/v1",
        MUKTI_EMBED_MODEL="minilm",
        MUKTI_AI_URL="http://127.0.0.1:18081/v1",
        MUKTI_LLM_MODEL="qwen05",
        MUKTI_AI_KEY="",
        MUKTI_EMBED_KEY="",
    )


if __name__ == "__main__":
    configure()
    if "--evaluate" in sys.argv:
        import evaluate

        evaluate.run()
    else:
        uvicorn.run("app:app", host="127.0.0.1", port=8000, access_log=False)
