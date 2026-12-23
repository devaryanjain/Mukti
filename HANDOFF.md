# Resume Mukti

## 23 December 2026 · feature/mukti-redesign

Read [Phase 3](docs/PHASE3.md) before older notes below. The latest confirmed remote feature head was 64aa295. The GitHub metadata check returned public visibility on 23 December. Keep commits local unless private visibility is confirmed or the owner explicitly authorizes public publication. No merge, deployment or live transactions.

The original newspaper JPG and the copy under the untracked gallery directory have identical Git blob hashes. Leave that move to the owner. The original schema, helpers, image and patch are backed up in the ignored local/backup-20261223162450 directory. There is no longer a public newspaper placeholder referencing that path.

Launch with the Windows scripts after updating requirements. Keep .env and local/ out of Git. Existing membership interest rows remain a separate historical workflow. Only fresh donor registrations receive private self-service codes. Membership QR verification uses a loopback URL. The card can be verified in the browser on the same machine.

Final local verification passed 30 pytest tests and pip check. See EVALUATION.md for the measured AI runs and docs/PHASE3.md for the Windows and browser commands. The 375-pixel community run logged a Windows connection reset during browser navigation, but the assertions passed. Chrome screenshots are in local/phase3. The independent study and field sign-off are outstanding.

Before field use obtain organisation-approved wording, dates, names, contacts, media rights, contribution rules, consent and retention policies. Further work includes independent evaluation, review of Hindi copy, full translation of operational tools, legacy donor migration, and validation of Docker and CI.

## Start here

Use [the Windows reproduction guide](docs/REPRODUCE.md) for a clean clone, exact artifacts, environment setup and the verification sequence. [README](README.md) has the short restart commands. Run Git commands from the repository root. Keep existing .env and database files intact. Inspect only variable names when diagnosing configuration.

## Frontend redesign handoff (`feature/mukti-redesign`)

- **Substantial public redesign completed:** Full-bleed photography-led hero, deep navy/ocean-blue/lavender/white palette with subtle magenta accents from `static/images/mukti-logo.jpg`, sticky navigation with accessible dropdown menus (plus compact mobile link strip), floating quick-assistance cards, 6 dedicated service pages at `/services/{slug}` (`static/service.html`, `static/service.js`), live DB-backed impact stats with explicit verification labels, interactive history timeline, honest team placeholders (plus separated student capstone attribution), volunteer/donor/membership registrations, campaigns/activities section, categorized gallery with lightbox (`static/images/gallery/`), newspaper/media archive slots, privacy-respecting Facebook link card (`https://www.facebook.com/mukti.sanstha.9/`), contact & branch directory, floating multilingual AI assistant trigger, and multi-column footer.
- **Public & protected links integrated:**
  - Public forms (`https://tinyurl.com/MuktiRath`, `https://tinyurl.com/MuktiFreezer`) linked directly on the homepage, dedicated service pages, navigation dropdown, and footer.
  - Administrator-only portals (`MuktiRathRecords`, `MuktiFreezerRecords`, `MuktiDashboard`) served exclusively behind backend `admin` role checks via `GET /api/admin/links` and `GET /admin/portal/{key}` (401 anonymous, 403 coordinator/volunteer, 302 `no-referrer` redirect for admin). Zero static leakage in HTML/JS.
- **Administrative dashboard redesigned:** Brand-aligned `static/admin.html`, `static/admin.css`, and `static/admin.js` with official logo, top-accented KPI cards, clean tab navigation, responsive mobile layouts, and the **Protected Administrator Portals** card section rendered strictly for signed-in `admin` users.
- **Representative visual assets:** Stored locally in `static/images/` for strict same-origin CSP compliance (`img-src 'self' data:`): bespoke `static/images/gallery/mukti-rath/rath-concept.svg` and curated free-license Unsplash photography clearly labeled as replaceable representative assets. Replace with approved official Mukti photographs before public launch. `image-generator` returned HTTP 500 during this session, so curated local assets were inspected visually and used instead.
- **CSP compliance:** All inline `style="..."` attributes were moved to `static/site.css` classes (`INLINE_STYLES: 0` verified under `default-src 'self'`).
- **Live server restart note:** The pre-existing `start_ai.py` process running on `http://127.0.0.1:8000` was left untouched so active local models were not interrupted. Stop it with `Ctrl+C` and restart `.\.venv\Scripts\python start_ai.py` so port `8000` serves the new `/services/{slug}`, `/api/admin/links`, and `/admin/portal/{key}` routes.
- **Latest test evidence (rules mode, isolated DBs):** 21/21 `pytest` checks passed (1 existing Starlette HTTPX deprecation warning), `evaluate.py` passed (`Accuracy 0.875`, `Verbatim support 1`, `Unsupported answer rate 0`), `public_checks.py` passed (`1366px` EN & `320px` HI), `staff_checks.py` passed (`360px` all 3 roles), `browser_test.py` passed (`1280px` & `375px` full lifecycle), and visual screenshot audit passed with `ERRORS: []`, `BAD_IMGS: []`, `INLINE_STYLES: 0`, `OVERFLOW: False`.

