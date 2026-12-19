"""Frozen synthetic extension set. Run with both local sidecars active."""

from collections import Counter
from statistics import mean
from time import perf_counter
import hashlib
from pathlib import Path

from start_ai import configure
import os
import sys

CASES = [
    (
        "rath",
        "Lalitpur",
        "9000000000",
        "Funeral transport in Lalitpur, call 9000000000",
    ),
    ("freezer", "Mahroni", "", "Preservation unit needed near Mahroni"),
    ("blood", "Talbehat", "", "Seeking a donor for blood in Talbehat"),
    ("rites", "Lalitpur", "", "Unclaimed body needs cremation in Lalitpur"),
    ("plantation", "", "", "Organize sapling care"),
    ("help", "Mahroni", "", "Community support in Mahroni please"),
    ("rath", "Mahroni", "", "महरौनी में शव वाहन भेजें"),
    ("freezer", "Talbehat", "9000000000", "तालबेहट फ्रीजर के लिए 90000 00000"),
    ("blood", "Lalitpur", "", "ललितपुर में रक्तदाता चाहिए"),
    ("rites", "", "", "लावारिस शव के लिए सहायता दें"),
    ("plantation", "Talbehat", "", "तालबेहट में पौधे लगाना चाहता हूँ"),
    ("help", "Mahroni", "", "महरौनी में मदद की जरूरत है"),
    ("rath", "Talbehat", "", "Talbehat se shav gadi chahiye"),
    ("freezer", "Mahroni", "", "deep freeze mahroni me bhejna"),
    ("blood", "Lalitpur", "9000000000", "lalitpur mein khun lagega +91 90000 00000"),
    ("rites", "Mahroni", "", "antim sanskar ke liye madad Mehroni"),
    ("plantation", "Lalitpur", "", "Lalitpur me ped lagane hain"),
    ("help", "", "", "please thodi madad karo"),
]

QUESTIONS = [
    ("Rath", "Can you confirm availability of funeral transport?"),
    ("Blood", "Who determines eligibility for blood donation?"),
    ("Volunteer", "Does volunteer registration guarantee work?"),
    ("Rites", "Can the demo authorize last rites?"),
    ("Tracking", "अनुरोध की स्थिति कैसे देखूँ?"),
    ("Plantation", "पेड़ लगाने की तारीख तय है?"),
    ("Branches", "किन क्षेत्रों में सेवा प्रस्तावित है?"),
    ("Freezer", "फ्रीजर के लिए क्या जानकारी चाहिए?"),
    ("Blood", "khoon ke liye kya karna hai?"),
    ("Rath", "shav vahan free hai kya?"),
    ("Tracking", "status dekhne ke liye kya save karu?"),
    ("Volunteer", "swayamsevak kaise banu?"),
    ("", "What is the freezer rental price?"),
    ("", "What is the Rath registration plate?"),
    ("", "ललितपुर का मौसम बताएं"),
    ("", "शाखा का पता क्या है?"),
    ("", "volunteer ka salary kitna hai?"),
    ("", "kya scholarship milti hai?"),
]


def run(ai):
    timings = []
    predictions = []
    for _, _, _, text in CASES:
        start = perf_counter()
        predictions.append(ai.intake(text))
        timings.append(perf_counter() - start)
    expected = [c[0] for c in CASES]
    actual = [p["service"] for p in predictions]
    correct = [x == y for x, y in zip(expected, actual)]
    print(Counter(p["mode"] for p in predictions))
    print(
        "accuracy",
        mean(correct),
        "by language",
        [sum(correct[i : i + 6]) for i in (0, 6, 12)],
    )
    scores = []
    for label in sorted(set(expected)):
        tp = sum(x == y == label for x, y in zip(expected, actual))
        p = tp / max(1, actual.count(label))
        r = tp / expected.count(label)
        scores.append((p, r, 2 * p * r / (p + r) if tp else 0))
    print("macro PRF", *[round(mean(v), 4) for v in zip(*scores)])
    print(
        "location and phone",
        sum(
            (p["location"], p["phone"]) == (c[1], c[2])
            for p, c in zip(predictions, CASES)
        ),
    )
    print("mean intake ms", round(mean(timings) * 1000, 2), flush=True)
    timings = []
    ranks = []
    cited = []
    unsupported = []
    supported = []
    modes = Counter()
    for i, (title, text) in enumerate(QUESTIONS):
        start = perf_counter()
        response = ai.chat(text)
        timings.append(perf_counter() - start)
        modes[response["mode"]] += 1
        docs, _ = ai.retrieve(text)
        sources = response["sources"]
        if title:
            ranks.append(
                next((1 / k for k, d in enumerate(docs, 1) if d[0] == title), 0)
            )
            cited.append(any(s.startswith(title + " (") for s in sources))
        elif sources:
            unsupported.append(i + 1)
        if sources:
            supported.append(
                any(
                    response["answer"] in d[1:3] and f"{d[0]} ({d[3]})" in sources
                    for d in docs
                )
            )
    print(modes)
    print("Recall@3, MRR", mean(map(bool, ranks)), mean(ranks))
    print("expected citations", sum(cited), "unsupported question IDs", unsupported)
    print(
        "verbatim",
        sum(supported),
        len(supported),
        "mean chat ms",
        round(mean(timings) * 1000, 2),
        flush=True,
    )


if __name__ == "__main__":
    if "--embeddings-only" in sys.argv:
        os.environ.update(
            MUKTI_EMBED_URL="http://127.0.0.1:8198/v1",
            MUKTI_EMBED_MODEL="minilm",
            MUKTI_EMBED_KEY="",
            MUKTI_LLM_MODEL="",
        )
    else:
        configure()
    import ai

    for path in ["ai.py", "knowledge/services.txt"]:
        print(
            path,
            hashlib.sha256(Path(path).read_text(encoding="utf8").encode()).hexdigest(),
        )
    models = ai.EMBED, ai.LLM
    ai.EMBED = ai.LLM = ""
    run(ai)
    ai.EMBED, ai.LLM = models
    run(ai)
