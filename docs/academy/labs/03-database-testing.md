# Lab 03 — Read PostgreSQL as an engineer

**Goal:** trace a document from metadata to chunks and explain a query plan. Only inspect the isolated academy database. The development service may hold other private databases; `\l` reveals names, not permission to read their rows.

## Connect without exposing a credential

Read the isolated database name from the academy runtime manifest or launcher output. Set PostgreSQL's existing connection variable locally:

```bash
export PGDATABASE='THE_ISOLATED_ACADEMY_DATABASE_NAME'
psql -X -v ON_ERROR_STOP=1
```

The uppercase value is an instruction to substitute the actual isolated name, not a database created by this guide. `-X` avoids unreviewed `.psqlrc` startup behavior; `ON_ERROR_STOP` makes scripts stop on SQL errors. Use existing local authorized credentials or private libpq configuration; never put a password in the command line or a saved result. On this Mac, matching PostgreSQL15 tools are under `/opt/homebrew/opt/postgresql@15/bin/` when client compatibility matters.

Inside psql:

```sql
SELECT current_database(), current_user;
\l
\dt public.*
\d+ documents
\d+ chunks
SELECT extname, extversion FROM pg_extension ORDER BY extname;
SELECT version_num FROM alembic_version;
```

| Input | How PostgreSQL processes it | Expected output / use |
|---|---|---|
| `current_database()` | Reads current session identity. | Must be the isolated name before any exercise. Do not publish `current_user` output. |
| `\l` | psql queries database catalogs. | Database names/ownership; no document bodies. |
| `\dt`, `\d+` | psql displays relation/column/index metadata. | Four application tables plus Alembic version; `chunks.embedding` is `vector(768)` in PostgreSQL. |
| `pg_extension` | Reads installed extension registrations for this DB. | `vector` expected. Native PostGIS is not assumed. |
| `alembic_version` | Reads migration state. | `0002` for the inspected current schema. A missing table is a startup/migration mismatch. |

These are read-only inspections. Actual current results belong in [the test report](../TEST_REPORT.md), not inferred from this table.

## Relationships and lifecycle

```mermaid
erDiagram
    documents ||--o{ chunks : "1 insert metadata; 2 insert page chunks via document_id"
    documents {
        string id PK
        string sha256 UK
        string title
        int pages
        int chunk_count
        string embedding_model
        json source_metadata
    }
    chunks {
        string id PK
        string document_id FK
        int position
        int page
        text text
        vector embedding
    }
    conversations {
        string id PK
        text question
        json response
    }
    climate_datasets {
        string id PK
        string name
        json payload
    }
```

**Beginner explanation:** a document is one book-like identity; its chunks are numbered excerpts carrying their physical page. A citation can therefore point back through a foreign key instead of relying on a model-written title. **Technical explanation:** `documents.sha256` is unique; `(document_id,position)` is unique in chunks; `chunks.document_id` references documents with database cascade semantics. Conversation JSON contains response metadata but has no relational foreign key to every cited chunk. Climate provenance/records are JSON, not PostGIS columns. Sources: [db.py](../../../backend/app/db.py), [revision0001](../../../backend/migrations/versions/0001_research.py), [revision0002](../../../backend/migrations/versions/0002_metadata.py).

## Inspect only your synthetic document

Set the ID copied from the isolated upload result:

```sql
\set doc_id 'REPLACE_WITH_ISOLATED_UPLOAD_ID'
SELECT id, title, pages, chunk_count, status, embedding_model
FROM documents WHERE id = :'doc_id';
SELECT position, page, left(text, 120) AS preview, vector_dims(embedding) AS dimensions
FROM chunks WHERE document_id = :'doc_id' ORDER BY position;
SELECT count(*) AS chunks, min(page) AS first_page, max(page) AS last_page
FROM chunks WHERE document_id = :'doc_id';
```

The input is one original synthetic fixture, not a real aquifer measurement. The first query should return one document. The second should return page-preserving chunks with768 dimensions; the count should match `documents.chunk_count`. This is a parameter-substitution example: psql's `:'doc_id'` quotes a value; do not interpolate untrusted strings into SQL identifiers. The application uses SQLAlchemy bound values instead.

A citation inspection joins the actual IDs:

```sql
SELECT c.id, d.title, c.page, c.text
FROM chunks AS c JOIN documents AS d ON d.id = c.document_id
WHERE c.document_id = :'doc_id'
ORDER BY c.position;
```

This reads text, so run it only in the synthetic lab and do not replace the filter with an unrestricted production dump. Compare the source page and exact excerpt, not merely a matching title.

