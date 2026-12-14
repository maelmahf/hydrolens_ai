# Lab 02 — Inspect and exercise every implemented API

The inventory below was generated from `backend.app.main.app.openapi()` and checked against the route functions on December14,2026. The retained schema is [openapi-inspection.json](../fixtures/openapi-inspection.json). Middleware/runtime errors are broader than the auto-generated200/422 declarations; source inspection is necessary.

Use the **isolated** lab base URL:

```bash
export LAB_API=http://127.0.0.1:8011
```

`LAB_API` is an educational shell convenience, not a server setting. These examples send `X-API-Key` using an optional shell variable; do not echo/export a real key into a shared Postman collection or a screenshot. When the isolated API's `API_TOKEN` is blank, an empty header does not enable authentication. When configured, every `/api/` request requires the shared key. `/health`, `/ready`, `/metrics` and framework docs are outside that gate. All callers admitted by this prototype share one data namespace.

## Request trace: frontend is not required

```mermaid
sequenceDiagram
    title API-TRACE — one independent curl request
    participant C as 1 curl / httpx
    participant B as 2 FastAPI boundary
    participant R as 3 route + Pydantic
    participant D as 4 async SQLAlchemy / PostgreSQL
    C->>B: HTTP JSON or multipart + optional X-API-Key
    B->>R: admitted bounded request
    R->>D: parameterized SELECT/INSERT when needed
    D-->>R: typed rows or transaction failure
    R-->>C: status + JSON/SSE + request ID
```

**Beginner explanation:** curl can reproduce the same network boundary as the browser, so a broken page is not automatically a broken API. **Technical explanation:** POST admission, host/origin/token/body/rate checks run before a route. `Depends(get_session)` scopes asynchronous sessions; Pydantic validates bodies/queries; the route chooses data/files/models or pure calculations. Source: [main.py](../../../backend/app/main.py), [research_api.py](../../../backend/app/research_api.py), [db.py](../../../backend/app/db.py).

## Swagger and Postman

Open `http://127.0.0.1:8011/docs` for the lab Swagger UI and `/openapi.json` for its schema. The shared-key middleware is not a declared OpenAPI security scheme; Swagger's presence is not proof that requests automatically contain a key. Use a blank-token isolated lab or a client that explicitly sends `X-API-Key`. Import [the collection](../fixtures/hydrolens.postman_collection.json), set `baseUrl` to the lab URL and `documentId` after a successful lab upload. No DELETE route exists. Collection requests are examples, not evidence of execution.

## Shared validation/error vocabulary

-401: configured API key missing/wrong;403: browser Origin not allowed;400: disallowed Host;413: body/file bound;422: Pydantic or extraction validation;429: local rolling rate limit;503: unavailable dependency, admission timeout or missing migrations. A404 can be a missing route **or** a missing scoped document/dataset.
- Inspect status, `detail`, response Content-Type and `X-Request-ID` before interpreting a payload. Do not expose private headers or bodies in logs.
- A503 from `/ready` and a200 from `/health` can both be correct: the process runs while the schema is unavailable.

## Full application endpoint inventory

### API-01 — `GET /health`

**Full local URL:** `http://127.0.0.1:8011/health`.

**Objective / prerequisites:** exercise this route independently; the isolated API must be ready. Mutation cases use only academy fixtures. For `{document_id}`, set `DOC_ID` to the actual isolated upload result. **Authentication:** outside API token gate; local access only.

**Input / headers:** No body/query. `Content-Type: application/json` for JSON POSTs; curl sets multipart boundaries itself for `-F`.

```bash
curl --silent --show-error -i "$LAB_API/health"
```

**Expected response/status:** HTTP 200; {"status":"ok","storage":"…"}. IDs and timings vary. **Actual:** not asserted here; record the current response in the academy report.

**Validation / failure behavior:** Process liveness does not prove DB/models. Global middleware errors above may apply.

**Source / database:** [`main.health`](../../../backend/app/main.py); No application table query.

**Debugging:** compare the lab OpenAPI parameters with the request; inspect API structured status/duration/request-ID log. For DB routes, use the lab-only filtered queries in Lab03. For model routes, inspect Ollama availability separately.

### API-02 — `GET /ready`

**Full local URL:** `http://127.0.0.1:8011/ready`.

**Objective / prerequisites:** exercise this route independently; the isolated API must be ready. Mutation cases use only academy fixtures. For `{document_id}`, set `DOC_ID` to the actual isolated upload result. **Authentication:** outside API token gate; local access only.

