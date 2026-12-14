# Interview MVP implementation plan

Target: December 16, 2026, 13:20 Morocco time. Independent prototype, not an institutional product.

## M0 — Evidence and environment

- [x] Inspect existing dashboard/API and skills.
- [x] Detect Apple Silicon, 8 GB RAM; Docker/Ollama initially absent.
- [x] Verify publications, projects, datasets and reuse rights in RESEARCH.md.

Acceptance: sources have verified identifiers and access/license status; hardware choices are recorded.

## M1 — Durable documents and environmental data (P0)

- [x] Async SQLAlchemy models and Alembic migrations; native PostgreSQL/pgvector tested, PostGIS container target and portable SQLite fallback explicitly distinguished.
- [x] Safe bounded PDF/TXT ingestion with page-level chunks, hashes and real local embeddings.
- [x] Ingest NASA POWER estimates and preserve raw response and provenance.
- [x] Test persistence, validation, PDF parsing, ingestion idempotency and geographic contracts.

Acceptance: a scientific document can be uploaded and reopened after process restart; source pages resolve; real environmental estimates have origin and units.

## M2 — Local grounded assistant (P0/P1)

- [x] Native Ollama with one 1.5B quantized model and local multilingual embeddings.
- [x] Keyword/vector hybrid retrieval and citation verification.
- [x] Source-owned extractive answers, availability-aware abstention, stored/displayed history, verified buffered SSE and explicitly invoked deterministic tools.
- [x] Twenty-one-case actual-model evaluation with measured retrieval/citation/abstention/latency and explicit limits.

Acceptance: actual local model invocation and source-supported answer demonstrated; unsupported questions abstain; malicious document text gains no execution authority.

## M3 — Complete web journeys and simulation

- [x] Real environmental charts/map, provenance and honest synthetic observations.
- [x] Scientific library upload, local copilot, exact citation passage viewer and actual model status.
- [x] Deterministic conceptual water-balance simulator.
- [x] Core EN/FR/AR controls/navigation, RTL, responsive light/dark interfaces; some technical notes remain English.

Acceptance: real browser tests verify critical journeys, filters, error paths and mobile layout. Conceptual scenarios never imply calibrated forecasts.

## M4 — Reproducibility and interview readiness

- [ ] Docker Compose, NGINX, health/readiness, metrics/logging, backups and CI.
- [x] Setup/API/security/limitations/evaluation/interview documentation, actual run artifacts and screenshots.
- [x] Execute available native checks and distinguish unverified Docker/GPU/cluster environments.

Acceptance: documented native setup is reproduced; container configuration is validated as far as available; remaining blockers are explicit.

P2 mobile, Drupal, HPC execution and MODFLOW are deferred until P0 is stable. Example SLURM paths do not establish actual cluster execution.
