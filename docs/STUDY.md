# Multilingual extension study · 19 December 2026

The fixed synthetic prompts in study.py were written separately from evaluate.py after viewing the development questions. Each of six services has one example in each language group. Each language has four answerable and two unsupported questions. This is a small internal regression set with shared vocabulary. No organizational records or independent human ratings were used.

From the repository root, start the local models as described in README. Run both commands in PowerShell.

```powershell
.\.venv\Scripts\python -X utf8 study.py --embeddings-only
.\.venv\Scripts\python -X utf8 study.py
```

Each invocation runs the rules baseline first. For these original measurements use the study.py file with the application from checkpoint 0050cbe in a separate copy. Compare the script's newline-normalized SHA-256 prefixes against the measured inputs, ai.py d53f3abe and knowledge/services.txt ea84ab0a. The model configurations are described in EVALUATION.md.

| Intake | Correct by English / Hindi / Hinglish (6 each) | Accuracy | Macro precision / recall / F1 | Exact location and phone | Mean ms |
|---|---|---:|---|---:|---:|
| Rules | 5 / 5 / 6 | 16/18 | .9333 / .8889 / .8917 | 18/18 | 0.53 |
| MiniLM and rules | 6 / 6 / 6 | 18/18 | 1 / 1 / 1 | 18/18 | 104.23 |
| Checked Qwen and MiniLM | 6 / 5 / 6 | 17/18 | .9583 / .9444 / .9429 | 18/18 | 4336.41 |

| Chat | Recall@3 | MRR@3 | Expected citation | Exact text in cited source | Answered unsupported | Mean ms |
|---|---:|---:|---:|---:|---:|---:|
| Concepts | 12/12 | 1 | 12/12 | 15/15 | 3/6 | 1.89 |
| MiniLM hybrid | 10/12 | .8333 | 10/12 | 13/13 | 3/6 | 35.67 |
| Qwen and MiniLM hybrid | 10/12 | .8333 | 10/12 | 13/13 | 3/6 | 5346.75 |

The combined run used 15 checked model drafts, two embedding fallbacks and one rule fallback. Qwen selected 13 cited passages. Five prompts lacked context and stopped before generation. The combined variant made one additional Hindi intake error relative to MiniLM alone and repeated the same three unsupported responses. Neither retrieval nor citation quality improved with Qwen on this extension set.

The MiniLM-only experiment returned 17 embedding-assisted intake drafts and one rule fallback. All 18 retrieval calls reported hybrid mode. The rules and MiniLM-only assistants use extractive text without generation. The baseline row comes from the first command. In the second run baseline quality was unchanged with intake and chat means of 0.46 and 1.75 ms.

Service scores average per-class metrics equally. Extraction includes missing values and only three examples contain a synthetic phone. Recall and reciprocal rank use the first expected title within the top three on answerable prompts. Citation match measures topic relevance. Verbatim support checks the supplied text against its cited document for every non-abstention. A citation on an unsupported prompt counts as an error. Questions 13, 14 and 17 drew off-topic passages about freezer pricing, the vehicle plate and volunteer salary in both non-generative modes. Verbatim support alone cannot detect these failures.

Wall-clock means include local model HTTP calls and initial indexing, excluding application HTTP transport and the extra retrieval call used for scoring. Concurrent local work, model warm-up and scheduling affect timing. Do not infer field reliability from these samples.

## Regression after inspection

Run the same commands with ai.py prefix f3450908 and unchanged knowledge. Inspection found weak semantic scores on two transliterated queries about blood and volunteering. If hybrid retrieval returns nothing, one unambiguous concept may now recover one exact matching title. A scope check rejects certain unsupported identity, price, compensation and contact queries before model calls. These changes were informed by the extension questions, so the following scores are in-sample.

| Method | Intake accuracy | Mean intake ms | Recall@3 | MRR | Expected citation | Verbatim | Unsupported answered | Mean chat ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Rules and concepts | 16/18 | 0.49 | 12/12 | 1 | 12/12 | 12/12 | 0/6 | 2.24 |
| MiniLM hybrid | 18/18 | 27.44 | 12/12 | 1 | 12/12 | 12/12 | 0/6 | 35.76 |
| Checked Qwen and MiniLM | 17/18 | 4308.47 | 12/12 | 1 | 12/12 | 12/12 | 0/6 | 3943.68 |

Per-language counts, macro scores, joint extraction and intake mode counts were unchanged. The combined assistant generated all twelve cited outputs with Qwen. Five questions stopped at the scope check and one had no relevant passage. The second rules timing was 0.50 ms for intake and 1.74 ms for chat. Timings are single runs on a shared CPU. The live document replacement test and other work overlapped this run.

MiniLM with rules gave the best intake result here. Qwen provided constrained passage selection with higher latency and no additional measured chat accuracy. Collect unseen paraphrases and mixed-intent questions before changing model defaults.