**Input / headers:** No body/query. `Content-Type: application/json` for JSON POSTs; curl sets multipart boundaries itself for `-F`.

```bash
curl --silent --show-error -i "$LAB_API/ready"
```

**Expected response/status:** HTTP 200; {"status":"ready","database":"postgresql+asyncpg"}. IDs and timings vary. **Actual:** not asserted here; record the current response in the academy report.

**Validation / failure behavior:** 503 means DB/schema unavailable; inspect migration selection. Global middleware errors above may apply.

**Source / database:** [`main.ready`](../../../backend/app/main.py); SELECT id FROM documents LIMIT 1.

**Debugging:** compare the lab OpenAPI parameters with the request; inspect API structured status/duration/request-ID log. For DB routes, use the lab-only filtered queries in Lab03. For model routes, inspect Ollama availability separately.

### API-03 — `GET /metrics`

**Full local URL:** `http://127.0.0.1:8011/metrics`.

**Objective / prerequisites:** exercise this route independently; the isolated API must be ready. Mutation cases use only academy fixtures. For `{document_id}`, set `DOC_ID` to the actual isolated upload result. **Authentication:** outside API token gate; local access only.

**Input / headers:** No body/query. `Content-Type: application/json` for JSON POSTs; curl sets multipart boundaries itself for `-F`.

```bash
curl --silent --show-error -i "$LAB_API/metrics"
```

**Expected response/status:** HTTP 200; Prometheus text counters. IDs and timings vary. **Actual:** not asserted here; record the current response in the academy report.

**Validation / failure behavior:** Normal requests only; early rejects are not all included. Global middleware errors above may apply.

**Source / database:** [`main.metrics`](../../../backend/app/main.py); None; process-local counters.

**Debugging:** compare the lab OpenAPI parameters with the request; inspect API structured status/duration/request-ID log. For DB routes, use the lab-only filtered queries in Lab03. For model routes, inspect Ollama availability separately.

### API-04 — `GET /api/observations`

**Full local URL:** `http://127.0.0.1:8011/api/observations?basin=Demo%20basin%20North`.

**Objective / prerequisites:** exercise this route independently; the isolated API must be ready. Mutation cases use only academy fixtures. For `{document_id}`, set `DOC_ID` to the actual isolated upload result. **Authentication:** optional configured shared X-API-Key.

**Input / headers:** Optional basin,start,end; basin≤100 chars; dates ISO. `Content-Type: application/json` for JSON POSTs; curl sets multipart boundaries itself for `-F`.

```bash
curl --silent --show-error -i -H "X-API-Key: ${LAB_API_TOKEN:-}" "$LAB_API/api/observations?basin=Demo%20basin%20North"
```

**Expected response/status:** HTTP 200; observations array and filtered summary. IDs and timings vary. **Actual:** not asserted here; record the current response in the academy report.

**Validation / failure behavior:** 422 reversed/malformed date; empty query result is valid. Global middleware errors above may apply.

**Source / database:** [`main.observations`](../../../backend/app/main.py); Immutable synthetic fixture, not SQL.

**Debugging:** compare the lab OpenAPI parameters with the request; inspect API structured status/duration/request-ID log. For DB routes, use the lab-only filtered queries in Lab03. For model routes, inspect Ollama availability separately.

### API-05 — `GET /api/documents`

**Full local URL:** `http://127.0.0.1:8011/api/documents`.

**Objective / prerequisites:** exercise this route independently; the isolated API must be ready. Mutation cases use only academy fixtures. For `{document_id}`, set `DOC_ID` to the actual isolated upload result. **Authentication:** optional configured shared X-API-Key.

**Input / headers:** No body. `Content-Type: application/json` for JSON POSTs; curl sets multipart boundaries itself for `-F`.

```bash
curl --silent --show-error -i -H "X-API-Key: ${LAB_API_TOKEN:-}" "$LAB_API/api/documents"
```

**Expected response/status:** HTTP 200; array of DocumentOut objects. IDs and timings vary. **Actual:** not asserted here; record the current response in the academy report.

**Validation / failure behavior:** 503 DB/schema error; empty list is not an outage. Global middleware errors above may apply.

**Source / database:** [`research_api.documents`](../../../backend/app/research_api.py); SELECT documents ORDER BY created_at DESC LIMIT 100.

