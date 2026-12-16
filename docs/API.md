# HydroLens API

Implementation reference for the current local prototype. Start the backend using README.md and apply Alembic migrations before database-backed requests. Generated contracts are available at `/openapi.json` and the interactive `/docs` page. Schema validation errors use FastAPI's `detail` response. This document describes implemented behavior, not a promise of production API stability.

Sources: [`backend/app/main.py`](../backend/app/main.py), [`research_api.py`](../backend/app/research_api.py), [`tools.py`](../backend/app/tools.py), [`models.py`](../backend/app/models.py).

## Access boundary and errors

All `/api/` routes require `X-API-Key: <shared local token>` **only when `API_TOKEN` is nonempty**. There are no per-user accounts, roles or document ACLs. An empty token is intended for a trusted loopback-only demonstration. `/health`, `/ready`, `/metrics` and generated API documentation are not protected by this API-token check. Never put the token in a URL, tracked file or client bundle.

POST requests are limited to 60 requests per client IP per 60 seconds per API process; a rejection is `429` with `Retry-After: 60`. Nonmultipart POST bodies are capped at 32,000 bytes; multipart requests at 8 MiB plus 65,536 bytes framing allowance. Route-specific file limits are stricter where stated. Body excess gives `413`. Missing/incorrect configured token gives `401`. Invalid fields usually give `422`; unknown document/dataset identifiers give `404`. SQLAlchemy connection/schema failures are translated to `503` without database credentials in the response. Inference/model failures give `503`; they never trigger an external AI fallback.

Most handled application responses have `X-Request-ID` and `X-Content-Type-Options: nosniff`. Early token/rate/body rejections return before common response instrumentation. CORS defaults permit local frontend origins only, GET/POST/OPTIONS, Content-Type and X-API-Key; credentials are disabled. CORS is not authorization.

## Operational endpoints

| Method/path | Behavior |
|---|---|
| `GET /health` | Liveness. Its original `storage` string refers to legacy synthetic fixtures; it is not evidence that the research database or Ollama is ready. |
| `GET /ready` | Checks access to the migrated `documents` table. `200` ready or `503` not ready. Does not prove model availability, pgvector extension health or backup readiness. |
| `GET /metrics` | Prometheus-compatible process-local request count and cumulative handler-duration counters. Early rejections are not counted. No durable or multiprocess aggregation. Compose NGINX blocks public forwarding of this route. |
| `GET /api/infrastructure` | Ollama reachability and `/api/tags` model metadata, configured generation/embedding identifiers, database dialect, host architecture/memory/CPU and explicit synthesis-generation/HPC status. Availability is not an inference benchmark. |

## Environmental and synthetic data

### `GET /api/environment`

Optional `start` and `end` ISO dates are inclusive. Reversed intervals give `422`. Without `dataset_id`, the endpoint reads the bundled NASA POWER response and validates its SHA-256 against its provenance JSON. With `dataset_id`, it loads a previously imported climate dataset; an unknown identifier gives `404`.

Response:

```json
{
  "records": [{"date":"2025-01-01","temperature_c":8.77,"precipitation_mm":0.76}],
  "provenance": {"data_kind":"estimated","crs":"EPSG:4326","latitude":31.63,"longitude":-7.98}
}
```

The example shows one actual source row and only selected provenance fields; the full response includes source URL, title, units, time standard, hash and limitations. Missing source values remain `null`. A selected climate grid point is not a groundwater station. Details: [DATA_SOURCES.md](DATA_SOURCES.md).

### `POST /api/environment/import`

Multipart fields: `file` (UTF-8 CSV, at most 1 MiB), `data_kind` (`observed`, `estimated`, `modeled` or `synthetic`, default synthetic), `title` (at most 200 characters), `latitude` (−90…90, default 31.63), `longitude` (−180…180, default −7.98). Coordinates identify a dataset query point, not an official well.

CSV header must contain exactly `date,precipitation_mm,temperature_c` in any order. Dates must be unique valid ISO dates; precipitation finite and nonnegative; temperature finite and between −100 and 70 °C. At most 10,000 rows. Returns `201` with normalized records/provenance and a persisted `dataset_id`, which can be used in `GET /api/environment`. User declarations and measurement claims remain unverified. This endpoint does not fetch a remote source or import station geometries.

