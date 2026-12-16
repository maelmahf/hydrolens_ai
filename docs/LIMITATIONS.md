# Prototype limitations

HydroLens AI is an independent internship demonstration, not an official IWRI/UM6P service, calibrated groundwater forecast or environmental/safety decision authority. This file records implemented boundaries; current runtime/test evidence belongs in PROGRESS.md and AI_EVALUATION.md.

## Scientific data and geography

- The installed real meteorology is a NASA POWER/MERRA2 **gridded estimate** at a selected Marrakech-area point for **January 2025**, not observed station data, a groundwater measurement or an aquifer-wide average. Its 31-day precipitation sum must not be described as a complete annual total. See [DATA_SOURCES.md](DATA_SOURCES.md).
- The original eight water-quality fixtures remain explicitly **synthetic** and have no real station coordinates. No verified monitoring-well locations or groundwater-depth time series are installed. Station/groundwater tools honestly return unavailable results.
- GeoJSON support currently exports the NASA query point. It is not arbitrary GeoJSON ingestion, an authoritative aquifer polygon, PostGIS station management or validated spatial-distance analysis.
- CHIRPS, GRACE/GRACE-FO and Copernicus were researched, not necessarily installed adapters. GRACE terrestrial storage anomalies must not be relabeled groundwater depth. Literature values are source claims and have not been independently reproduced. Paper citations cannot substitute for raw observation provenance.
- CSV upload validates structure and numerical ranges, not whether user-declared observations are genuine, licensed, representative or correctly calibrated.

## Documents and local AI

- Supported uploads are text-bearing PDF and UTF-8 TXT with size/page/text/chunk limits. No OCR, scanned-document interpretation, robust equation reconstruction, figure/table extraction or bibliography-resolution service exists. PDF extraction can preserve line-wrap hyphens and glyph artifacts.
- Ingestion is synchronous; there is no durable background job queue, resumable indexing or reindex orchestration. User uploads persist extracted text/metadata, not a downloadable original PDF. The supplied licensed paper is retained separately with provenance.
- The copilot now generates source-bound scientific summaries locally. Exact citation identity/page/text and numerical-source checks do not prove every paraphrase is entailed or every publication claim is true. Small models can misinterpret tables or relationships; inspect cited passages and the [measured repair report](evaluation/rag-fix/REPORT.md). The development regression corpus is not held-out validation.
- Exact citation checks establish that text came from the indexed chunk. They do not establish that a source is true, current, internally consistent, complete or properly interpreted. For example, the bundled paper's Figure 4 color caption and nearby prose differ; do not resolve such conflicts by invention.
- Unsupported/invalid selections abstain. Similarity and injection-pattern gates are heuristics requiring measured calibration; multilingual and adversarial performance are not guaranteed. The evaluation dataset's existence is not a measured score.
- Conversation history is persisted/displayable, but prior exchanges are not automatically used as multi-turn model context. Retrieval filters are limited to document identity and bounded top-k; no reranker is enabled.
- PostgreSQL retrieval combines pgvector similarity and simple full-text ranking. The SQLite fallback uses bounded in-process cosine/token overlap and is a convenience for small local corpora, not equivalent scale or linguistic capability. Vector dimension/model compatibility must be preserved when changing embedding models.
- SSE is released only after a complete validated answer is ready. It is **buffered event delivery, not token-level inference streaming**. First SSE event latency is not time-to-first-model-token. Only actual returned model metrics should be reported.
- Numerical tools are explicit backend API operations; chat does not automatically call them. No model text has shell, SQL or tool-execution authority. External cloud AI APIs are not a core fallback.

## Scenario model

The simulator implements a deterministic, constant annual water balance: recharge plus inflow minus pumping, other discharge and outflow. Recharge is precipitation × area × a user coefficient, with explicit unit conversion. It does not simulate groundwater heads, spatial heterogeneity, delayed recharge, uncertainty distributions, feedbacks, drought dynamics or observed aquifer boundaries. Cumulative output is a storage-volume change, not water-table depth. Sensitivity changes recharge coefficient only; scenario calibration and MODFLOW integration remain future work. Source: [`backend/app/simulation`](../backend/app/simulation/__init__.py).

## Security, operations and hardware

- Optional `API_TOKEN` provides a shared local-key boundary only. No production user identity, role/tenant isolation, document ACLs, account recovery or privacy-compliance certification exists. With a blank token, admitted network callers can access shared library/history. Keep the demonstration on loopback. See [SECURITY.md](SECURITY.md).
- Upload time/text limits do not constitute a hardened PDF sandbox. There is no complete malware, adversarial-document or denial-of-service defense. Treat sensitive/private data conservatively and establish retention/deletion rules before real research use.
- API request metrics and POST rate limiting are process-local. Readiness checks the migrated database table, not model readiness, full database-extension health or backup integrity.
- An 8 GB Apple Silicon machine has tight model/database/browser memory limits. Per-process serialized Ollama calls and unload-on-completion reduce pressure but are not a global scheduler. Latency, throughput and model-quality claims require actual recorded runs on the chosen model/digest.
- Docker/NGINX/backup/CI definitions are only tested to the extent explicitly recorded. No deployment, backup restore, cluster or GPU execution is implied by configuration files. Local CLI/model installation is not proof of a reproducible container deployment.

## Deferred P2 scope

React Native/Expo offline SQLite collection, camera/GPS, synchronization/conflict resolution, Drupal JSON:API CMS, production HPC scheduling and MODFLOW integration must wait until P0 is stable. Existing example SLURM scripts are untested configuration unless a real cluster execution is recorded. Responsive mobile **web** tests do not prove a native offline field application works.

## Before extending claims

Add source licenses and quality checks for new data, obtain verified station coordinates/depth datums, measure model performance against page-grounded and unanswerable questions, verify actual browser journeys, test PostgreSQL/migrations and backups in the target runtime, and record unresolved failures. Prefer an accurate narrow demonstration over suggesting unfinished capabilities work.


Conversation history is persisted and displayed, but automatic conversational follow-up/reference resolution is not implemented. Ask self-contained questions. The generation prompt requests the question language; multilingual quality is limited to the documented cases and is not a general translation-quality guarantee.

Retrieval similarity and passage-selection behavior were tuned on the small bundled-paper set. That same-set evaluation is not an independent held-out study. Live groundwater and drinking-safety availability guards are conservative prototype policies, not comprehensive multilingual medical/regulatory reasoning.
