"""Live CPU acceptance checks. No persistent edits, user records or mock providers."""

from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.request import urlopen
import json
import secrets

from start_ai import configure


def main():
    configure()
    import ai

    with urlopen("http://127.0.0.1:18082/v1/models", timeout=5) as response:
        models = json.load(response)["data"]
    assert models and "qwen" in models[0]["id"].lower(), "Unexpected inference runtime"
    vectors = ai.vectors(["Volunteer registration", "स्वयंसेवक", "freezer"], ai.EMBED)
    assert len(vectors[0]) == 384 and vectors[0] != vectors[2]
    print("Qwen runtime, 384-dimensional MiniLM vectors verified")
    original = ai.KNOWLEDGE
    try:
        # A randomly generated marker cannot come from model training or static demo answers.
        with TemporaryDirectory(dir="local") as tmp:
            ai.KNOWLEDGE = Path(tmp)
            source = ai.KNOWLEDGE / "probe.txt"
            question = "How can I register as a volunteer?"
            assert not ai.chat(question)["sources"]
            for _ in range(2):
                marker = secrets.token_hex(4)
                source.write_text(
                    f"Volunteer\nVolunteer registration uses test reference {marker}.\nस्वयंसेवक पंजीकरण का परीक्षण कोड {marker} है।",
                    encoding="utf-8",
                )
                answer = ai.chat(question)
                assert answer["mode"] == "LLM · minilm+concepts", answer["mode"]
                assert (
                    answer["sources"] == ["Volunteer (probe.txt)"]
                    and marker in answer["answer"]
                )
            source.unlink()
            assert not ai.chat(question)["sources"]
    finally:
        ai.KNOWLEDGE = original
        ai.index.cache_clear()
    print(
        "Real retrieval and cited generation passed on creation, replacement and removal"
    )


if __name__ == "__main__":
    main()
