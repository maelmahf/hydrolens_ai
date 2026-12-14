# Lab 19 — Rehearse an honest research demonstration

**Objective:** deliver a reproducible five-minute explanation plus a two-minute recovery path. This is an independent prototype for the Al-Haouz-Mejjate research context, not an official IWRI/UM6P product. Never describe the query location as an observed well.

## Before the interview

Run the Academy `status` command, check health/readiness, verify intended model tags and the current [test report](../TEST_REPORT.md). Use the isolated lab browser3011/API8011 for practice; the existing interview demo remains3000/8000. Run model preparation well before presenting, not while screen sharing credentials. Confirm a legitimately reusable PDF or the labeled synthetic fixture is already indexed. No paper license is implied by an upload form.

| Time | Actual action / explanation | Evidence and acceptance |
|---|---|---|
| 0:00–0:40 | Open Overview. Say “This independent local prototype connects environmental provenance with source-grounded document search.” | Explain observed/estimated/modeled/synthetic labels. Show only working navigation; mobile/CMS/HPC are later work. |
| 0:40–1:30 | Open environmental data, date-filter NASA POWER January2025 and inspect map/chart/export. | MERRA-2-derived grid estimates at query point, not measured groundwater. Precipitation period total13.32mm and mean temperature≈11.7748°C are cached-fixture values; verify current date filter. Show URL/provenance and units. |
| 1:30–2:20 | Library: show indexed synthetic or properly licensed PDF, physical page chunks and metadata. | Explain PDF extraction→1000-character chunks/150 overlap→768-dimensional local embeddings→PostgreSQL. Embedded author/title remains unverified. Upload is synchronous; don't promise a worker queue. |
| 2:20–3:25 | Ask a question supported by the chosen fixture; open citation card and compare exact supporting passage/page. Then ask unsupported live groundwater level. | Server accepts a retrieved passage selection, not arbitrary model prose. Exact source membership is checked; scientific relevance still needs evaluation. Unsupported evidence should abstain. Never claim document Q&A verifies the paper's truth. |
| 3:25–4:10 | Scenario: run documented baseline and change pumping. | Recharge4.5million m³/year under 300mm,100km²,0.15 assumptions. Discuss constant forcing and water-balance equation; educational conceptual model, no calibrated forecast or MODFLOW run. |
| 4:10–5:00 | Infrastructure and architecture. | Identify local Ollama model, measured latency/TTFT where available, hybrid vector+keyword retrieval, explicit API contracts, tests and remaining limitations. Do not claim real cluster, Docker or GPU execution without evidence. |

**Actual rehearsal status:** not performed by this lab author. Root preparation reports health/readiness and safe API checks separately; a startup check is not a complete timed rehearsal. Record the next rehearsal date, exact questions, document ID, answer excerpt, timing and failure recovery in the report.

## Two-minute fallback

If the model is unavailable, show the infrastructure observation, indexed page/chunk viewer and previously saved *clearly dated* evaluation artifact; explicitly say live inference is unavailable. If network is absent, show cached NASA data with retrieval timestamp, not a “live” badge. If database readiness fails, do not reset the demo: show the architecture and dated test evidence while explaining the failed dependency. Never replace a failed live answer with an unlabeled fabricated response.

## Questions to practice

- Why PostgreSQL and pgvector? One transactional document/chunk store plus vector and full-text retrieval; SQLite fallback does not prove PostgreSQL behavior.
- Why this model? Small quantized local model fits the inspected8GB machine; cite measured benchmark, not a larger-model assumption.
- Why exact citations? Persisted chunk/page IDs and server-owned excerpts limit invented references; relevance, completeness and scientific correctness remain separate evaluation dimensions.
- Is this calibrated hydrogeology? No. Constant annual conceptual balance; requires observed data, calibration/validation and specialist review before scientific forecasting.
- How are prompt injections handled? Documents remain evidence; no arbitrary shell/SQL tools; fixed typed tool registry and extractive selection reduce authority. This is defense in depth, not universal jailbreak immunity.
- What is missing? Per-user ACL/authentication, official station observations, tested deployment/GPU/cluster paths, complete semantic retrieval quality and P2 mobile/CMS.

**Acceptance:** every displayed number names its dataset or deterministic equation; every model answer opens real stored evidence; at least one abstention is demonstrated; limitations and failed steps are said plainly. Links: [main interview guide](../../INTERVIEW_DEMO.md), [architecture](../../ARCHITECTURE.md), [API](02-api-testing.md), [debugging](18-debugging.md).
