# AI evaluation and setup

Run `python evaluate.py` from the project root. It reads shell variables directly. Leave both model names empty for the measured baseline. Run `python -m pytest -p no:cacheprovider test_ai.py` for four deterministic tests including mocked valid and invalid model responses.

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

Restart the application from this shell. Leave MUKTI_AI_KEY empty for local use. Never send sensitive content to external services. Phone redaction is partial. Inspect modes for LLM and bge-m3 before reporting real inference. Failed calls revert to rules, extractive answers or concept vectors. No model weights included or run. Suggested upstream model cards and license terms are [Qwen](https://huggingface.co/Qwen/Qwen2.5-7B-Instruct) and [BGE](https://huggingface.co/BAAI/bge-m3).

## Method

Original synthetic examples in evaluate.py and provisional bilingual notes in knowledge/services.txt derive from the project brief and demo workflow. No organization-approved evidence yet. Add reviewed UTF-8 .txt documents in knowledge with blank-line-separated sections of exactly three lines each (unique topic title, English, Hindi). Changes invalidate the in-memory index on the next query. For the offline mode, include a topic alias from ai.TOPICS in each title.

Sections are normalized and embedded as multilingual keyword concepts or dense model vectors. Exhaustive cosine search returns up to three sections over a provisional threshold. Generation takes title-labelled extracts and must return known citation titles. The app attaches filenames. Title validation cannot prove entailment. Unsupported questions with topic overlap can still yield irrelevant answers. Review every draft.

## Baseline recorded 19 December 2026

Windows, Python 3.14.7, no model. Four AI tests passed. Eight intake examples yielded accuracy 0.875, macro precision 0.9167, recall 0.9167 and F1 0.8889. Exact joint location and phone match was 8/8 including empty fields. Only one example contained a phone. “Mortuary van” was missed.

Six answerable questions yielded Recall@3 and truncated MRR of 0.8333 each. Expected keyword presence and inclusion of the expected citation each scored 5/6. “Join as a helper” was missed. All five returned passages matched a cited source verbatim. Neither of two unsupported questions got an answer. Mean end-to-end chat latency for eight calls was 0.8203 ms, excluding HTTP transport.

These smoke tests share vocabulary with the implementation. Keyword relevance and verbatim support are proxies and penalize valid paraphrases. Before deployment, compare the same benchmark across concept-only, dense-only and dense-plus-LLM modes. Add independent bilingual holdouts, ambiguous requests and adversarial prompts. Have reviewers grade factual support per claim, relevance, completeness, citation accuracy and abstention. Record model versions, hardware, fallback rates and latency distributions. Real-model acceptance remains unverified.

## Local MiniLM development comparison, 19 December 2026

See [CPU embedding setup](docs/MINILM.md). Tested with the pinned quantized multilingual encoder. Dense-only retrieval at the initial 0.52 cutoff yielded Recall@3 and MRR 0.3333, keyword and citation matches 2/6, unsupported rate 0/2 and mean chat time 19.4686 ms. The expected source ranked first before thresholding for all six. After inspecting these errors, the hybrid setting combined concept evidence with dense retrieval.

Hybrid MiniLM plus rules used the encoder on all eight intake cases. Accuracy 0.875, macro precision 0.9167, recall 0.9167, F1 0.8889, joint location and phone 8/8. The mortuary van was classified as rites. Hybrid retrieval scored Recall@3 and MRR 1.0. Extractive replies matched keywords and citations 6/6, verbatim support 6/6, unsupported rate 0/2 and mean chat time 24.3038 ms. These are tuned development results on the same small sample. No independent accuracy inference is justified. Exact passage checks now reject generated statements even when a valid citation accompanies invented text.
