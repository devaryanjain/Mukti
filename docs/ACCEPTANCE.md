# P0 review · 19 December 2026

Started from 0050cbe on Windows. All records in automated journeys are synthetic. Browser suites start separate servers on 127.0.0.1 with separate databases. The main site's health endpoint also passed.

| Requirement | Evidence and scope |
|---|---|
| 1–2. Startup and public UI | Local FastAPI startup, OpenAPI and static payload tested. public_checks.py covers desktop English and 320px Hindi, navigation, six services, branch impact, forms, tracking and staff entry. |
| 3–4. Submission and persistence | browser_test.py and test_app.py exercise confirmed submission, SQLite reads, updates and private token lookup. |
| 5–8. Review, dispatch, tracking, dashboard | Admin and scoped coordinator flows, approval and release, concurrency conflict, maintenance, completed totals and history. staff_checks.py covers three staff roles, branch restrictions, resource and program forms, sorting, reports and CSV privacy at 360px. |
| 9. Multilingual intake | study.py measures English, Hindi and Hinglish with local models. Branch and callback extraction rely on known names and phone patterns. Suggestions require review. |
| 10–11. Retrieval and cited model output | verify_models.py checks model identity, vectors and evidence changes. browser_test.py --ai passed with actual model intake and cited Hindi chat. Qwen selects a supplied passage or declines under a constrained decoder. No open-ended advice. |
| 12. Authorization | Tests cover anonymous denial, staff isolation, volunteer read-only access, expired and revoked sessions, password reset during login, strict consent and origin checks. |
| 13–15. Verification and continuity | 20 pytest tests passed, browser checks passed, dependency check clean. README and HANDOFF describe restart. Git history preserves checkpoints. |

## Remaining boundaries
The contact and gallery areas use disclosure and an illustration. No field contacts, approved procedures or photographs were available. Staff review uses a fixed status workflow. Recommendations are branch-level rules. No distance optimization, independent field validation, real dispatch, financial processing or external notifications. The study is synthetic and uses a small multilingual sample. Unsupported paraphrases remain possible.

Docker and Podman were unavailable. test_packaging.py loaded the runtime files in isolation using the host Python environment. This verifies startup and required assets, not Linux package resolution, container networking or volume ownership. The image targets offline demo mode. Keep the published port bound to loopback. No public hosting or external CI execution was attempted.
