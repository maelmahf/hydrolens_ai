# Lab05 — Understand an embedding without pretending it is a fact table

**Goal:** compute an interpretable illustrative cosine, then inspect actual768-dimensional EmbeddingGemma output and compare Python with pgvector.

```mermaid
flowchart LR
  T["1. Synthetic sentence"]:::science -->|"UTF-8 text over local HTTP /api/embed"| M["2. Installed multilingual embedding model"]:::ai
  M -->|"768 measured float coordinates"| V["3. Preserve vector + model identity"]:::db
  V -->|"Python cosine / PostgreSQL <=>"| S["4. Similarity scores and ranking"]:::back
  I["Illustrative 2D vectors; not model output"]:::science -.->|"manual arithmetic only"| S
  classDef science fill:#cffafe,stroke:#0891b2,color:#164e63
  classDef ai fill:#f3e8ff,stroke:#9333ea,color:#581c87
  classDef db fill:#ffedd5,stroke:#ea580c,color:#7c2d12
  classDef back fill:#dcfce7,stroke:#16a34a,color:#14532d
```

**Beginner view:** similar meanings can occupy nearby positions in a learned space. Coordinate173 has no simple label such as "recharge". Similarity is a clue for finding text, not evidence that the text is true.

**Technical view:** the configured `embeddinggemma:300m-qat-q4_0` returns768 floats. The application checks count, dimensions and finiteness. It batches at most8 inputs, serializes model use and unloads after the final batch. `Vector(768)` in PostgreSQL stores these coordinates; the SQLite development variant uses JSON and bounded Python ranking. Source: [`ollama.embeddings`](../../../backend/app/rag/ollama.py), [`cosine`/`retrieve`](../../../backend/app/rag/retrieval.py), [`Chunk.embedding`](../../../backend/app/db.py).

## EMB01 — Calculate before running

These are deliberately illustrative vectors, **not real model output**: aquifer query `q=[3,4]`, candidateA `[6,8]`, candidateB `[-4,3]`. Predict the dot products, norms, cosine similarities and Euclidean distances. Do not open the answer key until you have written your prediction.

```bash
.venv/bin/python - <<'PYCODE'
from math import sqrt
q=[3.,4.]
for name,v in [('A',[6.,8.]),('B',[-4.,3.])]:
    dot=sum(a*b for a,b in zip(q,v))
    nq=sqrt(sum(a*a for a in q));nv=sqrt(sum(a*a for a in v))
    print(name, {'dot':dot,'norms':[nq,nv],'cosine':dot/(nq*nv),
                 'euclidean':sqrt(sum((a-b)**2 for a,b in zip(q,v))),
                 'normalized':[a/nv for a in v]})
PYCODE
```

<details><summary>Open after your calculation: check the illustrative arithmetic</summary>
A: dot50, norms5 and10, cosine1, Euclidean distance5. B: dot0, norms5 and5, cosine0, Euclidean distance√50. Cosine ignores common positive rescaling; Euclidean distance does not. A zero vector has no mathematically defined cosine; the application's helper returns0 as a defensive convention, not a theorem.
</details>

## EMB02 — Obtain actual model coordinates

First ensure the parent laboratory is not running another model experiment. This uses the existing small model and does not download anything.

```bash
curl --fail http://127.0.0.1:11434/api/embed \
  -H 'Content-Type: application/json' \
  -d '{"model":"embeddinggemma:300m-qat-q4_0","input":["Groundwater recharge replenishes an aquifer.","Water infiltrates into underground storage.","A violinist performs a sonata."],"keep_alive":0,"truncate":false}' \
  > /tmp/hydrolens-actual-embeddings.json
.venv/bin/python - <<'PYCODE'
import json,math
x=json.load(open('/tmp/hydrolens-actual-embeddings.json'))['embeddings']
assert len(x)==3 and all(len(v)==768 for v in x)
for i,v in enumerate(x):
    print(i,'actual dimensions',len(v),'first8',v[:8],'norm',math.sqrt(sum(t*t for t in v)))
for i in (1,2):
    cosine=sum(a*b for a,b in zip(x[0],x[i]))/math.sqrt(sum(a*a for a in x[0])*sum(b*b for b in x[i]))
    print('query versus',i,'actual cosine',cosine)
PYCODE
```

**Expected shape:**three vectors of length768, finite coordinates and measured similarities. Do not assume the related sentence wins until you inspect the scores. Different model revisions can change values. Preserve full vectors plus tag/digest in `../results/` when executing a measured experiment. Never show made-up coordinates as measured output.

**Database comparison:** use [pgvector lab](06-pgvector.md). For stored vectors `a` and`b`, SQL cosine similarity is `1-(a <=> b)`; `<=>` itself is cosine **distance**. Check Python and PostgreSQL against a justified floating-point tolerance, not rounded screenshot values.

**Executed result:** [embeddings.json](../results/embeddings.json) preserves six actual 768-dimensional vectors and the Python/pgvector cosine comparison. All six comparisons were within 1e-6. This is a measured numerical agreement, not a claim that every semantically related sentence ranks above every unrelated one.

## EMB03 — Inspect ranking and optional PCA

Rank the two candidates by measured cosine, then alter only one sentence. Keep the same model/settings and record the new score. A2D PCA projection may help visualize the relative placement of a small set, but it discards dimensions. A point that looks close in2D need not be the closest in768D. The interactive academy labels illustrative vectors and real measurements separately; it must not claim PCA axes have physical hydrological units.

**Failure conditions:**wrong dimensions, NaN/Infinity, missing model, HTTP503 or a model tag mismatch. The application's768-column schema cannot accept arbitrary1536D vectors from the generator model. Do not alter the production schema to make an incompatible experiment pass. Restore the configured tag and rerun a normal small embedding request.

## Evidence and safety boundary

Use only the separate academy API at `http://127.0.0.1:8011` and its recorded lab database. The normal application on ports3000/8000 must remain untouched. Read the lab runtime manifest before commands. Never infer a successful run from an example response. Current execution evidence belongs in [the academy report](../TEST_REPORT.md) and `../results/`; "not run" is a valid result.

The original test document is [test-aquifer.pdf](../fixtures/test-aquifer.pdf), dedicated to CC0. Every numerical fact and station identifier in it is **synthetic**. It supplies no geographical positions, temperature, regional population or real field measurements.
