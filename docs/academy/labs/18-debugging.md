# Lab 18 — Diagnose a boundary before changing it

**Objective:** follow browser → proxy → API → database/model/source instead of reinstalling everything. Start with liveness, readiness, response status and `X-Request-ID`. Never stop the interview demo to manufacture a failure.

```bash
.venv/bin/python docs/academy/scripts/academy_lab.py status
curl -sS -i http://127.0.0.1:8011/health
curl -sS -i http://127.0.0.1:8011/ready
curl -sS http://127.0.0.1:8011/api/infrastructure
```

`status` reads the Academy manifest and probes its processes; it is not a repair command. Infrastructure `available=false` can be a valid HTTP 200 dependency observation. Never paste the manifest's `database_url` into an issue.

| ID / symptom | Safe reproduction and observation | Likely boundary / correction | Restore and verify / evidence |
|---|---|---|---|
| DBG-01 Page unavailable | Wrong unused localhost port; browser Network connection refused. | Listener/port, not a failed SQL query. Start your own Academy web terminal using the launcher. | Lab page 3011 returns 200. No service stopped; manual outcome not run by author. |
| DBG-02 API unreachable from page | Inspect actual `/api` proxy response and Next server terminal; compare direct8011 health. Do not rewrite production BACKEND_URL. | Proxy target, allowed host or absent lab process. Confirm copied lab config. | Page request and direct API agree. [Next config](../../../frontend/next.config.ts). |
| DBG-03 Health200/readiness503 | Read code or automated dependency substitute; stopping PostgreSQL requires explicit permission. | DB URL, server, migrations or missing tables. Inspect sanitized DB error class; do not log DSN. | Own lab migration/head and `/ready`200. Never reset main DB. [readiness](../../../backend/app/main.py). |
| DBG-04 Upload rejected | Tiny mislabeled PDF/NUL TXT via isolated API. | Content/type/size validation, not necessarily Ollama. Read status422/413. | Correct synthetic fixture, indexed status and chunk rows. No delete API; use dedicated DB lifecycle. |
| DBG-05 Upload503 | Use mocked embedding failure in pytest, not daemon shutdown. | Embedding model unavailable, wrong dimensions, deadline or admission capacity. | Inspect `/api/infrastructure`; correct model tag; retry one small fixture. No partial document expected. |
| DBG-06 Search empty | Filter to unrelated isolated document or use clearly unsupported question. | Wrong model tag/filter, cosine floor or no evidence. Empty response can be correct. | Inspect retrieved chunks and document embedding_model, do not lower threshold solely to force an answer. |
| DBG-07 Citation unexpected | Compare returned chunk ID/page/excerpt with `GET /api/documents/{id}/chunks`. | Extracted PDF text/page order, neighboring context or semantic irrelevance. | Exact membership plus manual scientific relevance checks; fabricated IDs must fail closed. |
| DBG-08 Stream appears delayed | Browser Network event timing versus returned measured model timing. | Server buffers model output to verify extractive selection before SSE text. | Receive metadata/text/done; don't equate first network event with model TTFT. |
| DBG-09 CSV rejected | Duplicate date/negative rain/nonfinite value in synthetic copy. | Schema, date uniqueness, units or size. | Correct fixture and explicit data_kind; persistence and coordinates roundtrip. |
| DBG-10 Map misplaced | Inspect GeoJSON coordinates and hemisphere labels. | Longitude/latitude reversal, degree/meter confusion or mislabeled synthetic position. | Validate ranges, SRID and provenance. Never invent well locations to fill map. |
| DBG-11 Numerical discrepancy | Recalculate default scenario independently. | Millimeter→meter or km²→m² conversion, pumping sign, annual versus cumulative. | 300/1000×100×1e6×0.15 =4.5million m³ recharge. Compare response, do not modify expected answer to match error. |
| DBG-12 Docker unavailable | `docker --version` absent on inspected Mac. | Missing client/engine, not broken app. | Continue native workflow; Docker instructions remain untested until an engine is available. |
| DBG-13 High memory/slow model | Inspect memory/activity without stress; read measured model residency and benchmark report. | Unified RAM contention, model size, context, concurrent workloads. | One small model at a time; serialize workloads; stop only your own explicitly identified process if authorized. No OOM or daemon stop was induced. |
| DBG-14 Tests fail at ports | Read Playwright config before launch. | Existing8000/3000 demo collision. | Use isolated Academy config; do not kill owning processes or reset their DB. |
| DBG-15 PostGIS missing | Read `pg_extension`; no installation. | Native database lacks extension or permissions. | Mark conditional SQL not run; use documented Docker target when approved. No fictitious successful spatial test. |

**Every failure record:** timestamp, lab URL, sanitized request, expected/actual status, request ID, relevant terminal lines, hypothesis, one reversible change, rerun and remaining limitation. Read logs from the specific API/web terminal, not a guessed log file path. Screenshot only synthetic pages.

**Acceptance:** distinguish symptoms from verified root causes. All deliberate daemon/database/NGINX stops, memory stress, auth changes and data-corruption experiments require permission and a restoration plan; none were executed by this document author.