**Debugging:** compare the lab OpenAPI parameters with the request; inspect API structured status/duration/request-ID log. For DB routes, use the lab-only filtered queries in Lab03. For model routes, inspect Ollama availability separately.

### API-06 — `POST /api/documents`

**Full local URL:** `http://127.0.0.1:8011/api/documents`.

**Objective / prerequisites:** exercise this route independently; the isolated API must be ready. Mutation cases use only academy fixtures. For `{document_id}`, set `DOC_ID` to the actual isolated upload result. **Authentication:** optional configured shared X-API-Key.

**Input / headers:** Multipart file plus optional title,doi,source_url,license. PDF/TXT≤8MiB. `Content-Type: application/json` for JSON POSTs; curl sets multipart boundaries itself for `-F`.

```bash
curl --silent --show-error -i -H "X-API-Key: ${LAB_API_TOKEN:-}" -F "file=@docs/academy/fixtures/test-aquifer.pdf" -F "title=Academy synthetic Test Aquifer" -F "license=Original synthetic teaching fixture" "$LAB_API/api/documents"
```

**Expected response/status:** HTTP 201; DocumentOut, including id/pages/chunk_count/status=indexed. IDs and timings vary. **Actual:** not asserted here; record the current response in the academy report.

**Validation / failure behavior:** 422 parser/metadata;413 size;503 embeddings;409 concurrent duplicate. Global middleware errors above may apply.

**Source / database:** [`research_api.upload`](../../../backend/app/research_api.py); Hash lookup; INSERT document, flush ID, INSERT chunks, COMMIT; rollback on conflict.

**Debugging:** compare the lab OpenAPI parameters with the request; inspect API structured status/duration/request-ID log. For DB routes, use the lab-only filtered queries in Lab03. For model routes, inspect Ollama availability separately.

### API-07 — `GET /api/documents/{document_id}/chunks`

**Full local URL:** `http://127.0.0.1:8011/api/documents/{document_id}/chunks`.

**Objective / prerequisites:** exercise this route independently; the isolated API must be ready. Mutation cases use only academy fixtures. For `{document_id}`, set `DOC_ID` to the actual isolated upload result. **Authentication:** optional configured shared X-API-Key.

**Input / headers:** Replace document_id with the academy upload result. `Content-Type: application/json` for JSON POSTs; curl sets multipart boundaries itself for `-F`.

```bash
curl --silent --show-error -i -H "X-API-Key: ${LAB_API_TOKEN:-}" "$LAB_API/api/documents/${DOC_ID}/chunks"
```

**Expected response/status:** HTTP 200; array of id/document_id/page/text. IDs and timings vary. **Actual:** not asserted here; record the current response in the academy report.

**Validation / failure behavior:** 404 missing document; never use a guessed production ID. Global middleware errors above may apply.

**Source / database:** [`research_api.chunks`](../../../backend/app/research_api.py); Document lookup then SELECT chunks WHERE document_id=:id ORDER BY position.

**Debugging:** compare the lab OpenAPI parameters with the request; inspect API structured status/duration/request-ID log. For DB routes, use the lab-only filtered queries in Lab03. For model routes, inspect Ollama availability separately.

### API-08 — `POST /api/chat`

**Full local URL:** `http://127.0.0.1:8011/api/chat`.

**Objective / prerequisites:** exercise this route independently; the isolated API must be ready. Mutation cases use only academy fixtures. For `{document_id}`, set `DOC_ID` to the actual isolated upload result. **Authentication:** optional configured shared X-API-Key.

**Input / headers:** JSON question3–2000 chars, optional document_id, top_k1–8. `Content-Type: application/json` for JSON POSTs; curl sets multipart boundaries itself for `-F`.

```bash
curl --silent --show-error -i -H "X-API-Key: ${LAB_API_TOKEN:-}" -H "Content-Type: application/json" -d '{"question":"What is the annual recharge of the fictional Test Aquifer?","top_k":4}' "$LAB_API/api/chat"
```

**Expected response/status:** HTTP 200; AnswerOut: answer,abstained,citations,reason,generation_performed,model,latency_ms,conversation_id. IDs and timings vary. **Actual:** not asserted here; record the current response in the academy report.

**Validation / failure behavior:** 422 invalid input;404 scoped document missing;503 local inference/DB unavailable. Global middleware errors above may apply.

