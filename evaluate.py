"""Small synthetic smoke benchmark. No real contact details."""

import statistics
from collections import Counter
import time

import ai

CASES = [
    ("Need a hearse Lalitpur 90000 00000", "rath", "Lalitpur", "9000000000"),
    ("तालबेहट में फ्रीजर चाहिए", "freezer", "Talbehat", ""),
    ("mahroni mein khoon chahiye", "blood", "Mahroni", ""),
    ("अंतिम संस्कार ललितपुर", "rites", "Lalitpur", ""),
    ("tree planting in Talbehat", "plantation", "Talbehat", ""),
    ("मदद चाहिए", "help", "", ""),
    ("mortuary van in Lalitpur", "rath", "Lalitpur", ""),
    ("महरौनी में रक्त चाहिए", "blood", "Mahroni", ""),
]
QUESTIONS = [
    ("Is a hearse free?", "Rath", "free"),
    ("खून कैसे मिलेगा", "Blood", "रक्त"),
    ("fridge kaise milega", "Freezer", "फ्रीजर"),
    ("How to track my request?", "Tracking", "code"),
    ("शाखा कहाँ हैं", "Branches", "ललितपुर"),
    ("Can I join as a helper?", "Volunteer", "registration"),
    ("What are the office hours?", "", ""),
    ("Who is president?", "", ""),
]


def run():
    preds = [ai.intake(c[0]) for c in CASES]
    truth = [c[1] for c in CASES]
    labels = [p["service"] for p in preds]
    scores = []
    for cls in sorted(set(truth)):
        tp = sum(x == y == cls for x, y in zip(truth, labels))
        p, r = tp / max(labels.count(cls), 1), tp / truth.count(cls)
        scores.append([p, r, 2 * p * r / (p + r) if tp else 0])
    print("Intake modes", Counter(p["mode"] for p in preds))
    print("Accuracy", statistics.mean(x == y for x, y in zip(truth, labels)))
    print(
        "Macro precision recall F1",
        *[round(statistics.mean(s), 4) for s in zip(*scores)],
    )
    print(
        "Exact location + phone",
        statistics.mean(
            (p["location"], p["phone"]) == c[2:] for p, c in zip(preds, CASES)
        ),
    )
    ranks, relevant, cited, verbatim, unsupported, durations, modes = (
        [],
        [],
        [],
        [],
        [],
        [],
        Counter(),
    )
    for q, title, keyword in QUESTIONS:
        start = time.perf_counter()
        reply = ai.chat(q)
        durations.append(1000 * (time.perf_counter() - start))
        modes[reply["mode"]] += 1
        docs, _ = ai.retrieve(q)
        if title:
            ranks.append(
                next((1 / i for i, d in enumerate(docs, 1) if d[0] == title), 0)
            )
            relevant.append(keyword in reply["answer"].lower())
            cited.append(any(x.startswith(title + " (") for x in reply["sources"]))
        else:
            unsupported.append(bool(reply["sources"]))
        if reply["sources"]:
            verbatim.append(
                any(
                    reply["answer"] in d[1:3] and f"{d[0]} ({d[3]})" in reply["sources"]
                    for d in docs
                )
            )
    print("Chat modes", modes)
    for name, vals in [
        ("Recall@3", list(map(bool, ranks))),
        ("MRR", ranks),
        ("Keyword relevance", relevant),
        ("Expected citation", cited),
        ("Verbatim support", verbatim),
        ("Unsupported answer rate", unsupported),
        ("Mean chat ms", durations),
    ]:
        print(name, round(statistics.mean(vals), 4) if vals else "n/a")


if __name__ == "__main__":
    run()