## P0 audit and prioritized next work

1. **Reproducibility.** No outstanding blocker was identified for the tested local demonstration. Validate the new pinned installation on a second clean Windows x64 host when available. The follow-up checked installed environments and cached artifacts. It did not repeat the full network download. The three model and runtime downloads plus tokenizer are outside Git. If setup fails, check interpreter architecture, free disk, checksums and port readiness before changing dependencies. Resolve the Starlette HTTPX deprecation before upgrading.
2. **Before field use.** Obtain approved bilingual procedures and contact information. Confirm staff authority, retention, consent withdrawal, deletion and backup policies. SQLite stores plaintext records. The gallery is illustrative. No live dispatch, payments or notifications. Use synthetic data exclusively.
3. **Before academic generalization.** Obtain unseen multilingual examples and independent labels. The current scores are synthetic regression results. The small Qwen model can misclassify requests. It selects constrained passages and may miss unsupported paraphrases. Branch matching uses known names. Human verification remains required.
4. **Before any deployment.** Docker and Podman were unavailable. Verify a Linux build, non-root volume access and restart persistence when a runtime exists. The current image serves the offline demo. No public hosting or paid CI is authorized.

The source audit through a24bd1c checked all seven locally reachable commits. No real credentials or sensitive records were identified. Synthetic fixture numbers and test-only passwords are intentional. Recheck the staged diff before each push and keep model files, .env, databases and browser output ignored.

## Latest verification

Start with [P0 review](docs/ACCEPTANCE.md). The last run passed 20 pytest checks, public_checks.py, staff_checks.py, browser_test.py in offline and --ai modes, verify_models.py and pip check. One Starlette HTTPX deprecation warning remains. See README for commands. A listening web port alone does not guarantee model availability. Start missing model processes in separate terminals. If the web process was started in rules mode, stop that process with Ctrl+C before running start_ai.py.

Repeat both study.py commands after retrieval changes. Preserve the original table in docs/STUDY.md. New synthetic prompts must be kept separate from tuned development results. Docker was unavailable. Next priorities are independent bilingual review, approved knowledge and a container smoke test when a runtime is available.

For the verified local AI path use README's three-terminal instructions. If the services are already running, open http://127.0.0.1:8000 directly. Ports 8198, 18081 and 18082 are local inference only. Use start_ai.py --evaluate for both models. The ignored local/infer environment from a failed Python wheel experiment is unused. The verified standalone llama.cpp runtime lives under local/llama13494. The model weights and environments must be downloaded again on a fresh clone.
Read AGENTS.md, TASKS.md and EVALUATION.md first. Work from the project root. Git origin is the owner's Mukti repository. Never force-push or commit local/, .env or *.db.

1. Check `git status -sb`. On this Windows workspace the environment and private .env already exist. For a fresh clone follow README.md.
2. Run `.\.venv\Scripts\python -m uvicorn app:app --port 8000 --no-access-log` if http://127.0.0.1:8000 is offline. Sign in at /admin with username admin and the locally generated password in .env. Existing passwords live as hashes in SQLite. Changing .env does not reset them.
3. For an isolated demo, set `$env:MUKTI_DB="local/new-demo.db"` after creating local/. Keep the original database. Run one process per database.
4. Run `.\.venv\Scripts\python -m pytest -q`, `.\.venv\Scripts\python browser_test.py` and `.\.venv\Scripts\python evaluate.py`. The evaluation script reads process environment variables. Browser tests use rules unless --ai is specified.
5. Before field use, obtain consented source documents, confirm procedures and complete a privacy review. Docker configuration is untested. No external notifications, live payments or deployment.

Code map: app.py exposes routes, schema.sql defines data, static/site.js and static/admin.js drive the screens. ai.py handles retrieval and inference. Edit knowledge/*.txt only with reviewed three-line sections. Keep the assignment uniqueness index and the concurrent test.