**Source / database:** [`research_api.chat / respond`](../../../backend/app/research_api.py); Retrieve chunks; INSERT conversation response and COMMIT.

**Debugging:** compare the lab OpenAPI parameters with the request; inspect API structured status/duration/request-ID log. For DB routes, use the lab-only filtered queries in Lab03. For model routes, inspect Ollama availability separately.

### API-09 — `POST /api/chat/stream`

**Full local URL:** `http://127.0.0.1:8011/api/chat/stream`.

**Objective / prerequisites:** exercise this route independently; the isolated API must be ready. Mutation cases use only academy fixtures. For `{document_id}`, set `DOC_ID` to the actual isolated upload result. **Authentication:** optional configured shared X-API-Key.

**Input / headers:** Same Question schema. `Content-Type: application/json` for JSON POSTs; curl sets multipart boundaries itself for `-F`.

```bash
curl --silent --show-error -i -N -H "X-API-Key: ${LAB_API_TOKEN:-}" -H "Content-Type: application/json" -d '{"question":"What is the annual recharge of the fictional Test Aquifer?","top_k":4}' "$LAB_API/api/chat/stream"
```

**Expected response/status:** HTTP 200; SSE metadata,text,done after verified answer. IDs and timings vary. **Actual:** not asserted here; record the current response in the academy report.

**Validation / failure behavior:** 503 can occur before SSE; first event is not model TTFT. Global middleware errors above may apply.

**Source / database:** [`research_api.chat_stream / respond`](../../../backend/app/research_api.py); Same retrieval/conversation write as /chat.

**Debugging:** compare the lab OpenAPI parameters with the request; inspect API structured status/duration/request-ID log. For DB routes, use the lab-only filtered queries in Lab03. For model routes, inspect Ollama availability separately.

### API-10 — `GET /api/conversations`

**Full local URL:** `http://127.0.0.1:8011/api/conversations`.

**Objective / prerequisites:** exercise this route independently; the isolated API must be ready. Mutation cases use only academy fixtures. For `{document_id}`, set `DOC_ID` to the actual isolated upload result. **Authentication:** optional configured shared X-API-Key.

**Input / headers:** No body. `Content-Type: application/json` for JSON POSTs; curl sets multipart boundaries itself for `-F`.

```bash
curl --silent --show-error -i -H "X-API-Key: ${LAB_API_TOKEN:-}" "$LAB_API/api/conversations"
```

**Expected response/status:** HTTP 200; latest50 id/question/response/created_at objects. IDs and timings vary. **Actual:** not asserted here; record the current response in the academy report.

**Validation / failure behavior:** Shared library/history; read only the isolated lab. Global middleware errors above may apply.

**Source / database:** [`research_api.conversations`](../../../backend/app/research_api.py); SELECT conversations ORDER BY created_at DESC LIMIT 50.

**Debugging:** compare the lab OpenAPI parameters with the request; inspect API structured status/duration/request-ID log. For DB routes, use the lab-only filtered queries in Lab03. For model routes, inspect Ollama availability separately.

### API-11 — `GET /api/environment`

**Full local URL:** `http://127.0.0.1:8011/api/environment?start=2025-01-01&end=2025-01-07`.

**Objective / prerequisites:** exercise this route independently; the isolated API must be ready. Mutation cases use only academy fixtures. For `{document_id}`, set `DOC_ID` to the actual isolated upload result. **Authentication:** optional configured shared X-API-Key.

**Input / headers:** Optional start,end,dataset_id; inclusive ISO dates. `Content-Type: application/json` for JSON POSTs; curl sets multipart boundaries itself for `-F`.

```bash
curl --silent --show-error -i -H "X-API-Key: ${LAB_API_TOKEN:-}" "$LAB_API/api/environment?start=2025-01-01&end=2025-01-07"
```

**Expected response/status:** HTTP 200; records plus provenance, optional dataset_id. IDs and timings vary. **Actual:** not asserted here; record the current response in the academy report.

**Validation / failure behavior:** 422 reversed dates;404 dataset missing;503 cached source integrity/unavailable. Global middleware errors above may apply.

**Source / database:** [`research_api.environmental_data`](../../../backend/app/research_api.py); Bundled NASA reads files/hash; imported dataset uses primary-key lookup.

**Debugging:** compare the lab OpenAPI parameters with the request; inspect API structured status/duration/request-ID log. For DB routes, use the lab-only filtered queries in Lab03. For model routes, inspect Ollama availability separately.