## Inspect indexes and constraints before guessing performance

```sql
SELECT indexname, indexdef FROM pg_indexes
WHERE schemaname='public' AND tablename IN ('documents','chunks')
ORDER BY tablename,indexname;
SELECT conname, pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conrelid IN ('documents'::regclass,'chunks'::regclass)
ORDER BY conrelid,conname;
```

Expected types include B-tree primary/unique indexes, the document-ID index, a GIN full-text index and HNSW cosine index. `CREATE INDEX` existing in a migration does not prove the planner used it. Tiny lab tables commonly use sequential scans because that is cheaper; that is not automatically a defect.

```mermaid
flowchart LR
    Q["1 SQL predicate / ORDER BY"] --> P["2 planner: cost alternatives"]
    P --> B["3a B-tree: exact ID / equality"]
    P --> G["3b GIN: lexemes from text"]
    P --> H["3c HNSW: nearby vector candidates"]
    B --> R["4 rows / checked distance / projection"]
    G --> R
    H --> R
    classDef store fill:#fff2d5,stroke:#ba6a00,color:#452900;
    class Q,P,B,G,H,R store;
```

**Beginner explanation:** indexes are different lookup aids; a dictionary index, a keyword index and a semantic-neighbor graph answer different questions. **Technical explanation:** planner eligibility depends on operator, expression, ordering/limit, statistics and table size. HNSW approximate search is not the same as exact exhaustive distance sorting; inspect [Lab06](06-pgvector.md). The actual app's lexical query is `to_tsvector('simple', text)` with OR-connected query terms; its semantic ranking is cosine distance. Fusion happens in Python.

## Read an execution plan safely

```sql
EXPLAIN (COSTS, VERBOSE)
SELECT id, page FROM chunks WHERE document_id=:'doc_id' ORDER BY position;
BEGIN READ ONLY;
EXPLAIN (ANALYZE, BUFFERS, TIMING OFF)
SELECT id, page FROM chunks WHERE document_id=:'doc_id' ORDER BY position;
ROLLBACK;
```

`EXPLAIN` describes the planned tree without executing the SELECT. `EXPLAIN ANALYZE` actually executes it; use bounded read-only SELECTs, never an UPDATE/DELETE stress experiment. Read from leaf scan nodes upward: estimated versus actual rows, scan type, sort, loops, buffers and execution time. Costs are planner units, not milliseconds. Read-only mode does not make an expensive SELECT cheap, so keep the ID filter. [Official PostgreSQL EXPLAIN guide](https://www.postgresql.org/docs/15/using-explain.html).

## Transaction and constraint exercise: temporary synthetic records

Predict the result before executing. This uses a temporary table only, not the application's live records:

```sql
BEGIN;
CREATE TEMP TABLE academy_tx (
    id integer PRIMARY KEY,
    document_id text NOT NULL,
    position integer NOT NULL,
    UNIQUE(document_id,position)
) ON COMMIT DROP;
INSERT INTO academy_tx VALUES (1,'SYNTHETIC-DOC',0);
SAVEPOINT before_duplicate;
INSERT INTO academy_tx VALUES (2,'SYNTHETIC-DOC',0);
-- The duplicate statement is expected to fail. In an interactive session:
ROLLBACK TO SAVEPOINT before_duplicate;
SELECT * FROM academy_tx;
ROLLBACK;
```

With `ON_ERROR_STOP`, a batch script intentionally stops at the expected duplicate; use an interactive psql session for this particular exercise. The savepoint restores the usable transaction after the failure. One original synthetic row should be visible before the final rollback; the temporary table disappears afterward. This teaches transaction semantics, not proof that every production constraint was exercised. Actual application constraints were inspected from `pg_constraint`; automated real-PG tests create and drop their own generated schema.

## Coordinates are currently JSON, not a well table

```sql
SELECT id, name,
       payload->'provenance'->>'data_kind' AS kind,
       payload->'provenance'->>'latitude' AS latitude,
       payload->'provenance'->>'longitude' AS longitude
FROM climate_datasets
WHERE name LIKE 'Academy synthetic%';
```

If the synthetic CSV was not imported, zero rows is correct. There is no native groundwater-measurement/geometry table to inspect. Never fabricate one in a diagram or infer real wells from the NASA climate query point. Conditional synthetic PostGIS practice is in [Lab11](11-postgis.md).

**Interpretation prompt:** explain why a foreign-key join and a vector nearest-neighbor query need different indexes. Then predict whether the tiny three-page lab corpus benefits from HNSW before reading its actual plan.