### `GET /api/environment/geojson`

Returns a WGS84 GeoJSON FeatureCollection containing the bundled NASA query point in **longitude, latitude** order. Properties include `role=gridded_query_point` and `not_a_monitoring_station=true`. It is not an aquifer boundary or official station catalog. Arbitrary GeoJSON upload and PostGIS station queries are not implemented.

### `GET /api/observations`

Legacy water-quality demonstration endpoint. Optional `basin` (at most 100 characters), `start`, `end` filter the original eight synthetic records. Response is `{observations, summary}`. Summary contains count and arithmetic means for pH, nitrate mg/L and temperature °C; empty selections have null means. Every record includes synthetic kind/provenance. These fixtures are unrelated to NASA meteorology and must not be labeled Al-Haouz field observations. See [`service.py`](../backend/app/service.py).

## Document library

### `POST /api/documents`

Multipart fields:

- `file`: PDF or UTF-8 TXT, nonempty, at most **8 MiB**.
- `title`: optional, at most 300 characters; otherwise use available embedded PDF title or sanitized basename.
- `doi`: optional DOI-shaped string, at most 200 characters.
- `source_url`: optional HTTP(S)-shaped URL, at most 1,000 characters; stored as attribution, not fetched by ingestion.
- `license`: at most 300 characters; default states user-provided rights are not independently verified.

PDF signature must match, encrypted files are rejected, and the parser permits at most 80 physical pages and 250,000 extracted characters. TXT must be UTF-8 without null bytes. No OCR. Page-normalized text is split into overlapping 1,000-character chunks with 850-character starts, up to 200 chunks. PDF pages are 1-based; TXT is page 1. A 20-second extraction timeout is applied; see residual risks in [SECURITY.md](SECURITY.md).

Embeddings run through configured local Ollama; vectors must have 768 finite components. Only after extraction/embedding success is the document committed. SHA-256 deduplication returns the existing record; this route currently retains `201` even for a duplicate. Concurrent duplicate commits may return `409`.

Response fields: `id`, `title`, `filename`, `status=indexed`, `pages`, `chunk_count`, `doi`, `source_url`, `license`, `embedding_model`, `source_metadata`. PDF `source_metadata` includes embedded `title`, `author`, `page_count` and an explicit unverified-metadata label. TXT metadata is empty. The server persists text/chunks and metadata, **not a downloadable original upload**. The bundled licensed paper remains a separate repository artifact.

### Read endpoints

- `GET /api/documents`: newest 100 document records.
- `GET /api/documents/{document_id}/chunks`: stored chunk IDs, document IDs, physical pages and text, in source position order. This powers the supporting-passage viewer; missing document gives `404`.
- No document delete, metadata-edit, original-PDF download or background-ingestion status queue is implemented. Upload/indexing is synchronous; success is returned only when indexed.

## Research copilot

`POST /api/chat` and `POST /api/chat/stream` accept the same JSON body:

```json
{"question":"How many real boreholes trained the models?","document_id":null,"top_k":4}
```

`question`: 3–2,000 characters. `document_id`: optional UUID-shaped string selecting one document. `top_k`: 1–8, default 4. Extra fields are rejected.

Retrieval combines local embeddings and PostgreSQL pgvector/full-text reciprocal-rank fusion (bounded SQLite fallback), followed by task/section reranking and duplicate filtering. API and browser default top-k is 8, candidate budget 100 per retrieval channel, cosine floor 0.35; the floor is applied before final selection. Explicit physical-page filters apply before retrieval cutoffs. These are development-corpus settings, not universal relevance guarantees.

The answer pipeline generates new scientific prose using local Ollama. Compound ML methods/results questions use separate, exact source windows for model families, phase-specific performance, multivariate neural-network comparison and bivariate results when available; source attribution is deterministic per window. Simple factual questions select a question-focused sentence window. Publication metadata is omitted unless requested. Generated numerical values must occur in the supporting source, cited IDs/pages/excerpts must resolve, repeated statements are removed and malformed/truncated output abstains. These integrity checks are not a semantic entailment proof. Arithmetic requests direct users to deterministic tools, not document-based LLM calculations.

