# HydroLens progress

## Mission start — 2026-12-13


Environment audit: arm64 macOS, 8,589,934,592 bytes RAM. Docker and Ollama absent at mission start; PostgreSQL client present. No Git commits yet; all existing project files are untracked baseline work and are being preserved.


In progress: authoritative research, web research journeys, infrastructure configuration, async storage and RAG. Specialized agents own distinct files. See IMPLEMENTATION_PLAN.md for milestone acceptance.

## Core research milestone — 2026-12-14

Completed code and data:

- Verified the requested research organizations/projects, all five publication identities and per-source rights decisions. Downloaded one permitted CC BY4 paper with hash/provenance; prepared 21 evaluation cases with 15 exact page-supported excerpts.
- Preserved a 31-day NASA POWER response/provenance; executed the real fetch-and-persist CLI for an additional 7-day series. Data are estimates, not groundwater measurements.
- Added async SQLAlchemy document/chunk/conversation/dataset persistence, Alembic revisions 0001/0002, PostgreSQL vector and full-text indexes, page-preserving PDF/TXT ingestion, model adapters, hybrid retrieval, extractive citation verification, validated buffered SSE and deterministic scientific tools/simulation.
- Added safe input bounds, shared optional X-API-Key gate, strict CORS, per-IP rate limits, four active POST slots, killable parser subprocess and model admission/execution deadlines. Independent review drove fixes for duplicate uploads, malformed model JSON, invalid key encodings and CSV parser errors.

Files: `backend/app/{db,settings,research_api,research_schemas,environment,tools}.py`, `backend/app/rag/`, `backend/app/simulation/`, `backend/migrations/`, extended tests, data artifacts and new ingestion/seed/evaluation scripts.

Commands/results:

- `TEST_POSTGRES_URL=... .venv/bin/python -m pytest backend/tests -q`:43 passed before the latest protocol-test additions. PostgreSQL test uses a disposable schema and the actual vector/full-text SQL branch with deterministic fixture vectors, not a model-quality claim.
- SQLite Alembic upgrade→downgrade→upgrade round trip: passed; PostgreSQL 15/pgvector 1.0 migrations applied successfully.
- `.venv/bin/pip-audit -r backend/requirements.lock`: no known vulnerabilities reported at execution. Runtime/test dependency closure is pinned separately from developer audit tools.
- Real NASA fetch CLI:7 records persisted; raw source bytes and SHA retained under ignored `.hydrolens/sources/`.
- Compose v5.8.1 configuration validation passed base/CPU-AI/backup/GPU variants; Docker engine absent, so image builds and runtime/restore remain untested.

Remaining: complete real model downloads and licensed-paper ingestion/evaluation; finish frontend rendered checks/screenshots; execute local benchmark and update final evidence. Initial model pulls were interrupted by transient networking/DNS errors and resumed. No model performance or complete P0 claim yet. Mobile/CMS/cluster execution remains deferred.


## Real local RAG browser milestone — 2026-12-14

The actual production Next.js UI and native FastAPI/PostgreSQL backend completed the critical path without model mocks. `cd frontend && node scripts/live-research-smoke.mjs` uploaded the8,188,411-byte CC BY4 paper, indexed 26 physical pages into 135 chunks using quantized local EmbeddingGemma, asked the method question through verified SSE and opened the actual supporting page. All returned citation IDs/pages/excerpts were checked against stored chunks; uncaught browser errors:0.

Observed first successful method answer: local Qwen2.5:1.5b,6,471ms API latency; model first-token4,455.37ms and47.27 generated tokens/s for this one cold request. These are one-run measurements, not general model performance claims. Generation/embedding models were unloaded afterward; actual21-case evaluation and controlled benchmark are now running sequentially.

Artifacts: `.hydrolens/live-browser-result.json`, `docs/screenshots/library-indexed-desktop.png`, `docs/screenshots/assistant-grounded-desktop.png`. Main unit/integration suite reached49 passing tests; frontend20-test suite and targeted4 assistant checks pass.

## Final native MVP checkpoint — 2026-12-14

Completed working vertical slices:

- Real NASA POWER environmental estimates with source bytes/hash/units, interactive map/chart, date filters, CSV import/export and GeoJSON query-point export.
- Native PostgreSQL/pgvector persistence and reversible migrations; permitted PDF/TXT upload, local embeddings,135 indexed chunks across 26 source pages, hybrid retrieval, source-owned extractive answers, exact citation/page access, stored history and verified buffered SSE.
- Deterministic structured tools and conceptual water-balance/sensitivity/comparison UI.
- Core English/French/Arabic controls and RTL, light/dark themes, responsive layouts, loading/error/empty states and honest planned-P2 labels.
- Local model/hardware status, actual inference metrics/benchmark, health/readiness, structured logs, advisory scans and validated deployment/CI/backup/SLURM configuration.

Final executed checks:

