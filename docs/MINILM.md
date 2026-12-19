# Optional Windows CPU embeddings

When the 0.35 hybrid cutoff rejects every result, a single exact concept matching just one title can recover that passage. [Study results](STUDY.md) include examples where transliteration benefited. `verify_models.py` checks live index refresh using temporary synthetic text.
From the project root, use Python 3.11 for the separate embedding environment. The local workspace already has this installation. A fresh installation downloads about 135 MB of model assets plus dependencies.

```powershell
py -3.11 -m venv local/vectors
.\local\vectors\Scripts\python -m pip install onnxruntime==1.32.0 tokenizers==1.0.0 numpy==2.4.6
.\local\vectors\Scripts\python embeddings.py --download
```

Run the server in its own terminal. It verifies both SHA-256 checksums, loads ONNX weights and listens only on loopback.

```powershell
.\local\vectors\Scripts\python embeddings.py
```

In the application terminal set the following before starting the app or running evaluation.

```powershell
$env:MUKTI_EMBED_URL="http://127.0.0.1:8198/v1"
$env:MUKTI_EMBED_MODEL="minilm"
.\.venv\Scripts\python evaluate.py
```

The language model can run separately. If only MiniLM is enabled the response text is extractive. Stop the embedding server with Ctrl+C. Check mode labels for fallback. Use `minilm-dense` instead of `minilm` to reproduce the unboosted cutoff baseline with this endpoint. The adapter always serves the same pinned weights.

## Method
The local model produces token representations truncated to 128 tokens. Attention-masked mean pooling yields sentence vectors. Knowledge sections are normalized and indexed by file and title in memory. Query cosine similarity receives a 0.30 bonus times title-concept cosine for the local hybrid setting, with threshold 0.35. For intake the system compares six prototype vectors with a 0.45 lexical bonus. Below score 0.32 or margin 0.05 the rule suggestion remains. These are development heuristics. Contact extraction uses pattern matching and the user corrects suggestions before saving.

Add reviewed UTF-8 .txt files to knowledge/. Each paragraph needs three nonempty lines, a unique short English title, English explanation and Hindi explanation. Separate paragraphs by a blank line. Changes refresh the in-memory index on the next query. Only existing topic vocabulary is covered in concept-only mode. Keep sections short. No official approval has been obtained for demonstration text.
