# HydroLens AI

### Groundwater research, with evidence in view.

Explore environmental data, inspect scientific sources, and test conceptual water-balance scenarios for the **Al-Haouz-Mejjate case study in Morocco**.

[Explore the features](#what-you-can-explore) · [Run locally](#quick-start-native-development) · [Architecture](docs/ARCHITECTURE.md) · [Demo walkthrough](docs/INTERVIEW_DEMO.md) · [Limitations](docs/LIMITATIONS.md)

![HydroLens environmental observatory with map and environmental data](docs/screenshots/observatory-desktop.png)

> **Independent research prototype.** Prepared for a groundwater research internship interview; not an official IWRI or UM6P product. Gridded estimates, observed data, modeled results and synthetic fixtures retain explicit provenance. The simulator is educational and uncalibrated.

## What you can explore

| Module | Experience | Evidence and boundaries |
| --- | --- | --- |
| Environmental observatory | Explore NASA POWER temperature and precipitation, maps, and data exports | Gridded estimates with retained source bytes, units and hashes; not monitoring-well measurements |
| Scientific library | Upload PDF/TXT documents and inspect indexed passages | Stored chunks and physical PDF pages; scanned documents require external OCR |
| Research assistant | Ask questions against the local document library | Verbatim supporting passages and citations; unsupported questions should abstain; known defects are tracked in the [validation report](docs/academy/TEST_REPORT.md) |
| Scenario simulator | Adjust annual water-balance inputs and compare outcomes | Deterministic calculations with explicit units; not a calibrated groundwater forecast |

**Built with:** Next.js · TypeScript · FastAPI · PostgreSQL / pgvector · Ollama · MapLibre

Local inference uses small Ollama models. SQLite provides a portable development fallback. No paid AI API is required.

## Inside the repository

```text
frontend/        Next.js research dashboard and browser tests
backend/         FastAPI services, migrations and API tests
datasets/        Data fixtures and scientific provenance
scripts/         Ingestion, evaluation and validation tools
infrastructure/  Deployment and operational instructions
docs/            Architecture, evidence, limitations and demo guide
```

For a guided technical tour, start with the [interview demonstration](docs/INTERVIEW_DEMO.md). The [Visual Academy](docs/academy/README.md) provides illustrated chapters and reproducible learning labs.

## Quick start: native development

Requirements: Python 3.14 (tested natively; container configuration uses 3.13), Node.js 20.9+, npm, native Ollama, and about 2 GB of free space for the selected models. The measured development machine is an Apple M1 with 8 GB RAM. Use one loaded model at a time; no cloud AI API or paid service is required.

```bash
python3.14 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.lock
test -e .env || cp .env.example .env
```

`.env` is ignored by Git. Its default SQLite URL is an explicit portable development fallback; PostgreSQL/pgvector is the intended persistence target and is separately tested. Do not expose this local prototype remotely with an empty `API_TOKEN`.

Start native Ollama in its own terminal:

```bash
OLLAMA_NO_CLOUD=1 OLLAMA_MAX_LOADED_MODELS=1 OLLAMA_NUM_PARALLEL=1 ollama serve
```

Pull the exact small-model tags once (downloads require internet; inference is local):

```bash
ollama pull qwen2.5:1.5b
ollama pull embeddinggemma:300m-qat-q4_0
```

Migrate and run the API from the root. Alembic reads environment variables, so load the trusted local configuration before migrating. `python-dotenv` parses configuration as data rather than executing a shell script:

```bash
python -m dotenv -f .env run -- python -m alembic -c backend/alembic.ini upgrade head
python -m uvicorn backend.app.main:app --env-file .env --host 127.0.0.1 --port 8000
```

In another terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open [the observatory](http://127.0.0.1:3000/observatory). Other working routes: `/library`, `/assistant`, `/simulator`, `/infrastructure`. The original explicitly synthetic observation dashboard remains at `/`.

If `API_TOKEN` is configured, enter it in the Infrastructure page for the current browser session. It is sent as `X-API-Key` and is never compiled into browser code. All admitted callers share one library/history; this is not a multi-user research repository.

### PostgreSQL and pgvector

Use a dedicated database with the `vector` extension installed. For a local PostgreSQL installation and a role already authorized to create databases/extensions:

```bash
createdb hydrolens
psql -d hydrolens -c 'CREATE EXTENSION IF NOT EXISTS vector;'
```

Set `DATABASE_URL=postgresql+asyncpg://YOUR_LOCAL_ROLE@127.0.0.1:5432/hydrolens` in `.env` (or use a password-authenticated DSN in your private configuration), then run migrations as above. Never put a real credential in tracked files. Migrations create vector and full-text indexes; SQLite stores vectors as JSON and uses a bounded in-process fallback, not PostgreSQL search.

The current development machine successfully uses a dedicated PostgreSQL 15 database with pgvector 1.0.0. The Docker target supplies PostgreSQL 17, PostGIS and pgvector. Spatial extension availability does not establish calibrated aquifer boundaries or access to monitoring wells.

### Docker setup

```bash
# Set a generated URL-safe POSTGRES_PASSWORD in your private .env first.
docker compose config --quiet
docker compose up --build -d
```

Open [the Compose application](http://127.0.0.1:8080/observatory). See [infrastructure instructions](infrastructure/README.md) for native macOS Ollama connectivity, Linux CPU/GPU options and backups. Compose configuration was validated; image builds and container runtime require an available Docker engine and are not implied by configuration checks.

## Index a permitted scientific document

Use the library upload form for PDF/TXT. The bundled 26-page paper is CC BY 4.0, with author/DOI/license/hash evidence in `datasets/papers/*.provenance.json`. To index it through the actual API:

```bash
.venv/bin/python scripts/seed_research.py
```

If authentication is enabled, supply `API_TOKEN` through the command environment. Indexing needs the configured local embedding model; it fails visibly without silently switching to an external service. Files are limited to 8 MiB, 80 pages and 200 text chunks. Scanned PDFs need OCR outside this MVP.

The assistant generates concise scientific answers locally, with citations resolved to stored chunks and physical PDF pages. Methods/results questions use separate source-bound summaries to reduce model/metric confusion. Other factual questions use focused sentence windows. Unknown citations, unsupported numerical values and invalid output fail closed. Unsupported questions abstain; arithmetic requests require deterministic scientific tools. The UI labels generated answers separately from legacy source excerpts. SSE remains buffered until validation. Source identity is not a guarantee of semantic entailment or scientific truth. See [the RAG repair report](docs/evaluation/rag-fix/REPORT.md) for actual before/after answers and limitations.

## Data and deterministic calculations

- The bundled NASA POWER response contains 31 daily temperature/precipitation records for January 2025 at a query point near Marrakech. These are **MERRA2 gridded estimates**, not well observations or an aquifer-wide mean. Raw bytes, request URL, units, timestamp and SHA-256 are retained.
- CSV import/export and GeoJSON point export preserve explicit data kinds and source context. No actual monitoring-well coordinates or groundwater-depth time series were acquired.
- The simulator computes `recharge + inflow − pumping − other discharge − outflow` with explicit annual volumes and unit conversions. It is educational and uncalibrated, not a groundwater forecast.
- `/api/tools` exposes validated deterministic history/balance/search operations. The LLM has no authority to run arbitrary SQL, shell commands or tools.

Refresh a bounded real NASA POWER series and store both original bytes and normalized records:

```bash
.venv/bin/python scripts/ingest_power.py --start 2025-01-01 --end 2025-01-07
```

## Tests and evaluation

```bash
.venv/bin/python -m pytest backend/tests -q
# Optional: real PostgreSQL integration in a disposable schema of an authorized test DB.
TEST_POSTGRES_URL=postgresql+asyncpg://YOUR_LOCAL_ROLE@127.0.0.1:5432/hydrolens \
  .venv/bin/python -m pytest backend/tests/test_postgres.py -q
cd frontend
npm run typecheck
npm run build
npx playwright install chromium
PATH="../.venv/bin:$PATH" npm run test:e2e
```

Browser tests launch real API/web servers on ports 8000/3000. Stop unrelated services on those ports first. Model-independent tests use explicit fixtures and do not establish actual model performance. Execute real evaluation and benchmarking separately:

```bash
.venv/bin/python scripts/evaluate_rag.py --out .hydrolens/rag-evaluation.json
.venv/bin/python scripts/benchmark_ollama.py --models qwen2.5:1.5b \
  --runs 1 --warmup 0 --tokens 64 --out .hydrolens/benchmark.json
```

The evaluation set has 21 manually reviewed cases, including page-supported facts, French/Arabic questions, unsupported/adversarial questions and numerical tools. Scores and latency are reported only when a real run has completed; see [evaluation](docs/AI_EVALUATION.md) and [progress](docs/PROGRESS.md).

## Interface preview

![Conceptual scenario simulator](docs/screenshots/simulator-desktop.png)

## Documentation

[Architecture](docs/ARCHITECTURE.md) · [Implementation plan](docs/IMPLEMENTATION_PLAN.md) · [Verified research](docs/RESEARCH.md) · [Data sources](docs/DATA_SOURCES.md) · [API](docs/API.md) · [Security](docs/SECURITY.md) · [Limitations](docs/LIMITATIONS.md) · [Interview demonstration](docs/INTERVIEW_DEMO.md) · [HPC](docs/HPC.md)

P2 mobile field collection, Drupal, actual cluster execution and MODFLOW are deferred until core MVP stability. Example SLURM files are not evidence of cluster execution. UI navigation exposes working modules; implementation limitations remain explicit.

Optional comparison: `ollama pull qwen2.5:3b` and set `OLLAMA_MODEL=qwen2.5:3b` before restarting the API. This model was tested locally on the 8 GB M1; the smaller 1.5B model remains the default to retain memory headroom. The 3B model uses the [Qwen Research License](https://ollama.com/library/qwen2.5:3b), unlike the 1.5B model's Apache 2.0 license. No automatic model or cloud fallback is used.
