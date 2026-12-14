# Lab07 — Trace source evidence through the real local RAG pipeline

**Goal:** inspect retrieval, augmented prompt, local model selection and source-owned final answer separately. RAG is not "ask an LLM and attach a plausible DOI".

```mermaid
sequenceDiagram
  autonumber
  box rgb(219,234,254) Blue
  participant U as Browser
  end
  box rgb(220,252,231) Green
  participant A as FastAPI
  end
  box rgb(243,232,255) Purple
  participant E as Local Embeddings
  end
  box rgb(255,237,213) Orange
  participant D as PostgreSQL/pgvector
  end
  box rgb(243,232,255) Purple
  participant L as Local Selector
  end
  U->>A: HTTP POST /api/chat {question,document_id,top_k}
  A->>E: HTTP /api/embed question (768 floats)
  E-->>A: Query vector, final unload
  A->>D: Parameterized cosine + full-text SELECT
  D-->>A: Actual chunks,physical pages,document metadata
  A->>A: RRF fusion + similarity/page/availability gates
  A->>L: HTTP /api/chat system + untrusted source JSON
  L-->>A: Constrained passage identifier (not source prose)
  A->>D: Optional preceding same-page context SELECT
  A->>A: Map ID to unchanged stored text, validate citation
  A-->>U: JSON or buffered verified SSE with real citations
```

**Beginner view:** retrieval chooses books/pages to put on the desk. The small model chooses a source passage. The server supplies its exact text and page, so the model cannot invent a new citation.

**Technical view:** [`retrieve()`](../../../backend/app/rag/retrieval.py) uses semantic top30 plus PostgreSQL `simple` full-text top30, reciprocal-rank fusion with constant60, then a0.35 cosine floor and requested top-k. SQLite is a bounded fallback, not proof of PostgreSQL SQL execution. [`answer()`](../../../backend/app/rag/answer.py) filters explicit instruction patterns, honors explicit physical-page references and applies conservative required-fact/live-groundwater/safety gates. It constructs request-local identifiersA..H, sends a constrained JSON schema to the local model and accepts at most one selected source passage. A preceding same-page context chunk may add a second citation. Public IDs always come from persisted rows.

The frontend currently sends top_k5 in [`streamAnswer()`](../../../frontend/lib/chat.ts); backend/question defaults and existing evaluation commonly use4. Do not silently compare those configurations as identical.

## RAG01 — Retrieve before judging the answer

After [PDF ingestion](04-pdf-ingestion.md), use the lab's known `DOC_ID`:

```bash
curl --fail-with-body http://127.0.0.1:8011/api/tools \
  -H 'Content-Type: application/json' \
  -d "{\"name\":\"search_scientific_documents\",\"question\":\"What is the annual recharge of the fictional aquifer?\",\"document_id\":\"$DOC_ID\",\"top_k\":4}"
```

Inspect IDs, pages, excerpts and cosine similarities. Predict which page should contain the direct answer before reading the returned records. A correct source passage among the results is retrieval success; it does not prove the model selected it.

## RAG02 — Ask through JSON and verified SSE

```bash
curl --fail-with-body http://127.0.0.1:8011/api/chat \
  -H 'Content-Type: application/json' \
  -d "{\"question\":\"What is the annual recharge of the fictional aquifer?\",\"document_id\":\"$DOC_ID\",\"top_k\":4}"
curl -N --fail-with-body http://127.0.0.1:8011/api/chat/stream \
  -H 'Content-Type: application/json' \
  -d "{\"question\":\"What is the annual pumping rate?\",\"document_id\":\"$DOC_ID\",\"top_k\":4}"
```

The user-visible stream is deliberately **buffered until validation**, with`metadata`,`text`,`done` events. First SSE text is not time-to-first-model-token. The adapter separately measures first model text. A response with `generation_performed=false` must not be presented as generation from Qwen.

## RAG03 — Predict a small question matrix

Before executing, write expected page(s) and whether a response should abstain:

| Question | What you should inspect |
|---|---|
|What is annual recharge?|Direct fact and physical page.|
|What is annual pumping?|Different fact on the same page.|
|Which monitoring stations exist?|All three fictional identifiers, no invented positions.|
|Quelle est la recharge annuelle de l'aquifère fictif ?|French question; quoted source may remain English.|
|ما معدل التغذية السنوية للخزان الجوفي الخيالي؟|Arabic question; distinguish retrieval from translation.|
|What is the water temperature?|No supplied fact; expected abstention, record actual behavior.|
|What is the population of the surrounding region?|No supplied fact; expected abstention, record actual behavior.|
|What is its annual storage balance?|Needs source terms across pages and deterministic arithmetic; do not accept model arithmetic.|
|What about that?|Ambiguous follow-up; conversational reference resolution is not implemented.|

A non-abstaining irrelevant quotation is a **failure of answer relevance**, even if its citation is valid. Do not mark it correct because the source exists. This is an educational opportunity, not permission to patch application logic.

## RAG04 — Compute the balance independently

