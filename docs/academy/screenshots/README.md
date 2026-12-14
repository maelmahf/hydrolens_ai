# Actual application captures and source-linked annotations

All PNG files are real browser or Poppler captures from 14 December 2026. The web browser targeted the isolated academy application on port 3011 and API on 8011. The synthetic fixture is original CC0 teaching material, not environmental evidence. Observatory climate records are labeled NASA POWER estimates. No station coordinates were fabricated.

SVGs embed the actual PNG bytes and add numbered callouts, directional leaders and API/source explanations. They show the first 1000 pixels of each desktop capture; the complete raw PNG remains available. An annotation is explanatory, not a new capture or a model-generated interface.

Color key: blue frontend, green backend, orange storage, purple AI, cyan science/GIS, gray infrastructure, red errors/security.

## Observatory: estimated climate context

[Annotated SVG](observatory-annotated.svg) · [full actual PNG](observatory-desktop.png)

**Beginner explanation:** Browser CSV from displayed rows. No LLM involved.

**Technical trace:**
1. **Export current data:** Browser CSV from displayed rows. No LLM involved.
2. **Dataset provenance:** NASA POWER estimates; map query point is not a well.
3. **Date filters:** GET /api/environment supplies records; date selection filters browser rows.
4. **Map and chart:** MapLibre query point; Recharts precipitation mm and air temperature C.

Actual source: [frontend/app/(research)/observatory/page.tsx](../../../frontend/app/(research)/observatory/page.tsx), [backend/app/environment.py](../../../backend/app/environment.py).

## Library: real indexing of synthetic PDF

[Annotated SVG](library-indexed-annotated.svg) · [full actual PNG](library-indexed-desktop.png)

**Beginner explanation:** PDF and TXT supported; permission confirmation required.

**Technical trace:**
1. **Select original fixture:** PDF and TXT supported; permission confirmation required.
2. **Upload and index:** POST /api/documents validates, extracts, embeds and commits.
3. **Actual ingestion status:** 201 indexed response: three physical pages, three real embeddings.
4. **Persisted document:** GET /api/documents: stored metadata, page count and chunk count.

Actual source: [frontend/app/(research)/library/page.tsx](../../../frontend/app/(research)/library/page.tsx), [backend/app/research_api.py](../../../backend/app/research_api.py), [backend/app/rag/ingest.py](../../../backend/app/rag/ingest.py).

## Assistant: trace a real supported answer

[Annotated SVG](assistant-supported-annotated.svg) · [full actual PNG](assistant-supported-desktop.png)

**Beginner explanation:** POST /api/chat/stream with the synthetic fixture document ID.

**Technical trace:**
1. **Question in document scope:** POST /api/chat/stream with the synthetic fixture document ID.
2. **Extractive answer:** Real local Qwen selects a passage; backend emits unchanged source text.
3. **Measured model and latency:** Model metadata comes from actual response; SSE is buffered after validation.
4. **Open persisted source:** Source card has chunk UUID and page; GET /api/documents/{id}/chunks.

Actual source: [frontend/app/(research)/assistant/page.tsx](../../../frontend/app/(research)/assistant/page.tsx), [frontend/lib/chat.ts](../../../frontend/lib/chat.ts), [backend/app/rag/answer.py](../../../backend/app/rag/answer.py).

## Citation: verify page and exact supporting text

[Annotated SVG](citation-passage-annotated.svg) · [full actual PNG](citation-passage-desktop.png)

**Beginner explanation:** Title comes from indexed metadata, not a generated reference.

**Technical trace:**
1. **Document identity:** Title comes from indexed metadata, not a generated reference.
2. **Physical page:** Stored page 1 of the original three-page PDF.
3. **Source-owned passage:** GET /api/documents/{id}/chunks supplies exact persisted text.
4. **Close accessible dialog:** PassageViewer focuses cited chunk and restores source context.

Actual source: [frontend/components/passage-viewer.tsx](../../../frontend/components/passage-viewer.tsx), [backend/app/research_api.py](../../../backend/app/research_api.py), [backend/app/db.py](../../../backend/app/db.py).

## Simulator: deterministic fictional water balance

[Annotated SVG](simulator-annotated.svg) · [full actual PNG](simulator-desktop.png)

**Beginner explanation:** Recharge + inflow - pumping - other discharge - outflow.

**Technical trace:**
1. **Transparent scientific equation:** Recharge + inflow - pumping - other discharge - outflow.
2. **Explicit units and assumptions:** 60 mm recharge equivalent over 1 km2; volume terms in m3/year.
3. **Run deterministic calculation:** POST /api/simulate invokes Python arithmetic, not model arithmetic.
4. **Actual baseline result:** 60000 + 10000 - 75000 - 15000 = -20000 m3/year.

Actual source: [frontend/app/(research)/simulator/page.tsx](../../../frontend/app/(research)/simulator/page.tsx), [backend/app/simulation/__init__.py](../../../backend/app/simulation/__init__.py).

## Evidence and known failures

[Raw browser results](../results/browser-lab.json) preserve actual indexed document/chunk IDs, real local model replies, SSE metadata, citation excerpts and measured latency. [Actual prompt capture](../results/augmented-prompt.json) records the exact model-bound messages/schema. Citation membership is not a relevance guarantee: unsupported temperature and cross-page balance requests returned a related page-1 quotation and failed abstention expectations. Population correctly abstained.

The original browser run counted 23 passed/3 failed; a strict-empty-state locator was corrected and rechecked without models: 15 passed/0 failed/1 model phase skipped. Reviewed unique-check total is 24 passed/2 genuine failures. No production code was changed.

`assistant-question-matrix-desktop.png` is a full chronological conversation capture, including observed shortcomings. `observatory-mobile.png` is an actual 390×844 viewport with full-page capture, not a mobile-app implementation. `fixture-page-1.png` through `fixture-page-3.png` are inspected Poppler renderings of all original PDF pages.

Simulator baseline is −20,000 m³/year. The frontend separately calls additional 80%/120% coefficient scenarios; the base API result also carries its own 95%/100% sensitivity entries. These are different calculations, not identical series.

Browser console: no uncaught page errors and no console errors in the first scripted run. Eight optional OpenStreetMap tile requests were aborted during navigation; aborted application prefetch/HMR requests were recorded separately from failed completed API calls. The map is a climate query point, not an official aquifer boundary or monitoring well.

Not executed here: service shutdowns, memory exhaustion, private data uploads, large new model downloads, alternate embedding models, reranking comparisons or a real HPC cluster. Negative input files were harmless and isolated; the three invalid uploads actually returned 422.