Response includes `answer`, `abstained`, `citations`, `model`, `latency_ms`, `reason`, `generation_performed`, `conversation_id`, and `answer_mode` (`generated`, `abstained`; `fallback_excerpt` is reserved for explicitly identified excerpt responses). There is no silent raw-chunk fallback. Old browser history without the new field is labeled as a legacy source excerpt. `retrieval` exposes configured limits and actual hit IDs/pages/cosine/rerank scores/sections. Citation `excerpt` is an exact contiguous substring of its stored source chunk; text is never model-authored.

`metrics` includes actual aggregate local token counts, prompt counts, generation-call count and tokens/second where available. First-token timing is internal to the first generation stage, not browser-visible time-to-first-answer: SSE is buffered until the final validation. Reasons include `empty_library`, `insufficient_evidence`, `unsafe_instruction_request`, `requires_deterministic_tool`, `model_abstained_or_invalid_support`, and `grounded_synthesis`. Inference errors produce HTTP 503 without a cloud or excerpt fallback.

`GET /api/conversations` returns the newest 50 persisted question/response records with `id` and `created_at`. There is no per-user conversation ownership or multi-turn model context: prior records are history for inspection, not automatically sent back to the model.

### SSE behavior

`/api/chat/stream` completes retrieval, model selection, citation validation and persistence **before** starting the response. It then emits:

```text
event: metadata
data: {"abstained":false,"citations":[],"model":"..."}

event: text
data: {"text":"[1] verified source passage"}

event: done
data: {}
```

This schematic event example omits actual citation contents. It is buffered validated SSE, **not token-by-token model streaming**. A generation failure can return ordinary HTTP `503` before events begin. The caller cannot infer time-to-first-model-token from the first SSE event.

## Deterministic scientific tools

`POST /api/tools` accepts an allowlisted `name`, optional `start`/`end`, `station_id`, `question`, `document_id`, `top_k`, and `scenario`. Pydantic rejects unknown tool names/extra fields. The API caller chooses the tool; `/api/chat` does **not** automatically invoke tools or grant tool authority to the LLM.

| Name | Inputs/result |
|---|---|
| `get_precipitation_history` | Optional dates; NASA date/precipitation records plus provenance. |
| `get_temperature_history` | Optional dates; NASA date/temperature records plus provenance. |
| `compare_annual_precipitation` | Groups available dates by year; returns available-day count, period sum and `complete_year`. January-only coverage is explicitly incomplete, not an annual total. |
| `get_monitoring_station` | Returns an empty result and `unavailable` source reason: no verified station catalog installed. |
| `get_groundwater_measurements` | Returns an empty result and `unavailable` reason: no verified groundwater-depth observations installed. |
| `calculate_water_balance` | Requires `scenario`; deterministic conceptual simulation with modeled-kind/source metadata. |
| `search_scientific_documents` | Requires `question`; optional document filter/top-k; returns actual chunk/page excerpts and similarity. |

No tool accepts Python, shell commands or unrestricted SQL.

## Conceptual simulation

`POST /api/simulate` accepts the same `scenario` fields used inside `calculate_water_balance`:

```json
{"precipitation_mm":100,"recharge_coefficient":0.2,"area_km2":2,"pumping_m3":30000,"inflow_m3":2000,"other_discharge_m3":1000,"outflow_m3":500,"years":3}
```

Annual fluxes are m³/year; precipitation is mm/year; area km²; coefficient dimensionless. Inputs reject nonfinite values, unknown fields, negative fluxes, coefficients outside 0–1 and years outside 1–100. Output for this deterministic example: `recharge_m3=40000`, `annual_balance_m3=10500`, final cumulative storage change `31500` m³. Response also contains sensitivity results, `data_kind=modeled`, units and assumptions. This is an educational constant-forcing water balance, not groundwater depth, a calibrated forecast or MODFLOW integration. Source: [`simulation/__init__.py`](../backend/app/simulation/__init__.py).