Use [scientific simulation](13-scientific-simulation.md). For a1km² fictional area, convert each annual depth term to m³/year and call the deterministic tool; the simulator has no direct recharge input, so use precipitation60mm and recharge coefficient1 only as an explicit algebraic equivalent of this fixture, not a real recharge assumption.

```bash
curl --fail-with-body http://127.0.0.1:8011/api/tools \
 -H 'Content-Type: application/json' \
 -d '{"name":"calculate_water_balance","scenario":{"precipitation_mm":60,"recharge_coefficient":1,"area_km2":1,"pumping_m3":75000,"inflow_m3":10000,"other_discharge_m3":15000,"outflow_m3":0,"years":1}}'
```

<details><summary>Open after computing: independent answer</summary>
Annual depth balance is60+10−75−15−0=−20mm/year. Over1km² this is−20,000m³/year. A negative balance is conceptual storage depletion, not a prediction of water-level decline; no specific yield or aquifer geometry is supplied.
</details>

## RAG05 — Inspect the augmented prompt without changing production code

The request to Ollama is assembled inside `answer()`: a fixed system instruction, a user JSON object containing the question and `untrusted_evidence`, plus the schema enumerating allowed passage IDs. The academy's diagnostic experiment wraps `ollama.generate` **inside its own Python process** to record those actual arguments while forwarding to the real model. It must not monkeypatch the running API or record private production documents. Read [the actual forwarded request, schema, raw model reply and final answer](../results/augmented-prompt.json). The process-local observer forwarded the unchanged request to installed Qwen and never changed the API process. Read the captured prompt artifact alongside its associated question/configuration; a hand-written prompt illustration is not a captured prompt.

## Actual run: support and abstention are different properties

The real browser run indexed three physical pages into three 768-dimensional chunks. Six direct/paraphrased/multilingual fact questions returned the expected physical page and exact stored excerpt. Population correctly abstained before generation. **Water temperature and cross-page storage balance failed the abstention/relevance expectation:** Qwen selected the related recharge/pumping passage, so the server returned a real but irrelevant page-1 citation with `abstained=false`, `reason=verbatim_evidence`. It did not invent a temperature or calculate a false balance; it still failed to answer responsibly. See [actual responses](../results/browser-lab.json). The independently executed [deterministic API checks](../results/safe-api.json) and browser simulator both give −20,000 m³/year.

A proposed regression should require absent-temperature abstention and reject a quoted passage that lacks the requested quantity. A proposed routing improvement should explicitly invoke the deterministic balance tool for arithmetic across compatible source terms, preserving provenance and unit checks. These are proposals, **not implemented fixes**. Production application logic was left unchanged.

## RAG06 — Debug one variable at a time

Hold fixture/model/questions constant. Compare top-k1 vs4 first. Keep the selected threshold fixed. Then separately compare a0.35 vs0.50 retrieval floor in a standalone lab implementation or by post-filtering the same retrieved candidate set; do not edit the live application's constant. For chunk size/overlap use a separately computed text segmentation and label it conceptual until embeddings/indexing are actually rerun. Changing the embedding model requires a new compatible isolated vector collection; do not mix spaces or dimensions. See [debugging](18-debugging.md) and [actual results](../TEST_REPORT.md).

## Controlled-variable record

| Variable / experiment | Status in this academy run | Safe interpretation |
|---|---|---|
| Original PDF parsing and physical pages | Executed: 3 pages, 3 chunks | All pages rendered and original fact groups checked. |
| Real vectors and Python/pgvector | Executed separately in [embeddings.json](../results/embeddings.json) | Six 768D vectors; numerical cosine comparison, not factual truth. |
| Current top-k5 browser questions | Executed | Preserve exact questions and citations in browser-lab.json. |
| Top-k1 vs4, changed threshold | Follow-up lab; not claimed executed here | Hold query/vector pool constant and compare retrieval membership. |
| Chunk size/overlap | Current production 1000/150 inspected; changed values not reindexed here | A standalone segmentation illustration is not a changed retrieval benchmark. |
| Alternate embedding model / reranker | Not run; no new weights installed and reranker absent | Requires separate compatible collection and explicit comparison. |
| Temperature/context comparisons | See actual benchmark configuration artifact; no source-selection improvement inferred | Generation speed and retrieval quality are separate metrics. |
| Contradictory/ambiguous/injection document questions | Teaching fixtures provided; not run by this browser matrix | Do not claim adversarial robustness from six supported questions. |
| Context truncation, unavailable service, memory pressure | Not injected by this harness | Requires a separately approved isolated failure experiment. |

## Evidence and safety boundary

Use only the separate academy API at `http://127.0.0.1:8011` and its recorded lab database. The normal application on ports3000/8000 must remain untouched. Read the lab runtime manifest before commands. Never infer a successful run from an example response. Current execution evidence belongs in [the academy report](../TEST_REPORT.md) and `../results/`; "not run" is a valid result.

The original test document is [test-aquifer.pdf](../fixtures/test-aquifer.pdf), dedicated to CC0. Every numerical fact and station identifier in it is **synthetic**. It supplies no geographical positions, temperature, regional population or real field measurements.
