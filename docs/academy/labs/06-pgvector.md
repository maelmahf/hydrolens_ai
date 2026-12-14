# Lab 06 — Compare Python and PostgreSQL vector search

**Implemented boundary:** PostgreSQL `chunks.embedding` is `vector(768)` and migration0001 creates `chunks_vector` with HNSW `vector_cosine_ops`. SQLite stores JSON vectors and uses a bounded Python fallback; it does not test pgvector. See [retrieval.py](../../../backend/app/rag/retrieval.py), [db.py](../../../backend/app/db.py) and [embedding lab](05-embeddings.md).

## First calculate a tiny illustrative example

These three-dimensional vectors are **teaching values**, not model output and not suitable for the production768-dimensional column:

```sql
BEGIN;
CREATE TEMP TABLE academy_vectors (label text PRIMARY KEY, embedding vector(3)) ON COMMIT DROP;
INSERT INTO academy_vectors VALUES
 ('same direction','[1,0,0]'),
 ('perpendicular','[0,1,0]'),
 ('opposite direction','[-1,0,0]');
SELECT label,
       -(embedding <#> '[1,0,0]'::vector) AS dot_product,
       embedding <=> '[1,0,0]'::vector AS cosine_distance,
       1-(embedding <=> '[1,0,0]'::vector) AS cosine_similarity,
       embedding <-> '[1,0,0]'::vector AS euclidean_distance
FROM academy_vectors
ORDER BY embedding <=> '[1,0,0]'::vector;
ROLLBACK;
```

Expected mathematical values, before execution:

| Label | Dot | Cosine distance | Cosine similarity | Euclidean distance |
|---|---:|---:|---:|---:|
| same direction |1|0|1|0|
| perpendicular |0|1|0|√2|
| opposite direction |−1|2|−1|2|

`<#>` is **negative inner product**, so its sign is reversed above for a human-readable dot product. Lower `<=>`/`<->` distance ranks closer; higher similarity ranks closer. Float output may have representational noise. [pgvector official operators/index guidance](https://github.com/pgvector/pgvector).

## Query actual model-generated lab vectors without printing768 numbers

After indexing the original synthetic PDF, choose one stored lab chunk as the query. This self-match experiment is not a benchmark of semantic question retrieval:

```sql
\set doc_id 'REPLACE_WITH_ISOLATED_UPLOAD_ID'
WITH q AS (
 SELECT embedding FROM chunks WHERE document_id=:'doc_id' ORDER BY position LIMIT 1
)
SELECT c.id, c.page, vector_dims(c.embedding) AS dimensions,
       1-(c.embedding <=> q.embedding) AS cosine_similarity
FROM chunks c CROSS JOIN q
WHERE c.document_id=:'doc_id'
ORDER BY c.embedding <=> q.embedding
LIMIT 5;
```

Input records are chunks of the original **synthetic** teaching PDF, embedded by the installed real local model. One row should match itself at similarity approximately1 unless its vector has zero norm. Do not call the remaining ranking scientifically correct merely because it is numerically ordered. The [embeddings experiment](05-embeddings.md) compares real question-vector/Python/PostgreSQL values when its saved result is available.

## Observe exact versus approximate planning

```sql
EXPLAIN (COSTS, VERBOSE)
SELECT id FROM chunks
WHERE document_id=:'doc_id'
ORDER BY embedding <=> (
 SELECT embedding FROM chunks WHERE document_id=:'doc_id' ORDER BY position LIMIT 1
) LIMIT 5;
```

The planner may use a sequential scan on a small corpus. HNSW is approximate candidate search: it trades recall, memory and construction/query work; it is not proof of a correct answer. IVFFlat partitions vectors into learned lists and probes clusters; no IVFFlat index is created by the current migration. Never add an index to production merely to make a tutorial plan display a desired node.

For a controlled read-only exact-plan comparison inside the isolated DB:

```sql
BEGIN READ ONLY;
SET LOCAL enable_indexscan=off;
EXPLAIN (ANALYZE, BUFFERS, TIMING OFF)
SELECT id FROM chunks WHERE document_id=:'doc_id'
ORDER BY embedding <=> (SELECT embedding FROM chunks WHERE document_id=:'doc_id' ORDER BY position LIMIT 1)
LIMIT 5;
ROLLBACK;
```

This affects only the transaction's planner choice and reverts on rollback. It is a teaching comparison, not a recommendation to disable indexes generally. Restrict the corpus, save both plans, record actual row counts/times and do not invent an HNSW speedup if the tiny dataset does not demonstrate one.

## Connect to hybrid retrieval

1. The question gets a real768-dimensional embedding.
2. PostgreSQL returns up to30 cosine-ranked chunks.
3. A separate full-text query returns up to30 lexical chunks.
4. Python combines ranks with `1/(60+rank+1)` for each list.
5. The current cosine floor is0.35 and the requested top-k is bounded1–8.
6. The answer path applies additional source/page/injection/availability checks and chooses source-owned text.

The search result is evidence candidates, not the model's final selected citation. A high score is not a probability of truth. Metadata filters and query terms can change recall independently of distance math.

**Exercise:** predict the three illustrative rankings before running SQL. Then compare `<=>` with Python `1-cosine(a,b)`. If they differ beyond a small floating tolerance, inspect dimensions, normalization, operator sign and whether you accidentally compared unrelated vectors.
