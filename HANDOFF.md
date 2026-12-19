# Resume Mukti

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
