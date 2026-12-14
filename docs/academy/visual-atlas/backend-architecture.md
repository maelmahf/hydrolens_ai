# Backend architecture: validate, coordinate, release

Implemented FastAPI service boundaries and async session lifecycle.

The atlas teaches execution and boundaries; it does not replace current run evidence in [TEST_REPORT.md](../TEST_REPORT.md). Colors follow the [atlas legend](README.md#visual-language).

## A request encounters controls before domain logic

**Status:** Implemented.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 R["1. HTTP request"]:::front --> S["2. Active POST admission"]:::back
 S --> B["3. Key, origin, body and rate boundary"]:::danger
 B --> H["4. CORS and trusted-host controls"]:::danger
 H --> V["5. Pydantic route validation"]:::back
 V --> F["6. Domain function / repository session"]:::back
 F --> O["7. Typed response and request id"]:::back
 O -->|"HTTP JSON or approved SSE"| R
 S -->|"busy"| E["503"]:::danger
 B -->|"invalid / too large / too frequent"| X["401 / 403 / 413 / 429"]:::danger
 V -->|"invalid fields"| Y["422"]:::danger

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** A request is not automatically trusted because it reached the server. Different gates fail with different status codes, which helps localize a problem.

**Technical view.** The latest registered function middleware wraps earlier middleware: admission bounds active POST work before boundary buffering. Host/CORS controls sit inside those wrappers. Key enforcement is conditional on API_TOKEN; blank means a loopback single-user demo, not authenticated users. Business operations are in research_api, tools, environment and rag modules.

**Trace the numbered steps:**

1. Identify HTTP status before debugging the model.
2. Trace admission and boundary decisions.
3. Inspect Pydantic validation errors.
4. Only then inspect SQL/model dependencies and request-id logs.

**Actual source boundary:** [backend/app/main.py](../../../backend/app/main.py); [backend/app/research_api.py](../../../backend/app/research_api.py); [backend/app/research_schemas.py](../../../backend/app/research_schemas.py); [backend/app/tools.py](../../../backend/app/tools.py).

## Session ownership prevents forgotten connections

**Status:** Implemented.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
sequenceDiagram
 box rgb(220,252,231) Backend
 participant Route as Route handler
 participant Dep as get_session dependency
 participant Pool as Async engine pool
 end
 box rgb(255,237,213) Database
 participant PG as PostgreSQL
 end
 Route->>Dep: 1. Resolve Session dependency
 Dep->>Pool: 2. Open AsyncSession scope
 Route->>PG: 3. Bound SQL SELECT or INSERT via asyncpg
 PG-->>Route: 4. Rows or constraint failure
 Route->>PG: 5. Commit completed ingestion or rollback failure
 Dep->>Pool: 6. Close scope and release connection
```

**Beginner view.** A session is a temporary workspace for a request. Closing it returns resources even when the operation fails.

**Technical view.** SessionLocal uses expire_on_commit=False; get_session yields an async context-managed session. Document ingestion commits only after extraction and embedding. SHA uniqueness and chunk-position uniqueness are database constraints. A failed transaction needs rollback before reuse; connection pool reuse is different from persisting a document.

**Trace the numbered steps:**

1. Resolve the dependency without assuming a connection is already checked out.
2. Observe the first SQL operation.
3. Commit only a complete business change.
4. Close/rollback on failures and return the connection to the pool.

**Actual source boundary:** [backend/app/db.py](../../../backend/app/db.py); [backend/app/research_api.py](../../../backend/app/research_api.py).

## ORM classes and public response contracts are different objects

**Status:** Implemented mappings and explicit response serialization.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
classDiagram
 direction LR
 class Document {
  +str id
  +str sha256
  +str title
  +int pages
  +str embedding_model
 }
 class Chunk {
  +str id
  +str document_id
  +int page
  +list embedding
 }
 class DocumentOut {
  +str id
  +str title
  +int pages
  +int chunk_count
 }
 Document "1" --> "many" Chunk : 1 SQL foreign-key ownership
 Document ..> DocumentOut : 2 explicit fields then response validation
 style Document fill:#ffedd5,stroke:#d97706,color:#7c2d12
 style Chunk fill:#ffedd5,stroke:#d97706,color:#7c2d12
 style DocumentOut fill:#dcfce7,stroke:#15803d,color:#14532d
```

**Beginner view.** A database object can contain fields that a browser response does not need. Explicit response models stop the API from accidentally returning an entire database row.

**Technical view.** Document and Chunk are SQLAlchemy mapped classes; DocumentOut is a Pydantic public contract. The arrow labeled foreign-key ownership denotes the SQL foreign key, not a Python relationship attribute: no relationship() is declared here. document_json selects public fields and FastAPI validates the response. Chunk embeddings are not sent in ordinary document-list responses.

**Trace the numbered steps:**

1. Read the mapped class fields.
2. Read document_json and the response model.
3. Compare actual JSON keys.
4. Identify which fields are deliberately absent from the browser response.

**Actual source boundary:** [backend/app/db.py](../../../backend/app/db.py); [backend/app/research_api.py](../../../backend/app/research_api.py); [backend/app/research_schemas.py](../../../backend/app/research_schemas.py).


## Predict before testing

Draw the smallest failing arrow in this chapter. What observable response, row or log would distinguish that failure from a neighboring component failure? Write your prediction before opening the linked lab.
