# Lab 00 — Start the real system without disturbing the running demo

**Learning outcome:** identify each process, start a personal isolated lab and prove that a browser page and database belong to the same environment. Follow the [startup diagram](../visual-atlas/system-architecture.md) before typing commands.

The inspected machine is Apple Silicon (`arm64`), 8 GB unified RAM. Observed tools: Python 3.14.6 in `.venv`, Node 25.6.1, npm 11.9.0, Ollama 0.40.22 and native PostgreSQL 15.15. The application pins Next 16.5.1, React 19.3.1 and its Python dependency closure. Node 20.9+ is required by this Next version; the Docker configuration uses Node 22 and Python 3.13. These observations are not a claim that every operating system was tested.

**Safety:** the running native demo uses browser port 3000 and API port 8000. Do not stop, migrate, seed or reset that database for an exercise. Academy experiments use a separate database/API on port 8011. Use the lab manifest and the academy launcher documented by the academy entry point; do not copy a credential-bearing connection string into notes or screenshots. A port already in use is a signal to inspect ownership, not to kill a process blindly.

## 1. Read-only inventory

Run from the project root:

```bash
cd /Users/user/Desktop/hydrolens_ai
uname -m
sysctl -n hw.memsize
.venv/bin/python --version
node --version
npm --version
ollama --version
pg_isready
curl --fail --silent http://127.0.0.1:8000/health
curl --fail --silent http://127.0.0.1:8000/ready
```

| Command | What / why | Affects | Success | Common error and fix |
|---|---|---|---|---|
| `cd …` | Select the root used by module imports and relative data paths. | Shell working directory only. | `pwd` ends in `hydrolens_ai`. | Wrong path: locate your checkout; do not create a second empty project. |
| `uname -m` | Identify CPU architecture. | Reads OS metadata. | `arm64` on this Mac. | Linux may report `aarch64` or `x86_64`; do not force Apple binaries there. |
| `sysctl -n hw.memsize` | Read total RAM. | Reads metadata. | `8589934592` on this Mac. | Linux lacks this key; use `free -h`. |
| Version commands | Confirm the executable actually selected. | No service mutation. | Versions above or compatible pinned setup. | “not found”: install the missing tool; do not replace the lockfile to bypass the error. |
| `pg_isready` | Ask whether a local PostgreSQL listener responds. | A readiness probe only. | “accepting connections”. | No response: identify the configured socket/host and whether your own PostgreSQL service is running. |
| `/health` | Test process liveness independently of data. | A GET request. | JSON `status=ok`. | Connection refused: wrong port or API absent. |
| `/ready` | Test the database/schema boundary. | Reads `documents` with `SELECT … LIMIT 1`. | HTTP 200, `status=ready`. | HTTP 503: database or migrations absent; liveness alone does not establish readiness. |

The hardware/version inventory was executed during academy preparation. Health and readiness outcomes are execution-specific; see the current report. Do not treat a historic screenshot as present liveness.

## Isolated Academy startup

Run once from the repository root, then keep API and web commands in separate terminals:

```bash
.venv/bin/python docs/academy/scripts/academy_lab.py prepare
.venv/bin/python docs/academy/scripts/academy_lab.py api
# In a second terminal:
.venv/bin/python docs/academy/scripts/academy_lab.py web
# In another terminal:
.venv/bin/python docs/academy/scripts/academy_lab.py status
```

`prepare` creates a dedicated `hydrolens_academy_<random>` PostgreSQL database, applies real migrations and copies frontend source into ignored runtime storage. It preserves an existing manifest. API listens on8011 and lab web on3011; the Academy teaching site on4173 is a separate static presentation, not the app. The manifest `.hydrolens/academy/runtime.json` records `database`, `database_url`, `api_url`, `web_url` and `source_root`. Never print its connection string. Query only the database name:

```bash
PGDATABASE="$(.venv/bin/python -c 'import json; print(json.load(open(".hydrolens/academy/runtime.json"))["database"])')" psql -c 'SELECT version();'
```

The launcher overrides settings for the isolated database and disables its shared token for local synthetic exercises. It has no stop/delete command. Do not use the manifest URL in screenshots. Actual preparation successfully migrated its dedicated database; API8011 readiness and web3011 HTTP200 were reported by the coordinating agent. These are startup observations, not proof of every manual lab.

