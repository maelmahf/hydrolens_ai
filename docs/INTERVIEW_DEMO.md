# Interview walkthrough — December 16, 2026, 13:20 Morocco time

HydroLens is an independent prototype, not an official IWRI or UM6P product. The purpose is to demonstrate software/data/AI engineering judgment and clear scientific boundaries.

## Before the interview

Use README.md native startup, verify `/ready`, pull the exact models ahead of time, and seed the permitted bundled paper. Do not depend on downloading model weights during the interview. Run tests/evaluation using the same database/model configuration. Keep a private backup and the original source/provenance files. Close unnecessary browsers and do not benchmark concurrently on8 GB RAM.

Open `/observatory`, `/library`, `/assistant`, `/simulator` and `/infrastructure`. Screenshots are in `docs/screenshots/`; they are evidence/fallback images, not substitutes for live functionality. Confirm that the latest actual inference run succeeded before presenting a model answer.

## Seven-minute live sequence

1. **Purpose and independence (30s).** State the Al-Haouz-Mejjate case study and independent proof-of-concept status. Show planned modules are not fake active buttons.
2. **Real environmental context (90s).** On the Observatory, explain the NASA POWER point near Marrakech. Display 31 daily records for January 2025, period precipitation13.32mm (UI may round13.3) and mean temperature11.7748°C. These are gridded estimates, not wells, aquifer storage or groundwater depth. Filter dates, inspect the chart/map, export CSV/GeoJSON and show provenance.
3. **Scientific source handling (60s).** On Library, show the CC BY4 paper, DOI, 26 physical pages and indexed chunks. Explain rights verification, bounded uploads and no OCR. If already indexed, repeat upload demonstrates content-hash idempotency rather than duplicate indexing.
4. **Grounded local assistant (90s).** Ask a question that passed the actual evaluation, such as the method used for robust holistic mapping. Open its citation to the stored physical-page excerpt. Explain that this MVP selects verified quotations, deliberately trading fluency for auditable support. Ask an unsupported question and show abstention. Do not claim multilingual answer translation merely because multilingual queries and the UI work.
5. **Deterministic scenario (60s).** Set area 10km², precipitation300mm/year, recharge fraction0.1, pumping400000m³/year, inflow20000, other discharge10000 and outflow10000, over 2 years. Expected recharge300000m³/year, annual net balance−100000m³ and cumulative−200000m³. Show sensitivity/comparison; call it conceptual and uncalibrated.
6. **Engineering and resources (60s).** Infrastructure shows actual local model tags and hardware. Explain async persistence, migrations, source hashes, fixed tools, bounded resource usage, tests and the explicit container/cluster evidence limits.
7. **Close (30s).** Describe the next research validation step: a verified well dataset and calibrated model/data-quality workflow, before richer forecasts or field deployment.

## Failure handling

If a model is unavailable, show the actual error and status; do not substitute a hardcoded answer and call it inference. Cached environmental data remains available offline, but basemap tiles may require internet; disable the basemap and retain the query-point/GeoJSON context. An empty library should explicitly say no inference occurred. A model response with invalid citations must abstain.

## Technical questions to prepare

- Why a modular monolith? It makes transaction boundaries, source lineage and local debugging tractable before measured scaling needs justify workers/services.
- Why PostgreSQL/pgvector? One transaction system for document/chunk metadata with semantic and keyword retrieval; SQLite remains a labeled portable fallback.
- What makes citations valid? Persisted document/chunk IDs,1-based source pages and exact excerpt substring checks, not a model-written DOI.
- Can documents execute tools? No. Documents are untrusted evidence and the selector has no tool authority. Deterministic tools are an explicit validated API allowlist.
- Is quoted text scientifically true? Not automatically. Citation integrity proves support in a source, not source correctness or reproduced findings.
- What does NASA POWER represent? Gridded meteorological estimates for a query point, not measured groundwater or a spatial aquifer average.
- Why small quantized models? The actual M1 has8 GB unified memory. Serialized model use, controlled context and unloading reduce resource pressure; speed/quality claims need the recorded benchmark.
- What was not tested? Distinguish native checks from Docker/GPU/SLURM execution; see PROGRESS.md and LIMITATIONS.md.
- What about mobile/Drupal/MODFLOW? These remain planned P2 work until core data, inference and demonstration reliability are established.