### API-12 — `POST /api/environment/import`

**Full local URL:** `http://127.0.0.1:8011/api/environment/import`.

**Objective / prerequisites:** exercise this route independently; the isolated API must be ready. Mutation cases use only academy fixtures. For `{document_id}`, set `DOC_ID` to the actual isolated upload result. **Authentication:** optional configured shared X-API-Key.

**Input / headers:** Multipart CSV≤1MiB, title, data_kind,latitude,longitude. `Content-Type: application/json` for JSON POSTs; curl sets multipart boundaries itself for `-F`.

```bash
curl --silent --show-error -i -H "X-API-Key: ${LAB_API_TOKEN:-}" -F "file=@docs/academy/fixtures/synthetic-climate.csv" -F "title=Academy synthetic climate" -F "data_kind=synthetic" -F "latitude=31.63" -F "longitude=-7.98" "$LAB_API/api/environment/import"
```

**Expected response/status:** HTTP 201; records/provenance/dataset_id. IDs and timings vary. **Actual:** not asserted here; record the current response in the academy report.

**Validation / failure behavior:** 422 columns,duplicates,NaN,coordinates; oversized request can413. Global middleware errors above may apply.

**Source / database:** [`research_api.import_environment`](../../../backend/app/research_api.py); INSERT climate_datasets payload and COMMIT.

**Debugging:** compare the lab OpenAPI parameters with the request; inspect API structured status/duration/request-ID log. For DB routes, use the lab-only filtered queries in Lab03. For model routes, inspect Ollama availability separately.

### API-13 — `GET /api/environment/geojson`

**Full local URL:** `http://127.0.0.1:8011/api/environment/geojson`.

**Objective / prerequisites:** exercise this route independently; the isolated API must be ready. Mutation cases use only academy fixtures. For `{document_id}`, set `DOC_ID` to the actual isolated upload result. **Authentication:** optional configured shared X-API-Key.

**Input / headers:** No body/query. `Content-Type: application/json` for JSON POSTs; curl sets multipart boundaries itself for `-F`.

```bash
curl --silent --show-error -i -H "X-API-Key: ${LAB_API_TOKEN:-}" "$LAB_API/api/environment/geojson"
```

**Expected response/status:** HTTP 200; FeatureCollection with bundled NASA query point. IDs and timings vary. **Actual:** not asserted here; record the current response in the academy report.

**Validation / failure behavior:** 503 source integrity failure. This endpoint does not dynamically export an imported dataset. Global middleware errors above may apply.

**Source / database:** [`research_api.geojson`](../../../backend/app/research_api.py); No geometry table; source is verified cached JSON.

**Debugging:** compare the lab OpenAPI parameters with the request; inspect API structured status/duration/request-ID log. For DB routes, use the lab-only filtered queries in Lab03. For model routes, inspect Ollama availability separately.

### API-14 — `POST /api/simulate`

**Full local URL:** `http://127.0.0.1:8011/api/simulate`.

**Objective / prerequisites:** exercise this route independently; the isolated API must be ready. Mutation cases use only academy fixtures. For `{document_id}`, set `DOC_ID` to the actual isolated upload result. **Authentication:** optional configured shared X-API-Key.

**Input / headers:** Scenario JSON; bounded finite inputs. `Content-Type: application/json` for JSON POSTs; curl sets multipart boundaries itself for `-F`.

```bash
curl --silent --show-error -i -H "X-API-Key: ${LAB_API_TOKEN:-}" -H "Content-Type: application/json" -d '{"precipitation_mm":300,"recharge_coefficient":0.2,"area_km2":1,"pumping_m3":75000,"inflow_m3":10000,"other_discharge_m3":15000,"outflow_m3":0,"years":1}' "$LAB_API/api/simulate"
```

**Expected response/status:** HTTP 200; recharge_m3,annual_balance_m3,cumulative,sensitivity,assumptions. IDs and timings vary. **Actual:** not asserted here; record the current response in the academy report.

**Validation / failure behavior:** 422 negatives,area0,coefficient>1,years outside1–100,extra fields. Global middleware errors above may apply.

**Source / database:** [`research_api.scenario`](../../../backend/app/research_api.py); None: pure deterministic calculation.

**Debugging:** compare the lab OpenAPI parameters with the request; inspect API structured status/duration/request-ID log. For DB routes, use the lab-only filtered queries in Lab03. For model routes, inspect Ollama availability separately.

