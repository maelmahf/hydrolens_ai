# Database architecture: identity, evidence and indexes

Implemented PostgreSQL/pgvector target and explicitly different SQLite fallback. PostGIS station tables are not present.

The atlas teaches execution and boundaries; it does not replace current run evidence in [TEST_REPORT.md](../TEST_REPORT.md). Colors follow the [atlas legend](README.md#visual-language).

## Evidence ownership is a foreign-key relationship

**Status:** Implemented schema.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#ffedd5","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
erDiagram
 DOCUMENTS ||--o{ CHUNKS : "1 owns stored page passages"
 DOCUMENTS {
 string id PK
 string sha256 UK
 string title
 int pages
 string embedding_model
 json source_metadata
 }
 CHUNKS {
 string id PK
 string document_id FK
 int position
 int page
 text text
 vector768 embedding
 }
 CONVERSATIONS {
 string id PK
 text question
 json response
 }
 CLIMATE_DATASETS {
 string id PK
 string name
 json payload
 }
```

**Beginner view.** A citation points to a chunk, and a chunk points to its document. Conversation and climate rows are separate; there is no invented relationship between them.

**Technical view.** Documents use a unique content SHA-256. Chunks have a unique document_id/position pair, an indexed foreign key and PostgreSQL vector(768). Conversations store response JSON, including citations, rather than a relational citation table. Climate records and provenance live inside a JSON payload; there is no native geometry column in this application schema.

**Trace the numbered steps:**

1. Find a disposable document ID.
2. Follow chunks.document_id.
3. Match citation page/text to a stored chunk.
4. Inspect independent conversation/climate rows without assuming foreign keys that do not exist.

**Actual source boundary:** [backend/app/db.py](../../../backend/app/db.py); [backend/migrations/versions/0001_research.py](../../../backend/migrations/versions/0001_research.py); [backend/migrations/versions/0002_metadata.py](../../../backend/migrations/versions/0002_metadata.py).

## Three indexes answer different questions

**Status:** Implemented indexes; actual use depends on the query plan.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 Q["1. SQL query"]:::back --> P["2. PostgreSQL planner"]:::store
 P -->|"id or document_id equality"| B["B-tree identity lookup"]:::store
 P -->|"to_tsvector simple @@ tsquery"| G["GIN keyword postings"]:::store
 P -->|"ORDER BY embedding cosine distance LIMIT"| H["HNSW candidate graph"]:::store
 B --> R["3. Candidate rows"]:::store
 G --> R
 H --> R
 R --> F["4. Exact predicates / ranking / result"]:::back

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** An address book, a word index and a semantic neighborhood index solve different lookup problems. Creating an index does not prove the planner used it.

**Technical view.** The migration creates chunks_fts with GIN and chunks_vector with HNSW vector_cosine_ops. pgvector exact search and approximate search can return different neighbors; a small table may still be scanned. EXPLAIN is the way to observe the plan, not a license to force an index or delete one in a live database.

**Trace the numbered steps:**

1. Classify the predicate/operator.
2. Inspect indexes in pg_indexes.
3. Read EXPLAIN without executing writes.
4. Compare returned IDs, not just query latency.

**Actual source boundary:** [backend/migrations/versions/0001_research.py](../../../backend/migrations/versions/0001_research.py); [backend/app/rag/retrieval.py](../../../backend/app/rag/retrieval.py); [backend/tests/test_postgres.py](../../../backend/tests/test_postgres.py).

## Index reference

The [pgvector project](https://github.com/pgvector/pgvector#hnsw) documents the operators, exact/approximate tradeoff and index parameters. PostgreSQL operator choice and SQL shape matter; the diagram is not a measured speedup claim.


## Predict before testing

Draw the smallest failing arrow in this chapter. What observable response, row or log would distinguish that failure from a neighboring component failure? Write your prediction before opening the linked lab.
