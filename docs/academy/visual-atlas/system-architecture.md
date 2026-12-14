# System architecture: follow the evidence

Implemented native architecture, with configured and future boundaries identified explicitly. HydroLens is an independent prototype, not an official IWRI or UM6P service.

The atlas teaches execution and boundaries; it does not replace current run evidence in [TEST_REPORT.md](../TEST_REPORT.md). Colors follow the [atlas legend](README.md#visual-language).

## One user question crosses four trust domains

**Status:** Implemented native path.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 U["Researcher"]:::front -->|"1. HTTP page and question"| W["Next.js browser UI"]:::front
 W -->|"2. Same-origin HTTP /api proxy"| A["FastAPI validation and routes"]:::back
 A -->|"3a. SQL through asyncpg"| D[("PostgreSQL: documents and vector chunks")]:::store
 A -->|"3b. Local HTTP /api/embed and /api/chat"| O["Ollama: one model at a time"]:::ai
 A -->|"4. Validated JSON or buffered SSE"| W
 S["Untrusted scientific document"]:::sci -->|"Upload: multipart PDF/TXT"| A
 S -.->|"No instruction or tool authority"| X["Security boundary"]:::danger

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** The browser is a reader and control panel. FastAPI decides what requests mean, PostgreSQL remembers evidence, and Ollama proposes a source selection.

**Technical view.** The API is a modular monolith. SQLAlchemy sessions are async; embeddings have 768 dimensions. The selector supplies request-local passage IDs and the server maps them to persisted text. This is extractive QA, not unrestricted scientific synthesis. The model does not receive a shell or arbitrary SQL tool.

**Trace the numbered steps:**

1. Open /assistant and identify the client request.
2. Trace the /api rewrite to the API.
3. Separate source retrieval from model selection.
4. Verify returned citation ID, document ID, page and excerpt against stored chunks.

**Actual source boundary:** [frontend/next.config.ts](../../../frontend/next.config.ts); [frontend/lib/chat.ts](../../../frontend/lib/chat.ts); [backend/app/research_api.py](../../../backend/app/research_api.py); [backend/app/rag/answer.py](../../../backend/app/rag/answer.py); [backend/app/db.py](../../../backend/app/db.py).

## External information enters through named, limited doors

**Status:** Implemented connections; no cloud-AI fallback.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 N["NASA POWER public API"]:::sci -->|"1. HTTPS daily JSON through operator CLI"| I["Fetch, unit validation, provenance"]:::back
 I -->|"2. Original bytes and SHA-256"| F[("Local source files")]:::store
 I -->|"3. Normalized estimated records"| D[("ClimateDataset payload")]:::store
 P["Verified licensed paper"]:::sci -->|"Operator-owned local PDF"| L["Document library"]:::back
 T["OpenStreetMap tiles"]:::sci -->|"HTTPS raster tiles"| M["MapLibre in browser"]:::front
 O["Native Ollama"]:::ai -->|"Local inference only"| L
 C["External AI API"]:::danger -.->|"Not used by core assistant"| L

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** Weather estimates, map pictures and scientific text have different origins. A map tile is not a measurement, and a paper citation is not a new field observation.

**Technical view.** NASA acquisition is a bounded operator script, whereas normal environmental GETs read the committed cached response with a hash check. The browser optionally fetches OSM tiles. Ollama is local by default; changing OLLAMA_URL changes the trust boundary and must be deliberate.

**Trace the numbered steps:**

1. Identify the exact external URL in source provenance.
2. Check the original response hash before normalization.
3. Preserve estimated/synthetic/modeled/observed labels.
4. Disable basemap tiles when offline; this does not turn estimates into measured groundwater.

**Actual source boundary:** [scripts/ingest_power.py](../../../scripts/ingest_power.py); [backend/app/environment.py](../../../backend/app/environment.py); [frontend/components/study-map.tsx](../../../frontend/components/study-map.tsx); [datasets/nasa_power_sample.provenance.json](../../../datasets/nasa_power_sample.provenance.json).


## Predict before testing

Draw the smallest failing arrow in this chapter. What observable response, row or log would distinguish that failure from a neighboring component failure? Write your prediction before opening the linked lab.