## 2. Recreate a native development environment when needed

These are the repository's real commands. They are for a **new personal environment**, not a reason to overwrite the already running demo:

```bash
python3.14 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.lock
test -e .env || cp .env.example .env
```

| Command | What / why | Affects | Success / error interpretation |
|---|---|---|---|
| `python3.14 -m venv .venv` | Creates an isolated interpreter/package directory. | `.venv/`; do not run over an environment in use. | `.venv/bin/python --version` works. Missing Python: install 3.14 before retrying. |
| `source …/activate` | Makes shell `python`/`pip` use that environment. | Current shell PATH only. | `command -v python` points inside `.venv`. New terminals need activation again. |
| `pip install -r …lock` | Installs the exact application/test dependency closure. | Virtual environment packages; downloads may use internet. | Pip completes and `python -m pip check` reports no broken requirements. SSL/network errors are not a justification for disabling certificate checks. |
| `test -e … || cp …` | Copies a sample only when no private configuration exists. | Creates `.env` only if absent. | Existing configuration is preserved. Never print `.env` or commit it. |

The [settings module](../../../backend/app/settings.py) parses `.env` as data with `override=False`: explicit process environment wins. Important real settings are `DATABASE_URL`, `DATA_DIR`, `OLLAMA_URL`, `OLLAMA_MODEL`, `EMBEDDING_MODEL`, `API_TOKEN`, `CORS_ORIGINS` and `ALLOWED_HOSTS`. `BACKEND_URL` belongs to the Next configuration. `POSTGRES_PASSWORD` and `OLLAMA_COMPOSE_URL` belong to Compose. `LAB_API` used in these lessons is merely a shell convenience for an example URL, not a new application setting.

## 3. PostgreSQL versus SQLite

Native production development was demonstrated with a dedicated PostgreSQL 15 database and pgvector 1.0.0. SQLite is a labeled fallback, not a replacement for PostgreSQL full-text/HNSW behavior. Read the isolated academy database name from the academy manifest before connecting. Do not list document bodies from the running demonstration database.

For a new database that you are authorized to administer, the native setup pattern is:

```bash
createdb hydrolens_personal_lab
psql -d hydrolens_personal_lab -c 'CREATE EXTENSION IF NOT EXISTS vector;'
```

`createdb` creates a database; it does not install PostgreSQL. A duplicate-name error means choose a new name rather than dropping an existing database. `CREATE EXTENSION` registers already installed server files in that database; “extension not available” means server packages/build files are missing. Never install extensions into an unrelated database to satisfy a tutorial. The current native machine lacks PostGIS; [Lab 11](11-postgis.md) is conditional and must not be represented as a successful native spatial run.

A private authorized `DATABASE_URL` uses SQLAlchemy's async PostgreSQL driver (`postgresql+asyncpg`). Password-bearing values must stay outside this repository's tracked documentation. With your isolated environment configured, migrate it:

```bash
.venv/bin/python -m alembic -c backend/alembic.ini upgrade head
```

This reads [migration environment](../../../backend/migrations/env.py) and applies revisions `0001`/`0002`; success leaves `alembic_version=0002` and four application tables. It changes the selected database. A missing `documents` table after startup usually means the API and migration selected different `DATABASE_URL` values. Migration SQL is not run automatically by ordinary native Uvicorn startup.

## 4. Local models: inspect first, download only when missing

```bash
curl --fail --silent http://127.0.0.1:11434/api/tags
ollama list
```

Both calls read installed model metadata. The existing machine already has `qwen2.5:1.5b` (Q4_K_M, about 986 MB) and `embeddinggemma:300m-qat-q4_0` (Q4_0, about 239 MB). Do not download a new large model or launch simultaneous benchmarks on this 8 GB host without approval.

If **your own** Ollama process is absent, this existing repository command starts one on loopback:

```bash
OLLAMA_NO_CLOUD=1 OLLAMA_MAX_LOADED_MODELS=1 OLLAMA_NUM_PARALLEL=1 ollama serve
```

