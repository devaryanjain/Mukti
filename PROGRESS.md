# Progress · 23 December 2026

## 23 December 2026 · Phase 3

Local work on feature/mukti-redesign adds publishing, membership, demo finance, donor preferences, volunteer history, spreadsheet screening and Windows service control. [Phase 3 guide](docs/PHASE3.md) covers the workflow. All 30 pytest checks passed. Public, staff and community browser journeys passed at 320, 375, 768, 1366 and 1440 pixels. Browser lifecycle passed with both rules and real models. Screenshots and logs are local only. The launcher was exercised with disposable databases and browser auto-open suppressed. Starlette reports the existing HTTPX deprecation.

No organisation data was fetched. New commits remain local because GitHub reported a public repository. The owner’s image move is intentionally untouched.

## Frontend redesign milestone (`feature/mukti-redesign`)

- Replaced basic landing layout with a full humanitarian organisation design system (`static/site.css`, `static/data.js`, `static/index.html`, `static/site.js`) using official branding (`static/images/mukti-logo.jpg`: navy, ocean blue, lavender, white, subtle magenta).
- Built true dedicated service pages served at `/services/{slug}` (`static/service.html`, `static/service.js`) for all six services (`rath`, `freezer`, `rites`, `blood`, `plantation`, `help`), preserving existing modal flows and regression contracts.
- Added navigation dropdown menus, mobile quick-link strip, full-width hero, floating quick actions, verification-labeled impact stats backed by `/api/impact`, interactive history timeline, honest leadership/branch placeholders, volunteer/donor/membership registrations, campaigns/activities, categorized gallery with lightbox, newspaper/media archive slots, Facebook link integration, floating multilingual AI assistant button, and multi-column footer.
- Integrated public links (`tinyurl.com/MuktiRath`, `tinyurl.com/MuktiFreezer`) and added backend-controlled administrator-only portal routes (`GET /api/admin/links`, `GET /admin/portal/{key}`) enforcing `admin` role in `app.py` with zero URL leakage in static assets.
- Modernized administrative dashboard (`static/admin.html`, `static/admin.css`, `static/admin.js`) with official branding, improved visual hierarchy, KPI cards, responsive styling, and admin-only external portal cards.
- Stored visually verified local representative assets under `static/images/` (including custom `rath-concept.svg` and curated Unsplash images clearly labeled as replaceable). Note: `image-generator` returned HTTP 500 during the session.
- Eliminated all inline `style="..."` attributes (`INLINE_STYLES: 0`) to comply strictly with `Content-Security-Policy: default-src 'self'`.
- Verification passed: 21/21 `pytest` (including new `test_admin_links_and_service_pages`), `evaluate.py`, `public_checks.py` (1366px EN & 320px HI), `staff_checks.py` (360px), `browser_test.py` (desktop & mobile lifecycle), and isolated Playwright visual audit (`ERRORS: []`, `BAD_IMGS: []`, `OVERFLOW: False`). Updated `public_checks.py` to click `:visible` links so hidden desktop dropdown items do not intercept clicks.
- Remaining: Restart the running `start_ai.py` server on port `8000` to serve the new `app.py` routes live; replace representative images, team placeholders, and media archive slots with officially approved Mukti assets before any field use; run `--ai` model browser check after restarting `start_ai.py`.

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
