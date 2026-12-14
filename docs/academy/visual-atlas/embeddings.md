# Embeddings: geometry is a ranking tool, not a truth detector

Implemented 768-dimensional local document/query embeddings, with explicitly illustrative low-dimensional mathematics.

The atlas teaches execution and boundaries; it does not replace current run evidence in [TEST_REPORT.md](../TEST_REPORT.md). Colors follow the [atlas legend](README.md#visual-language).

## Text and model identity define a vector space

**Status:** Implemented flow; two-dimensional arrows are illustrative.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 S["1. Groundwater sentence"]:::sci --> T["2. Model tokenization and encoder"]:::ai
 T --> V["3. 768-dimensional vector"]:::ai
 V --> N["4. Similarity against stored vectors from same model"]:::store
 N --> R["5. Ranked candidate document chunks"]:::back
 D["Different embedding model/revision"]:::danger -.->|"Reindex; do not assume compatible coordinates"| V

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** An embedding places text at a point in a learned coordinate system. Close meanings may have similar directions, but there is no axis simply labeled groundwater.

**Technical view.** Token embeddings inside a Transformer and the pooled text embedding returned by /api/embed are different objects. A vector dimension is one learned numeric coordinate, not one word or a scientific unit. The schema enforces 768 values and documents record an embedding model tag. Tags alone are mutable: preserve the fingerprint and reindex after a model-space change.

**Trace the numbered steps:**

1. Send a short sentence to the actual installed embedding model.
2. Count the returned dimensions.
3. Keep model identity with stored vectors.
4. Compare related and unrelated sentences without inventing a universal similarity cutoff.

**Actual source boundary:** [backend/app/rag/ollama.py](../../../backend/app/rag/ollama.py); [backend/app/db.py](../../../backend/app/db.py); [backend/app/rag/retrieval.py](../../../backend/app/rag/retrieval.py); [docs/MODEL_FINGERPRINTS.json](../../../docs/MODEL_FINGERPRINTS.json).

## Compare direction, magnitude and distance

**Status:** Illustrative vectors; not model output.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 A["1. a = [3,4], norm5"]:::ai --> D["2. Dot a·b =3×4+4×3=24"]:::back
 B["1. b = [4,3], norm5"]:::ai --> D
 D --> C["3. Cosine =24/25=0.96"]:::back
 A --> E["4. Euclidean distance =sqrt(2)"]:::back
 B --> E
 C --> U["5. Normalized vectors: a/5 and b/5"]:::ai

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** Cosine asks whether vectors point in a similar direction. Euclidean distance asks how far apart their endpoints are. Scaling a vector affects distance but not its nonzero direction.

**Technical view.** For nonzero vectors, cosine(a,b)=(a·b)/(||a||||b||). L2 normalization divides by the Euclidean norm. The current Python helper returns 0 for a zero denominator; a zero vector is not a meaningful angular measurement. Dot-product similarity and cosine coincide only after normalization. An illustrative 2D example cannot establish model quality or the physical distance between wells.

**Trace the numbered steps:**

1. Calculate 3×4+4×3 by hand.
2. Calculate each norm.
3. Divide dot product by the product of norms.
4. Compare Python cosine with 1 minus pgvector cosine distance on the same actual vectors.

**Actual source boundary:** [backend/app/rag/retrieval.py](../../../backend/app/rag/retrieval.py); [backend/tests/test_ollama_protocol.py](../../../backend/tests/test_ollama_protocol.py); [backend/tests/test_postgres.py](../../../backend/tests/test_postgres.py).

## Exact search, HNSW, IVFFlat and reranking

**Status:** HNSW configured; alternative algorithms conceptual.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 Q["1. Query vector"]:::ai --> E["2a. Exact scan: compare every candidate"]:::store
 Q --> H["2b. HNSW: coarse upper links then nearby lower links"]:::store
 Q --> I["2c. IVFFlat: choose centroid lists then scan lists"]:::store
 E --> R["3. Candidate ids and distances"]:::back
 H --> R
 I --> R
 R --> K["4. Optional stronger query-document reranker"]:::ai
 K --> V["5. Evaluate relevance, recall, latency"]:::back

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** Exact search checks every item. Approximate search avoids much of that work and can miss a neighbor. A reranker reorders candidates; it cannot recover a relevant passage that was never retrieved.

**Technical view.** HNSW stores a multi-layer neighbor graph and requires no centroid training step. IVFFlat partitions vectors into lists and needs representative data before useful index construction. ef_search/probes change approximation effort. The migration creates HNSW, not IVFFlat; no neural reranker exists. Compare approximate neighbors to an exact reference and inspect EXPLAIN rather than assuming an index is used.

**Trace the numbered steps:**

1. Keep the query/vector space fixed.
2. Establish exact reference neighbors.
3. Compare ANN candidate IDs and recall.
4. Change one search-effort variable at a time.
5. Keep relevance/citation metrics separate from speed.

**Actual source boundary:** [backend/migrations/versions/0001_research.py](../../../backend/migrations/versions/0001_research.py); [backend/app/rag/retrieval.py](../../../backend/app/rag/retrieval.py); [scripts/evaluate_rag.py](../../../scripts/evaluate_rag.py).

## HNSW links and IVFFlat lists organize different candidate routes

**Status:** Conceptual toy index structures; HNSW is configured by the migration, IVFFlat is not.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 Q["1. Query vector"]:::ai --> A["2. HNSW upper entry A"]:::store
 subgraph H["HNSW: sparse upper links, denser lower graph"]
 A -->|"3. Greedy upper movement"| B["Upper B"]:::store
 B -->|"4. Descend to corresponding node"| b["Lower b"]:::store
 b --- c["Lower c"]:::store
 b --- d["Lower d"]:::store
 c --- d
 d --- e["Lower e"]:::store
 end
 Q --> C["2. IVF centroid comparison"]:::store
 subgraph I["IVFFlat: representative centroid partitions"]
 C -->|"3. Probe selected list"| L["Centroid 1: rows p, q, r"]:::store
 C -.->|"Other unprobed list"| M["Centroid 2: rows s, t"]:::store
 end
 d -->|"5. Visited candidates and distances"| R["Return nearest candidates found"]:::back
 L -->|"4. Scan selected list vectors"| R
classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
```

**Beginner view.** HNSW navigates a network of nearby vectors. IVFFlat first chooses neighborhoods represented by centroids, then compares the vectors in selected lists. An unexplored path or list can hide the true nearest vector.

**Technical view.** This schematic does not show the actual database graph, vector coordinates or a guaranteed nearest-neighbor path. Real HNSW searches maintain candidate queues and an ef_search budget; the small network only illustrates hierarchy and adjacency. IVFFlat uses lists and probes, with partition quality depending on representative construction data. Increasing search effort can improve recall at a latency cost, which must be measured against exact results. See the [pgvector index documentation](https://github.com/pgvector/pgvector#hnsw) for the actual operator classes and tuning parameters.

**Trace the numbered steps:**

1. Fix a query vector and establish its exact nearest rows.
2. Distinguish graph navigation from centroid-list selection.
3. Identify candidate regions the approximate route did not inspect.
4. Compare returned IDs and recall before timing a larger search budget.

**Actual source boundary:** [backend/migrations/versions/0001_research.py](../../../backend/migrations/versions/0001_research.py); [backend/app/rag/retrieval.py](../../../backend/app/rag/retrieval.py).

## Primary references

[pgvector exact/approximate search and indexes](https://github.com/pgvector/pgvector#hnsw) defines index behavior; [Ollama /api/embed](https://docs.ollama.com/api/embed) defines the actual numeric response contract.


## Predict before testing

Draw the smallest failing arrow in this chapter. What observable response, row or log would distinguish that failure from a neighboring component failure? Write your prediction before opening the linked lab.
