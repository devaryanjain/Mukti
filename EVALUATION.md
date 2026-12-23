# AI evaluation and setup

## 23 December 2026 · local regression replay

These are synthetic development regressions. No unseen holdout or independent human assessment was available. verify_models.py confirmed Qwen, 384-dimensional MiniLM embeddings and citation behavior on document creation, replacement and removal.

| Run | Intake correct | Macro F1 | Recall@3 | MRR | Mean chat ms |
|---|---:|---:|---:|---:|---:|
| evaluate.py rules | 7/8 | .8889 | .8333 | .8333 | 2.0771 |
| start_ai.py --evaluate | 7/8 | .8889 | 1 | 1 | 3461.5521 |
| study.py --embeddings-only | 18/18 | 1 | 1 | 1 | 20.27 |
| study.py combined | 17/18 | .9429 | 1 | 1 | 2892.08 |

The combined study used 15 checked drafts, two embedding-assisted results and one rules result. Mean intake was 3886.1 ms compared with 30.44 ms for embeddings only. Both study configurations produced 12 expected citations with 12 verbatim matches. The eight-case combined evaluation returned six cited model answers and abstained twice. Timings reflect this local run. These scripts evaluate the underlying knowledge pipeline. Published CMS lookup is checked separately in test_community.py.

See [the 36-prompt multilingual comparison](docs/STUDY.md) for original and post-fix measurements. The tables below are historical development runs. Current retrieval can recover a single exact topic match on a hybrid miss and filters out-of-scope questions before retrieval.

Run `python -X utf8 verify_models.py` with both local services online to verify the actual Qwen runtime, distinct 384-dimensional MiniLM vectors and changing citations against randomly generated test evidence. This check uses a temporary directory and leaves the application knowledge untouched.

Run `python evaluate.py` from the project root. It reads shell variables directly. Leave both model names empty for the measured baseline. Run `python -m pytest -p no:cacheprovider test_ai.py` for deterministic tests including mocked valid and invalid model responses.

## Local inference

Use an already installed OpenAI-compatible model server, for example local Ollama. With enough disk space and bandwidth, review the model licenses before downloading. Start Ollama, then use the following PowerShell commands in the same terminal as the app.

```powershell
ollama pull qwen2.5:7b
ollama pull bge-m3
$env:MUKTI_AI_URL="http://127.0.0.1:11434/v1"
$env:MUKTI_LLM_MODEL="qwen2.5:7b"
$env:MUKTI_EMBED_MODEL="bge-m3"
python evaluate.py
```

Restart the application from this shell. Leave MUKTI_AI_KEY empty for local use. Never send sensitive content to external services. Phone redaction is partial. Inspect modes for LLM and bge-m3 before reporting real inference. Failed calls revert to rules, extractive answers or concept vectors. These larger alternatives were not run. See below for tested CPU models. Suggested upstream model cards and license terms are [Qwen](https://huggingface.co/Qwen/Qwen2.5-7B-Instruct) and [BGE](https://huggingface.co/BAAI/bge-m3).

## Method

Original synthetic examples in evaluate.py and provisional bilingual notes in knowledge/services.txt derive from the project brief and demo workflow. No organization-approved evidence yet. Add reviewed UTF-8 .txt documents in knowledge with blank-line-separated sections of exactly three lines each (unique topic title, English, Hindi). Changes invalidate the in-memory index on the next query. For the offline mode, include a topic alias from ai.TOPICS in each title.

Sections are normalized and embedded as multilingual keyword concepts or dense model vectors. Exhaustive cosine search returns up to three sections over a provisional threshold. Generation takes title-labelled extracts and must return known citation titles. The app attaches filenames. Title validation cannot prove entailment. Unsupported questions with topic overlap can still yield irrelevant answers. Review every draft.

## Baseline recorded 19 December 2026

Windows, Python 3.14.7, no model. Four AI tests passed. Eight intake examples yielded accuracy 0.875, macro precision 0.9167, recall 0.9167 and F1 0.8889. Exact joint location and phone match was 8/8 including empty fields. Only one example contained a phone. “Mortuary van” was missed.

Six answerable questions yielded Recall@3 and truncated MRR of 0.8333 each. Expected keyword presence and inclusion of the expected citation each scored 5/6. “Join as a helper” was missed. All five returned passages matched a cited source verbatim. Neither of two unsupported questions got an answer. Mean end-to-end chat latency for eight calls was 0.8203 ms, excluding HTTP transport.

These smoke tests share vocabulary with the implementation. Keyword relevance and verbatim support are proxies and penalize valid paraphrases. Before deployment, compare the same benchmark across concept-only, dense-only and dense-plus-LLM modes. Add independent bilingual holdouts, ambiguous requests and adversarial prompts. Have reviewers grade factual support per claim, relevance, completeness, citation accuracy and abstention. Record model versions, hardware, fallback rates and latency distributions. The following sections report subsequent local runs.

## Local MiniLM development comparison, 19 December 2026

See [CPU embedding setup](docs/MINILM.md). Tested with the pinned quantized multilingual encoder. Dense-only retrieval at the initial 0.52 cutoff yielded Recall@3 and MRR 0.3333, keyword and citation matches 2/6, unsupported rate 0/2 and mean chat time 19.4686 ms. The expected source ranked first before thresholding for all six. After inspecting these errors, the hybrid setting combined concept evidence with dense retrieval.

Hybrid MiniLM plus rules used the encoder on all eight intake cases. Accuracy 0.875, macro precision 0.9167, recall 0.9167, F1 0.8889, joint location and phone 8/8. The mortuary van was classified as rites. Hybrid retrieval scored Recall@3 and MRR 1.0. Extractive replies matched keywords and citations 6/6, verbatim support 6/6, unsupported rate 0/2 and mean chat time 24.3038 ms. These are tuned development results on the same small sample. No independent accuracy inference is justified. Exact passage checks now reject generated statements even when a valid citation accompanies invented text.

## Combined local Qwen and MiniLM, 19 December 2026

Run the two sidecars from README and execute `python -X utf8 start_ai.py --evaluate` in the project virtual environment. Qwen2.5-0.5B-Instruct Q4_K_M via llama.cpp b13494, greedy JSON decoding, four CPU threads. Eight synthetic cases and eight questions, same development set as above.

| Intake variant | Correct | Macro P | Macro R | Macro F1 | Location and phone |
|---|---:|---:|---:|---:|---:|
| Model draft with schema validation and fallback | 3/8 | .3667 | .5000 | .3889 | 8/8 |
| Checked draft with lexical safeguards | 7/8 | .9167 | .9167 | .8889 | 8/8 |

Both runs accepted six model drafts and used embedding plus rules for two cases. The small model frequently contradicted explicit service terms. The checked variant retains an explicit unambiguous service, deterministic urgency and matched location. A location absent from the input invalidates the model draft. Summaries must occur in the input or revert to a redacted excerpt. The benchmark shows no classification gain over rules. Suggested urgency and summaries lack independent quality labels.

On the checked run, six answerable questions used Qwen with hybrid retrieval. Recall@3 and MRR were 1.0. Keyword relevance, expected citation and exact passage support scored 6/6 each. Both unsupported prompts stopped before generation, yielding 0/2 unsupported answers. Mean chat time was 2335.0962 ms, including local model calls. Decoder options are retrieved title and passage pairs or abstention. This is constrained extractive RAG. Exact support is enforced by design and does not establish free-form reasoning or generalization. The original model run averaged 4061.4973 ms. Do not attribute timing differences to the intake safeguards.
