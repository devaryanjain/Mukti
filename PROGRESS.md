# Progress · 19 December 2026

## Follow-up from 0050cbe

- Audited P0, restored local Qwen and verified real 384-dimensional embedding vectors, random document updates and cited responses.
- Improved bilingual review, private tracking, mobile layouts and staff selection controls. Hardened origin checks, consent validation, session issuance, data minimization and retrieval failures.
- 20 pytest checks passed, pip check clean, Chrome passed public, staff and full workflow tests with and without models. Docker runtime unavailable. Isolated payload smoke test passed.
- Added 36 synthetic study prompts. See docs/STUDY.md for before/after results and limits.

## Initial development

- Repository began with a two-line README. No research attachments or existing application.
- a7aea2b established project boundaries. 492ca08 shipped the first tested workflow and offline evaluation to origin/main.
- Added donor availability, contributions and renewal flags, plot visits, branch selection and automated conflict verification.
- Windows Python 3.14.7, Node 24 and Chrome. Eleven pytest tests passed. One Starlette HTTPX deprecation warning. Browser journey passed including 375px overflow check, all dashboard tabs, private tracking, logout and cited Hindi response. Local screenshots in local/. No field records or public deployment.
- b303759 saved programs and documentation. 69401f5 added pinned MiniLM and hybrid retrieval. Both pushed to origin/main.
- Real Qwen and MiniLM Chrome lifecycle passed with a checked model draft, human assignment, private tracking and Hindi cited response. See EVALUATION.md for baseline, failed variant and checked results. Real model files are local only.
- Final regression suite passed 13 tests. Starlette still reports the HTTPX deprecation warning. Source excludes local secrets, screenshots, databases, runtime binaries and weights.
