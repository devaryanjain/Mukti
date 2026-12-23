# Mukti

## Phase 3 local demonstration

After provisioning the environments and local models, run `Start-Mukti.bat`. Use `Stop-Mukti.bat` to end services owned by that launcher. See [the Phase 3 guide](docs/PHASE3.md) for setup, data handling and repeatable browser checks.

Open [membership](http://127.0.0.1:8000/static/member.html), [published updates](http://127.0.0.1:8000/static/community.html) or [Operations](http://127.0.0.1:8000/admin). Sign in as an administrator and choose Community management for publishing, membership decisions, simulated contributions, proofs and manual workbook review. Use fictional information only. No dispatch, payment or spreadsheet synchronization occurs.
AI-Driven Community Service and Coordination System

Dev Aryan Jain · VIT Vellore · B.Tech Information Technology, 2023–2027

A local bilingual capstone demo. Use fictional details only. Nothing is dispatched or charged.

## Windows PowerShell

For the **complete Windows x64 setup**, follow [the reproduction guide](docs/REPRODUCE.md) from a fresh clone. It covers Python versions, pinned dependencies, local models, checksums, database creation and verification. Existing installations can jump to [local AI startup](#start-with-real-local-ai).

For the rules-only demo from the repository root, use Python 3.14. Run the following once.

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\python -c "import secrets;open('.env','x').write('MUKTI_ADMIN_PASSWORD='+secrets.token_urlsafe(24))"
```

If ensurepip is unavailable, create the environment with `python -m venv --without-pip .venv`, then use `python -m pip --python .venv install pip -r requirements.txt`. Existing workspaces with .env and .venv can start directly.

```powershell
.\.venv\Scripts\python -m uvicorn app:app --host 127.0.0.1 --port 8000 --no-access-log
```

Open [Mukti](http://127.0.0.1:8000), [Operations](http://127.0.0.1:8000/admin) or [API documentation](http://127.0.0.1:8000/docs). Sign in as **admin** with the generated password in your private .env file. That value initializes the database only once. Change the account through Settings. Never share .env, database files or tracking codes.

Try “Lalitpur mein Mukti Rath chahiye”, enter 0000000000 and confirm. Save the private code. In Operations expand the case, review, verify, select Demo Rath, approve, start and complete. Track the code on the public page. Create separate staff users in Settings. Link each volunteer account to its own volunteer resource.

## Start with real local AI

After the [one-time setup](docs/REPRODUCE.md), stop any rules-only web server. Run each command in its own terminal from the repository root. Wait for model startup before the third command.

```powershell
.\local\vectors\Scripts\python embeddings.py
.\.venv\Scripts\python inference/server.py
.\.venv\Scripts\python start_ai.py
```

Use `.\.venv\Scripts\python -X utf8 start_ai.py --evaluate` for combined metrics and `.\.venv\Scripts\python browser_test.py --ai` for a synthetic Chrome journey. The CPU demo serves one inference at a time. The model generates structured drafts and selects cited passages under tight constraints. Review every draft. See [measured limitations](EVALUATION.md).

## Configuration and verification

See .env.example for optional settings. Default database is mukti.db. The default assistant uses rules and concept vectors with extractive citations. See [evaluation and model setup](EVALUATION.md) for optional local generation. No cloud credentials required.

```powershell
.\.venv\Scripts\python -m pytest -q
.\.venv\Scripts\python evaluate.py
.\.venv\Scripts\python -m pip install -r requirements-browser.txt
.\.venv\Scripts\python browser_test.py
```

The browser test needs installed Chrome, starts an isolated service on port 8197 and writes screenshots to ignored local/. No Node build step is required.

Additional checks use separate synthetic databases on ports 8196 and 8195. The model checks require both inference services and a writable local/ directory.

```powershell
.\.venv\Scripts\python public_checks.py
.\.venv\Scripts\python staff_checks.py
.\.venv\Scripts\python -X utf8 verify_models.py
.\.venv\Scripts\python -X utf8 study.py --embeddings-only
.\.venv\Scripts\python -X utf8 study.py
```

Visit [health](http://127.0.0.1:8000/health) to check database readiness. Review [P0 coverage](docs/ACCEPTANCE.md) and [the multilingual comparison](docs/STUDY.md).

## Container preparation

With Docker available, build with `docker build -t mukti .` and run with `docker run --rm --env-file .env -e MUKTI_DB=/data/mukti.db -v mukti-data:/data -p 127.0.0.1:8000:8000 mukti`. Stop any other local instance on port 8000 first. Loopback inference endpoints on the host are not automatically reachable in a container. Container execution remains untested.

See [handoff](HANDOFF.md), [architecture](ARCHITECTURE.md), [academic scope](docs/ACADEMIC.md) and [dependencies](docs/DEPENDENCIES.md).