| Command/check | Actual outcome |
|---|---|
| `TEST_POSTGRES_URL=... .venv/bin/python -m pytest backend/tests -q` |53 passed; includes an actual PostgreSQL vector/full-text test in a disposable schema. One Starlette/httpx compatibility deprecation warning remains.|
| `PATH=<project .venv>/bin:$PATH npm run test:e2e` |20/20 passed, desktop+mobile Chromium, isolated migrated SQLite; exact citation focus and keyboard dismissal verified.|
| `npm run typecheck && npm run build` |Passed for all implemented routes.|
| Python fatal/undefined/import lint and compilation |Passed.|
| `pip-audit` and production `npm audit` |No known advisories reported at execution.|
| Native matching-client dump/restore check |Passed after indexing 1 document/135 chunks; restored counts/revision match.|
| Actual production browser PDF→index→answer→passage journey |Passed without model mocks; uncaught browser errors0.|
| Real21-case local evaluation |15/15 expected passages retrieved;13/15 expected answer excerpts returned;19/19 answerability decisions correct;4/4 unsupported/adversarial cases abstained;2/2 numerical tools passed;100% emitted citation/source matching.|
| Actual native inference benchmark |One cold +one warm run:48.18/47.99 generated tokens/s; cold/warm wall2.827/0.680s; first model text2.186/0.032s.|
| Standalone Compose schema validation |Passed; Docker engine/build/runtime unavailable locally.|

Files updated: backend services/schemas/migrations/tests; frontend research routes/components/contracts/browser tests; infrastructure and scripts; source/evaluation artifacts; required README/AGENTS and research/API/security/architecture/limitations/interview/progress documents. Final screenshots and machine-readable evaluation/benchmark artifacts are saved under `docs/screenshots/` and `docs/evaluation/`.

Remaining issues and next priorities:

1. Two answerable cases (`paper-feature-selection`, `paper-bivariate-split`) did not return their expected excerpt. Source integrity is not a guarantee of relevance or scientific truth. The small set was used during refinement and is not held-out validation.
2. Docker Engine is absent. Container image build/runtime, container backup-sidecar restore and remote GitHub Actions execution remain unverified. Native setup is the demonstrated path.
3. Native PostGIS spatial queries and real monitoring-well measurements/locations were not acquired or demonstrated; the supplied container target includes PostGIS. GRACE/CHIRPS/Copernicus source research is documented but only NASA POWER was ingested.
4. Mobile/Expo offline synchronization, Drupal CMS, actual GPU/SLURM execution and MODFLOW remain P2 work. No placeholder functionality is claimed working.
5. Some scientific technical notes remain English; core controls/navigation are multilingual. There is no production identity/tenant ACL or automatic conversational follow-up resolution.

Native setup, exact source/evaluation provenance, interview walkthrough and operational evidence are in README.md, AI_EVALUATION.md, INTERVIEW_DEMO.md and LIMITATIONS.md. No Git commits or external publication/deployment were performed.

## Map provenance regression closure — 2026-12-14

A final review caught incorrect hardcoded NASA popup attribution for imported CSVs and fixed N/W hemisphere captions. The popup now uses neutral dataset attribution, hemisphere labels follow actual coordinate signs, and basemap visibility is retained when map coordinates change. Regression browser checks imported a synthetic dataset at 31.63° S, 7.98° E and verified the marker caption/popup on desktop and mobile:2/2 passed. These fixtures remain explicitly synthetic. Files: `frontend/components/study-map.tsx`, `frontend/tests/research.spec.ts`.


Final handoff: native PostgreSQL API and production Next.js app restarted successfully. The final real-model browser upload/idempotency→local answer→exact passage workflow passed again with no uncaught page errors. Final map regression checks2/2 and the final strict typecheck/production rebuild pass. Local entry: `http://127.0.0.1:3000/observatory`; API readiness: `http://127.0.0.1:8000/ready`. Required13 documentation files are present.


## Visual Academy milestone — December 14, 2026

Created `docs/academy/` with 16 atlas chapters, 20 labs, 56 rendered SVG diagrams, original synthetic CC0 fixtures, actual annotated screenshots, a static learning website and reproducible isolated experiments. Production application logic was unchanged. New executions: backend pytest 53 passed/0 failed/0 skipped; safe API 10/0; static Academy browser 63/0; reviewed unique application browser checks 24 passed/2 failed. Original and rerun evidence remain separate. Two real abstention defects (absent temperature and cross-page balance) remain open. Actual existing-model embeddings/pgvector and four-request context benchmark were recorded; no new model downloads. Docker/PostGIS/SLURM runtime and disruptive injections remain untested. See `docs/academy/TEST_REPORT.md` for commands, evidence and limits; `LAB_PROGRESS.md` tracks learner checkpoints without assigning an invented score.

## GitHub presentation refresh — December 15, 2026

Reworked the README opening with a concise project introduction, existing observatory screenshot, feature/evidence comparison, stack overview, navigation and repository map. Retained setup instructions and scientific limitations, including a link to known assistant defects. No application code changed.

Validation from repository root:
- `.venv/bin/python -m pytest backend/tests -q`: 52 passed, 1 skipped; one Starlette/httpx deprecation warning.
- `git diff --check`: passed.

Changes are local; no commit or push performed.

## Repository housekeeping — December 15, 2026

Excluded local development assistant configuration and tooling from version control, removed related documentation references, and removed the CI dependency on local-only configuration. Application AI functionality and scientific provenance remain unchanged.

Validation: backend pytest passed (52 passed, 1 skipped; one deprecation warning). Local configuration validation passed for 11 structures using the virtual environment; system Python validation failed because PyYAML is unavailable. `git diff --check` passed. No browser test was required for documentation and repository configuration changes. Publication authorized by the repository owner; prepared for commit and push.
