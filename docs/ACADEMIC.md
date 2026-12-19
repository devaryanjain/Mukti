# Capstone study

The [extension study](STUDY.md) compares rules, hybrid multilingual embeddings and checked small-model generation on the same synthetic prompts. Use the original results for cross-method comparison. The post-fix scores quantify regressions after tuning. No findings about field response time or community outcomes are established.
Dev Aryan Jain, VIT Vellore, B.Tech IT 2023–2027

## Problem and hypothesis
Ad hoc calls and free-text messages can omit location, duplicate work or obscure whether a resource is free. These are design hypotheses awaiting field interviews. The research question is whether multilingual suggestions and grounded self-service improve routing without removing accountable human decisions. No literature novelty claim is made.

## Proposed contribution
Combine multilingual intake and cited answers with a branch-scoped transaction log. Separate model evaluation from assignment validity. Inspect errors in suggested service, contact and location before measuring operational benefit. Compare deterministic concept matching to dense retrieval, then add constrained generation. See EVALUATION.md.

## Evaluation design
Use identical held-out questions across conditions, stratified by language, service and missing fields. Track wrong-branch errors, dispatch conflicts, human corrections, unsupported answers and time to verification. Compare the eligibility filter to unfiltered resource selection. Consider distance ranking only after receiving verified locations and anonymized suitability judgments. The present dataset is synthetic and too small to estimate community outcomes. Obtain consent and institutional review before field data collection.
