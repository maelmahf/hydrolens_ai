# RAG workflows: PDF bytes to auditable answer

Implemented pipeline; synchronous ingestion and buffered verified SSE are explicit design choices.

The atlas teaches execution and boundaries; it does not replace current run evidence in [TEST_REPORT.md](../TEST_REPORT.md). Colors follow the [atlas legend](README.md#visual-language).

## Upload, extraction, chunking and vector insertion

**Status:** Implemented.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 F["1. PDF/TXT bytes and metadata"]:::front --> V["2. Size/type validation"]:::danger
 V --> P["3. Killable parser subprocess"]:::back
 P --> T["4. Physical-page text normalization"]:::back
 T --> C["5. 1000 characters, start stride850"]:::back
 C --> E["6. Local /api/embed batches"]:::ai
 E --> D[("7. Document + chunk vectors, transaction commit")]:::store
 V -->|"invalid"| X["422 / 413; no indexed document"]:::danger
 E -->|"unavailable"| Y["503; no partial index"]:::danger

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** The PDF is broken into page-labeled text pieces. Each piece receives a vector, and only a complete successful operation becomes an indexed document.

**Technical view.** The parser accepts PDF/TXT with 8 MiB,80-page,250k-character and200-chunk bounds. PDF pages are physical 1-based pages; TXT uses page 1. Whitespace is collapsed, then windows start every 850 characters and extend up to 1000 characters, giving 150 nominal overlap before strip/boundaries. A SHA-256 duplicate returns the existing document after extraction; embeddings are not recomputed for that duplicate. The API stores normalized text/metadata, not original uploaded bytes for download.

**Trace the numbered steps:**

1. Upload a disposable permitted fixture.
2. Inspect rejection before expecting a document row.
3. Map page numbers to original PDF pages.
4. Inspect each normalized window and overlap.
5. Check768 finite values per vector.
6. Verify document/chunks exist together after commit.

**Actual source boundary:** [backend/app/research_api.py](../../../backend/app/research_api.py); [backend/app/rag/ingest.py](../../../backend/app/rag/ingest.py); [backend/app/rag/parse_worker.py](../../../backend/app/rag/parse_worker.py); [backend/app/rag/ollama.py](../../../backend/app/rag/ollama.py); [backend/app/db.py](../../../backend/app/db.py).

## Question, hybrid retrieval, prompt and citation validation

**Status:** Implemented.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 Q["1. Self-contained question"]:::front --> E["2. Local query embedding"]:::ai
 E --> V["3a. Vector cosine ranking"]:::store
 Q --> K["3b. Full-text keyword ranking"]:::store
 V --> R["4. Reciprocal rank fusion / threshold"]:::back
 K --> R
 R --> G["5. Page/identifier/availability gates"]:::danger
 G --> P["6. System rules + untrusted source passages"]:::ai
 P --> L["7. Local constrained passage-id selection"]:::ai
 L --> C["8. Map permitted id to stored text/page"]:::back
 C --> A["9. Cited source excerpt or abstention"]:::front

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** Retrieval finds candidates; the local model then selects evidence. A plausible-looking answer still needs the exact source identity and passage.

**Technical view.** RRF adds1/(60+rank+1) from each ranked list. PostgreSQL paths use cosine distance and simple full-text terms; the SQLite fallback is in-process and bounded. Current source-owned output avoids small-model quotation paraphrases. An optional preceding same-page chunk restores mid-sentence context. No neural reranker is implemented. The UI sends top_k 5; the backend default and recorded evaluation use 4 unless overridden.

**Trace the numbered steps:**

1. Inspect actual retrieved IDs, pages and similarity.
2. Check required facts/identifiers exist.
3. Read the augmented prompt as data plus system instructions.
4. Reject unknown selection IDs.
5. Compare every cited excerpt against its persisted chunk; do not infer that source membership proves relevance.

**Actual source boundary:** [backend/app/rag/retrieval.py](../../../backend/app/rag/retrieval.py); [backend/app/rag/answer.py](../../../backend/app/rag/answer.py); [frontend/lib/chat.ts](../../../frontend/lib/chat.ts); [scripts/evaluate_rag.py](../../../scripts/evaluate_rag.py).

## Model token stream is not the browser evidence stream

**Status:** Implemented two-stage streaming.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
sequenceDiagram
 box rgb(237,233,254) Local AI
 participant O as Ollama
 end
 box rgb(220,252,231) Backend
 participant A as Adapter and validator
 end
 box rgb(219,234,254) Frontend
 participant B as Browser
 end
 B->>A: 1. POST /api/chat/stream JSON question
 A->>O: 2. POST /api/chat stream=true
 O-->>A: 3. NDJSON model tokens + final statistics
 Note over A: 4. Buffer complete selection and validate source mapping
 A-->>B: 5. SSE metadata
 A-->>B: 6. SSE validated text
 A-->>B: 7. SSE done
 Note over B: First SSE text is not first model token
```

**Beginner view.** The model can generate tokens before the browser is allowed to see an answer. HydroLens waits until the source choice is safe to expose.

**Technical view.** The adapter records first model text and final Ollama statistics. chat_stream waits for respond(), then emits metadata/text/done. Conversation rows persist the response. This is buffered SSE, not low-latency raw token display, and a failed dependency can produce an ordinary503 before events begin.

**Trace the numbered steps:**

1. Measure model first-token time inside the adapter.
2. Wait for complete constrained output.
3. Validate identifiers and source text.
4. Observe SSE events in order.
5. Do not label empty-library output as generation.

**Actual source boundary:** [backend/app/rag/ollama.py](../../../backend/app/rag/ollama.py); [backend/app/research_api.py](../../../backend/app/research_api.py); [frontend/lib/chat.ts](../../../frontend/lib/chat.ts).


## Predict before testing

Draw the smallest failing arrow in this chapter. What observable response, row or log would distinguish that failure from a neighboring component failure? Write your prediction before opening the linked lab.
