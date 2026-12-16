# HydroLens architecture

## Version 0.1 baseline (historical)

```mermaid
flowchart LR
    Browser[Next.js dashboard] -->|same-origin /api proxy| API[FastAPI HTTP boundary]
    API --> Service[Filtering and pure aggregation]
    Service --> Fixtures[Immutable synthetic fixtures]
```

`frontend/app/page.tsx` owns selection and request state. Next.js rewrites `/api/*` to the local backend, avoiding a browser CORS dependency. `backend/app/models.py` defines typed response contracts; `main.py` validates query parameters; `service.py` holds deterministic fixtures and pure numerical aggregation. At version 0.1, no database or write endpoints existed. The current research increment below supersedes that persistence boundary.

## ADR 001: start with a modular local application

Status: accepted for the initial demonstration slice.

Context: the repository had no implementation or product specification. A working UI/API flow with trustworthy data labels is the smallest reviewable foundation.

Decision: keep the API and domain calculations separate, use read-only fixtures, and avoid microservices, queues and database provisioning for this slice. Use real HTTP integration tests and browser journeys.

Alternatives: a frontend-only mock would not exercise an API; a full distributed stack adds operating costs before product behavior is established.

Consequences: data resets on process restart and no user uploads or real station data are supported. Persistence needs async drivers, schema constraints and migrations before durable observations are added.

## Contract and scientific boundaries

`GET /api/observations` accepts optional basin, start and end dates. Dates are inclusive, invalid/reversed ranges yield 422, unknown basins yield an empty list and null means. The response contains observations and a summary of that exact selection. Query basin length is bounded. Generated `/openapi.json` is the backend authority; frontend TypeScript mirrors its used fields.

Every observation has `data_kind=synthetic` and provenance. Nitrate units are fixture mg/L with no chemical-speciation claim. Arithmetic pH means describe fixture numbers only. No spatial or regulatory inference is justified. The SVG line joins individual samples for orientation; it is not a modeled continuous trend.

## Boundaries for the next increment

Add async persistence behind the service boundary before exposing writes. Add source lineage before external dataset ingestion. Keep retrieval documents untrusted and verify citations before introducing AI answers. Measure need before adding a worker or reranker. Operational and scientific constraints remain distinct from software test success.

## ADR 002: research platform increment

Context: the full internship-oriented mission now requires document persistence, local inference, verified environmental data and reproducible deployment.

Decision: retain `frontend/` to preserve the tested baseline rather than move it to `apps/web/` during feature work. Add async SQLAlchemy storage with Alembic; PostgreSQL with PostGIS/pgvector is the target. SQLite is an explicitly identified portable local/testing fallback. Use native Ollama on 8 GB Apple Silicon, with one small quantized generation model and a separately unloaded local embedding model. No cloud AI fallback. Add Redis/workers only after measured need.

```mermaid
flowchart LR
  Web[Next.js research UI] --> API[FastAPI validated routes]
  API --> DB[(SQLAlchemy / PostgreSQL)]
  API --> Ingest[Bounded PDF/TXT ingestion]
  Ingest --> Embed[Local Ollama embeddings]
  Embed --> DB
  API --> Retrieve[Hybrid retrieval]
  Retrieve --> DB
  Retrieve --> LLM[Native Ollama small model]
  API --> Tools[Deterministic scientific tools]
  API --> Env[NASA POWER cached estimates]
```

Security boundary: document text is untrusted evidence. Retrieved chunks never authorize shell, SQL or tool calls. Uploaded files are not served from user-controlled filesystem paths. Sources and supporting pages must come from stored chunks. Data access is local by default; remote deployment requires token configuration and TLS at the reverse proxy.


## Current implementation contracts and resource policy

The research API (`research_api.py`) exposes persisted documents/page chunks, conversation history, environmental CSV datasets, model/hardware status, chat and verified SSE. Typed Pydantic response contracts live in `research_schemas.py`. `tools.py` contains a fixed validated dispatcher; the model cannot invoke it automatically. `simulation/` contains a pure conceptual water-balance implementation suitable for a future calibrated-model adapter.

PostgreSQL is the target, with `vector(768)`, HNSW cosine indexing and GIN full-text indexing. Lexical and semantic results use reciprocal-rank fusion. SQLite is a bounded portable fallback (up to 2000 in-process candidates) and is labeled by the status API. Stored documents are filtered by the configured embedding model tag to prevent mixing incompatible embedding spaces. Source hashes and physical page numbers remain intact across retrieval.

PDF parsing is isolated in a killable subprocess, serialized with a bounded admission wait, and capped by a Linux address-space limit. Four active POST slots bound buffering. Model work has a 15-second admission deadline and a 240-second total deadline, with one model loaded at a time. The generation adapter measures first model text while buffering internally; only validated passages are released as SSE. This intentionally favors verifiability over free-form generation or unchecked token streaming.

Migration revisions 0001 and0002 are explicit and reversible; tables are not created during normal server startup. Compose invokes Alembic before Uvicorn. Native startup is documented separately. Only the new dedicated HydroLens database was modified during native testing; unrelated existing PostgreSQL databases are outside scope.

## ADR003: source-owned passages instead of model-copied quotations

The first real 21-case evaluation retrieved every expected source passage but showed frequent false abstention. Inspection of actual local-model JSON demonstrated that Qwen 1.5B rewrote punctuation/hyphenation, copied unrelated context or truncated long quotations. Those outputs were correctly rejected by the exact-source validator.

The selector now chooses a single identifier from the supplied ranked source passages using a constrained JSON schema. The server, not the model, supplies the corresponding unchanged stored text. IDs are request-local; public citations still use the actual persisted chunk/document IDs and physical pages. Unknown IDs, malformed objects, unsupported questions and instruction-bearing chunks cannot introduce new source text. This keeps exact quotation integrity while simplifying the small model's task.

Tradeoff: answers are contextual excerpts up to one chunk, not polished summaries. Selection relevance remains a model/evaluation question; quotation integrity alone is not a scientific truth check. The same small benchmark guided this refinement and is not an independent held-out evaluation. Baseline and revised measurements are retained separately.


## ADR 005: source-bound scientific synthesis

Status: implemented and measured in the [RAG repair report](evaluation/rag-fix/REPORT.md). The earlier one-passage selector was functioning as designed but could not synthesize multi-part scientific answers. Keep the indexed source chunks, hashes and page IDs unchanged; clean/crop context at query time. Add method/result section reranking and sentence windows. Generate independently from specific source windows and compose the supported summaries, preserving model/phase distinctions rather than asking a small model to merge a long flattened table context.

```mermaid
flowchart LR
  Q[Question] --> R[Local hybrid retrieval and reranking]
  R --> W[Exact source windows]
  W --> M[Sequential local Ollama synthesis]
  M --> V[Structure, numeric and source checks]
  V -->|valid| A[Generated answer and stored page citations]
  V -->|invalid or unsupported| X[Explicit abstention]
  Q -->|arithmetic request| T[Require deterministic scientific tool]
```

There is no silent extractive fallback or cloud generation. `answer_mode` makes the distinction explicit. Bibliographic metadata remains available for metadata questions. A development-corpus rule set supports ML methods/results decomposition; it is not an unrestricted research agent or independent scientific adjudicator.