It affects a server process on port 11434, not the FastAPI process. “Address already in use” often means Ollama is already running; inspect `/api/tags` instead of starting a second daemon. On a fresh approved setup only, model installation commands are `ollama pull qwen2.5:1.5b` and `ollama pull embeddinggemma:300m-qat-q4_0`. These download weights and consume disk/network; they are not health checks. EmbeddingGemma uses Gemma Terms of Use, while the packaged Qwen license is Apache 2.0.

## 5. API and frontend startup

For the original native application, the documented commands are:

```bash
.venv/bin/python -m uvicorn backend.app.main:app --env-file .env --host 127.0.0.1 --port 8000
```

```bash
cd frontend
npm ci
npm run dev
```

The first command imports [main.py](../../../backend/app/main.py), binds the API and opens no public interface. It does not migrate or seed automatically. “Address already in use” means inspect the existing process; do not stop it during academy work. `npm ci` recreates packages from the lockfile and copies the pinned MapLibre worker through `postinstall`; `npm run dev` starts Next on port 3000. Missing worker requests suggest a failed postinstall, not bad geographic coordinates.

For production-mode inspection, `npm run build` compiles routes and `npm run start` serves that output. Do not run a build in a directory whose live `.next` output is being used unless you control the environment. Academy browser work uses an isolated API or an isolated frontend copy; the running demonstration is preserved.

Open `/observatory`, `/library`, `/assistant`, `/simulator` and `/infrastructure`; `/` is the separately labeled synthetic overview. [The Next rewrite](../../../frontend/next.config.ts) forwards `/api/*` to `BACKEND_URL`; a frontend page can load even when that upstream is wrong.

## 6. Data initialization

No external request is needed for the bundled January 2025 NASA sample: the backend reads retained raw data/provenance from `datasets/` and verifies its SHA-256. It represents gridded estimates, not wells. Additional public-data ingestion is available through `scripts/ingest_power.py`; it writes the selected database and source files, so use the academy environment.

The real optional research seeding script is:

```bash
.venv/bin/python scripts/seed_research.py --api http://127.0.0.1:8011
```

It posts the bundled licensed paper to the chosen API and needs working local embeddings. Prefer the small original synthetic academy fixture first; its creator/experiment instructions are [Lab 04](04-pdf-ingestion.md). A successful upload returns HTTP 201 and `status=indexed`; indexing is synchronous in this MVP, not an unseen queue worker.

## 7. Linux, Docker and optional GPU branches

Linux lacks Apple's Metal acceleration and `sysctl hw.memsize`; use `uname -m`, `free -h`, the appropriate Python/Node installers and native CPU Ollama or the supplied Compose CPU profile. The repository does not contain a universal Linux package-manager installer. Do not paste macOS Homebrew paths into Ubuntu.

Docker is absent on the inspected Mac. The supplied configuration is real, but container build/run is a **not-run branch here**, not a successful deployment:

```bash
docker compose config --quiet
docker compose up --build -d
curl --fail http://127.0.0.1:8080/ready
```

These respectively validate the configuration, build/start `db`, `backend`, `web`, `nginx`, and probe database readiness. Compose uses a private generated `POSTGRES_PASSWORD`; do not show expanded configuration output containing it. `db` supplies PostgreSQL 17 + PostGIS + pgvector; the API runs Alembic before Uvicorn. Containers use service DNS names, so `localhost` inside `backend` is not `db` or the Mac host.

An approved Linux CPU configuration uses `OLLAMA_COMPOSE_URL=http://ollama-cpu:11434` plus `docker compose --profile cpu-ai up --build -d`. The optional NVIDIA branch is the actual override:

```bash
docker compose -f docker-compose.yml -f infrastructure/docker/compose.gpu.yml config --quiet
```

This validates only. Actual startup needs an NVIDIA GPU, Docker engine and NVIDIA Container Toolkit. Neither Apple Metal nor a declared GPU reservation proves a Linux GPU run. Follow [infrastructure operations](../../../infrastructure/README.md) and [Lab 14](14-docker-testing.md). No container/image removal or shared service shutdown is part of this lesson.

## Stop and reflect

Before continuing, predict which health probe fails if migrations are omitted but Uvicorn imports successfully. Then execute only the read-only inventory and explain the difference between process liveness, database readiness and model availability. Keep your prediction until you have observed the outputs.
