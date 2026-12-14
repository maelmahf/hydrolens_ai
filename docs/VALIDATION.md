# Validation evidence — December 14, 2026

## Skills

All 11 HydroLens project skills passed the official skill-creator validator and the repository structure validator. Instructions include activation conditions, implementation rules, real/conditional commands and acceptance criteria. No duplicate shared AGENTS.md content was added to skills.

## Backend and data

`TEST_POSTGRES_URL=<authorized native HydroLens DSN> .venv/bin/python -m pytest backend/tests -q`: final run recorded in PROGRESS.md. Tests cover typed API contracts, queries, input/body/rate/auth/origin controls, PDF subprocess extraction/page metadata, upload idempotency and rollback, source-owned citations and forged-output rejection, model protocol/deadlines, CSV/provenance/GeoJSON, deterministic tools/scenarios and actual PostgreSQL vector/full-text operations in a disposable schema.

Model-independent tests intentionally mock model responses. They do not establish local model quality. Real scientific PDF upload and inference were separately exercised through production browser/API/PostgreSQL and the 21-case actual-model evaluation.

Additional checks:

- SQLite Alembic upgrade→downgrade→upgrade: passed.
- Native PostgreSQL 15 with pgvector 1.0.0, revisions 0001/0002: applied successfully.
- Native PostgreSQL dump/restore into a generated disposable database: passed after indexing 1 document/135 chunks; counts and migration revision match. Matching PostgreSQL 15 client binaries were used.
- Real NASA POWER fetch CLI:7 additional records persisted with original bytes/hash; bundled31-day response and provenance remain unchanged.
- Python fatal/undefined-name/import lint (`ruff --select F,E9`), compilation and `pip check`: passed.
- `pip-audit -r backend/requirements.lock` and production npm audit: no known advisories reported at execution. These are advisory scans, not security certifications.

## Browser and frontend

Final full Playwright suite:20/20 passed on Chromium desktop and Chromium mobile emulation. Tests start real servers with an isolated migrated SQLite database. They preserve the8 baseline synthetic-dashboard checks and add12 research journeys: real NASA filters/CSV/GeoJSON, deterministic simulator/comparison, labeled CSV persistence, live configuration, Arabic RTL/dark mode, actual empty-library SSE abstention/history and exact cited-passage focus/keyboard dismissal.

The citation UI contract fixture is explicitly synthetic and does not count as model inference evidence. Separate `frontend/scripts/live-research-smoke.mjs` exercises actual permitted PDF upload, local embedding, source-supported model response and citation passage access on the native PostgreSQL production stack without network mocks. Its browser-error list was empty.

Strict TypeScript and production build pass. Actual desktop/mobile screenshots were visually inspected under `docs/screenshots/`. Screenshots show both honest empty states and the actual indexed/source-supported workflow.

## Local AI

Actual model tags/digests,21-case scores, two expected-excerpt misses, latency definitions and cold/warm performance are recorded in [AI_EVALUATION.md](AI_EVALUATION.md) and JSON artifacts under `docs/evaluation/`. Exact quotation support is distinguished from factual correctness and question relevance.

## Infrastructure boundaries

The official standalone Compose 5.8.1 binary was SHA256 verified. Base, CPU-AI, backup and GPU-override configurations passed schema validation. Shell/SLURM syntax, benchmark protocol and local simulation workload checks passed. Docker Engine is absent on this Mac: images/container runtime, Docker-side backup restore, NVIDIA execution and actual SLURM jobs were not tested. GitHub Actions configuration is present but no remote run is claimed.

The native restore pass does not certify the container backup sidecar. Mobile/Expo, Drupal, MODFLOW and real monitoring-well ingestion are deferred; no placeholder interface is presented as a working implementation of those features. Basic keyboard/semantics/responsiveness were tested, not a complete accessibility audit or physical mobile-device study.