### API-15 — `GET /api/infrastructure`

**Full local URL:** `http://127.0.0.1:8011/api/infrastructure`.

**Objective / prerequisites:** exercise this route independently; the isolated API must be ready. Mutation cases use only academy fixtures. For `{document_id}`, set `DOC_ID` to the actual isolated upload result. **Authentication:** optional configured shared X-API-Key.

**Input / headers:** No body. `Content-Type: application/json` for JSON POSTs; curl sets multipart boundaries itself for `-F`.

```bash
curl --silent --show-error -i -H "X-API-Key: ${LAB_API_TOKEN:-}" "$LAB_API/api/infrastructure"
```

**Expected response/status:** HTTP 200; ollama_available,models,model,embedding_model,database,hardware. IDs and timings vary. **Actual:** not asserted here; record the current response in the academy report.

**Validation / failure behavior:** A200 response may correctly contain ollama_available=false. Global middleware errors above may apply.

**Source / database:** [`research_api.infrastructure`](../../../backend/app/research_api.py); Reads dialect metadata; calls Ollama /api/tags.

**Debugging:** compare the lab OpenAPI parameters with the request; inspect API structured status/duration/request-ID log. For DB routes, use the lab-only filtered queries in Lab03. For model routes, inspect Ollama availability separately.

### API-16 — `POST /api/tools`

**Full local URL:** `http://127.0.0.1:8011/api/tools`.

**Objective / prerequisites:** exercise this route independently; the isolated API must be ready. Mutation cases use only academy fixtures. For `{document_id}`, set `DOC_ID` to the actual isolated upload result. **Authentication:** optional configured shared X-API-Key.

**Input / headers:** ToolRequest.name is an explicit seven-name enum; validated optional inputs. `Content-Type: application/json` for JSON POSTs; curl sets multipart boundaries itself for `-F`.

```bash
curl --silent --show-error -i -H "X-API-Key: ${LAB_API_TOKEN:-}" -H "Content-Type: application/json" -d '{"name":"get_precipitation_history","start":"2025-01-01","end":"2025-01-07"}' "$LAB_API/api/tools"
```

**Expected response/status:** HTTP 200; tool/result/source or unavailable result. IDs and timings vary. **Actual:** not asserted here; record the current response in the academy report.

**Validation / failure behavior:** 422 unknown tool/missing required input;503 retrieval model unavailable. No arbitrary SQL/shell. Global middleware errors above may apply.

**Source / database:** [`tools.tool`](../../../backend/app/tools.py); Only search tool retrieves chunks; climate history uses cache; simulator uses Python.

**Debugging:** compare the lab OpenAPI parameters with the request; inspect API structured status/duration/request-ID log. For DB routes, use the lab-only filtered queries in Lab03. For model routes, inspect Ollama availability separately.

## Python client: validate before interpreting

```python
import os
import httpx

base = "http://127.0.0.1:8011"
headers = {"X-API-Key": os.getenv("LAB_API_TOKEN", "")}
with httpx.Client(base_url=base, headers=headers, timeout=240) as client:
    response = client.get("/api/environment", params={"start":"2025-01-01", "end":"2025-01-07"})
    response.raise_for_status()
    result = response.json()
    assert len(result["records"]) == 7
    assert result["provenance"]["data_kind"] == "estimated"
    print({"count":len(result["records"]), "kind":result["provenance"]["data_kind"]})
```

This sends a real HTTP request, not an ASGI test transport. It prints only public data summary. A timeout is a boundary observation, not proof of why the server was slow. Use the `response.extensions`, headers, request ID and server logs rather than increasing timeouts without investigation.

## Tool names are not arbitrary functions

`/api/tools` admits exactly: `get_precipitation_history`, `get_temperature_history`, `compare_annual_precipitation`, `get_monitoring_station`, `get_groundwater_measurements`, `calculate_water_balance`, `search_scientific_documents`. The first climate operations return source metadata; annual comparison flags incomplete years. Station/depth tools honestly return unavailable because no verified well series is installed. `calculate_water_balance` requires `scenario`; search requires `question`. There is no public shell/SQL dispatcher, and the chat model does not automatically invoke this endpoint.

**Prediction exercise:** send a valid JSON request with an unknown extra field only in the isolated lab. Predict whether the boundary, Pydantic schema or route logic rejects it. Compare this with a syntactically broken JSON body, and explain why the two errors differ.
