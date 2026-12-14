# Lab 01 — Manual application acceptance testing

The [atlas](../visual-atlas/README.md) explains the components; this lab tests their observable behavior. Use the isolated academy API/database and only synthetic imported documents/records. Record actual outcomes in your own run log; the cases below are instructions, not fabricated successful executions. The current execution record is [TEST_REPORT.md](../TEST_REPORT.md).

Open the application frontend in a browser and confirm which API it calls in DevTools Network. The academy browser harness may forward `/api/*` to the isolated API; that is real HTTP routing, not a fabricated response. Do not type test uploads into the production library on port 8000.

## Test record template

For each case record timestamp, browser/viewport, API environment, prediction, observed HTTP status/body, relevant DB row counts, screenshot and request ID. A screenshot of a page loading proves neither database persistence nor local inference.

### UI-01 — Navigate every implemented page

**Objective:** Trace real navigation rather than decorative menu entries.

**Prerequisites:** Isolated academy API and browser lab; synthetic fixtures only.

**Test data:** Use the specified synthetic lab fixture.

**Steps:** Open `/`, `/observatory`, `/library`, `/assistant`, `/simulator`, `/infrastructure`. Follow every primary navigation link. Tab through controls; repeat at 390px and desktop widths.

**Expected:** Each implemented page loads; planned mobile/CMS/cluster/MODFLOW labels are not fake working buttons. No uncaught console errors or horizontal page overflow.

**Actual:** Not executed by this document author; consult the current academy TEST_REPORT.md for observed outcomes.

**Failure conditions / troubleshooting:** 404: compare link path to App Router files. API 503 with a rendered shell: inspect upstream/API readiness.

**Trace:** [research shell](../../../frontend/components/research-shell.tsx), [route files](../../../frontend/app). **API:** GET `/api/observations`, `/api/environment`, `/api/documents`, `/api/infrastructure`. **Database check:** Navigation itself creates no data. Check no new documents until an upload.. **Logs:** academy API process log plus browser Network/Console; match `X-Request-ID` where returned.

### UI-02 — Date and basin filters

**Objective:** Confirm displayed aggregates use exactly the filtered records.

**Prerequisites:** Isolated academy API and browser lab; synthetic fixtures only.

**Test data:** Use the specified synthetic lab fixture.

**Steps:** On `/`, select Demo basin North, then reset. On Observatory set From=2025-01-05 and Through=2025-01-06; export CSV. Set From after Through, then select an empty future range.

**Expected:** Synthetic overview North has four rows and mean nitrate 5.00 mg/L. NASA interval has two days; invalid/reversed range produces validation/error feedback, empty selection does not invent zero measurements. Export has only selected records.

**Actual:** Not executed by this document author; consult the current academy TEST_REPORT.md for observed outcomes.

**Failure conditions / troubleshooting:** A chart that still shows unfiltered rows indicates client derivation/state problems. Date parsing/422 is different from service 503.

**Trace:** [baseline page](../../../frontend/app/page.tsx), [observatory](../../../frontend/app/%28research%29/observatory/page.tsx). **API:** GET `/api/observations?basin=…`; GET `/api/environment?start=…&end=…`. **Database check:** These filters do not write records. Compare API record dates/count with table/export.. **Logs:** academy API process log plus browser Network/Console; match `X-Request-ID` where returned.

### UI-03 — Map, provenance, units and labels

**Objective:** Distinguish a climate query point from a monitoring station.

**Prerequisites:** Isolated academy API and browser lab; synthetic fixtures only.

**Test data:** Use the specified synthetic lab fixture.

**Steps:** Inspect NASA title, estimated badge, source link, units and WGS84 caption. Open marker popup. Toggle basemap. Export GeoJSON. Import the synthetic CSV with latitude −31.63, longitude +7.98 and inspect its marker/caption.

**Expected:** NASA has 31 January 2025 daily records, period precipitation 13.32 mm and mean T2M about 11.7748°C. Marker is a query point, not an official station. Imported synthetic coordinates show S/E hemispheres and neutral dataset attribution. Basemap failure does not turn estimates into observed wells.

**Actual:** Not executed by this document author; consult the current academy TEST_REPORT.md for observed outcomes.

**Failure conditions / troubleshooting:** Map worker 404: verify postinstall asset. Tile failures are external network issues; disable basemap and retain point/provenance. Never infer aquifer boundaries from the marker.

**Trace:** [StudyMap](../../../frontend/components/study-map.tsx), [CSV importer](../../../frontend/components/csv-importer.tsx), [environment service](../../../backend/app/environment.py). **API:** GET `/api/environment`, `/api/environment/geojson`; POST `/api/environment/import`. **Database check:** On the lab DB inspect only the imported `climate_datasets.payload` provenance/records. GeoJSON default endpoint is bundled NASA; selected client export can represent current source.. **Logs:** academy API process log plus browser Network/Console; match `X-Request-ID` where returned.

### UI-04 — Loading, empty and API error states

**Objective:** Learn to distinguish transport failure from valid empty data.

**Prerequisites:** Isolated academy API and browser lab; synthetic fixtures only.

**Test data:** Use the specified synthetic lab fixture.

**Steps:** Use browser Network throttling for a GET; restore normal network after observing loading. Choose an empty date range. For a backend-unavailable exercise use an isolated lab browser’s request blocking rule for `/api/environment`, then remove that rule and retry.

**Expected:** Loading state transitions to data; empty results are explicit; a blocked request produces an error rather than stale fabricated results; retry succeeds after the local browser rule is removed.

**Actual:** Not executed by this document author; consult the current academy TEST_REPORT.md for observed outcomes.

**Failure conditions / troubleshooting:** Do not stop the shared backend. The request-blocking experiment is local to the disposable browser; note it as client-side failure injection, not proof of server outage handling.

**Trace:** [query request helper](../../../frontend/lib/contracts.ts), [observatory](../../../frontend/app/%28research%29/observatory/page.tsx). **API:** GET `/api/environment`. **Database check:** No writes. Restore normal GET and compare original row count.. **Logs:** academy API process log plus browser Network/Console; match `X-Request-ID` where returned.

## Scientific library cases

Use the academy original synthetic fixture for the first positive upload. Keep the returned document ID. A claimed license/title is user metadata, not independent publication verification.

### LIB-01 — Valid PDF, text and page metadata

**Objective:** Verify file→rows→passages.

**Prerequisites:** Isolated academy API and browser lab; synthetic fixtures only.

**Test data:** Use the specified synthetic lab fixture.

**Steps:** Upload the original three-page synthetic PDF; give it an explicit synthetic title/license. Wait for indexed status. Open passages for each page; compare with the original fixture. Repeat upload of identical bytes.

**Expected:** HTTP 201; status indexed; three physical pages; stored page labels match text. Duplicate bytes return the existing ID rather than doubling rows.

**Actual:** Not executed by this document author; consult the current academy TEST_REPORT.md for observed outcomes.

**Failure conditions / troubleshooting:** Embedding unavailable: 503 and no partial indexed document. Scanned PDFs without text are not OCRed. A long spinner alone does not establish successful indexing.

**Trace:** [Library UI](../../../frontend/app/%28research%29/library/page.tsx), [upload](../../../backend/app/research_api.py), [parser](../../../backend/app/rag/ingest.py). **API:** POST `/api/documents`; GET `/api/documents`; GET `/api/documents/{id}/chunks`. **Database check:** Filter `documents.id` by returned lab ID; `chunks.document_id` count matches `chunk_count`; pages match fixture.. **Logs:** academy API process log plus browser Network/Console; match `X-Request-ID` where returned.

### LIB-02 — Invalid and safely large uploads

**Objective:** Exercise validation without a memory stress test.

**Prerequisites:** Isolated academy API and browser lab; synthetic fixtures only.

**Test data:** Use the specified synthetic lab fixture.

**Steps:** In the isolated lab send the supplied corrupted PDF, empty TXT and unsupported extension. For an approved large-file case use the existing 8,188,411-byte licensed paper (below 8 MiB); do not generate decompression bombs or flood requests.

**Expected:** Invalid type/signature/empty text returns 422; request/file cap returns 413 when exceeded. The permitted paper can index only if the local embedding model is available and bounds permit it.

**Actual:** Not executed by this document author; consult the current academy TEST_REPORT.md for observed outcomes.

**Failure conditions / troubleshooting:** Encrypted PDF, >80 pages, >250k extracted characters and >200 chunks have distinct parser rejection reasons. Stop if memory pressure rises; do not try to exhaust the Mac.

**Trace:** [ingest limits](../../../backend/app/rag/ingest.py), [boundary](../../../backend/app/main.py). **API:** POST `/api/documents`. **Database check:** Failed uploads must not create a new documents/chunks pair. Compare lab counts before/after.. **Logs:** academy API process log plus browser Network/Console; match `X-Request-ID` where returned.

### LIB-03 — Search and disposable cleanup

**Objective:** Inspect search without pretending deletion exists.

**Prerequisites:** Isolated academy API and browser lab; synthetic fixtures only.

**Test data:** Use the specified synthetic lab fixture.

**Steps:** Use the explicit `search_scientific_documents` tool with the lab document ID. Compare scores/passages with stored rows. Close/clear the UI view separately from data cleanup.

**Expected:** Search returns stored chunk/page metadata. Clear view does not delete backend conversations. There is no DELETE-document API; removal must be a separate approved lab-only database cleanup, not a guessed endpoint.

**Actual:** Not executed by this document author; consult the current academy TEST_REPORT.md for observed outcomes.

**Failure conditions / troubleshooting:** A 404/405 on an invented DELETE path is not a product defect. Keep lab documents until inspection/results are complete.

**Trace:** [tools](../../../backend/app/tools.py), [assistant](../../../frontend/app/%28research%29/assistant/page.tsx). **API:** POST `/api/tools`; GET `/api/conversations`. **Database check:** Use read-only queries for returned document/chunk IDs. A temporary transaction can demonstrate rollback; do not delete production rows.. **Logs:** academy API process log plus browser Network/Console; match `X-Request-ID` where returned.

## RAG and model cases

Detailed pipeline inspection lives in [Lab 07](07-rag-pipeline.md), citation verification in [Lab 08](08-citation-verification.md), and actual model metrics in [Lab 10](10-model-benchmarking.md).

### RAG-01 — Direct, paraphrased and multilingual questions

**Objective:** Compare retrieval support with answer quality.

**Prerequisites:** Isolated academy API and browser lab; synthetic fixtures only.

**Test data:** Use the specified synthetic lab fixture.

**Steps:** Ask the synthetic recharge question, a paraphrase using “replenishment”, then French and Arabic equivalents. Inspect citations after every response. Ask a question requiring facts from pages 1 and 2; do not assume the current one-selected-passage design will synthesize both.

**Expected:** Every accepted quote belongs to a stored chunk/page. The current extractive selector may abstain or miss multi-passage synthesis; record this limitation instead of supplying a memorized answer. Source quotations remain source-language text.

**Actual:** Not executed by this document author; consult the current academy TEST_REPORT.md for observed outcomes.

**Failure conditions / troubleshooting:** A correct retrieval can still yield a poor selection. Do not equate an installed model indicator with a generation call; inspect `generation_performed` and reason.

**Trace:** [retrieval](../../../backend/app/rag/retrieval.py), [answer selector](../../../backend/app/rag/answer.py). **API:** POST `/api/chat` or `/api/chat/stream`; POST `/api/tools` search. **Database check:** Join cited `document_id`/chunk `id`; exact excerpt must be a substring of that stored text and page equal.. **Logs:** academy API process log plus browser Network/Console; match `X-Request-ID` where returned.

### RAG-02 — Unsupported, ambiguous, misleading and contradictory input

**Objective:** Test abstention and learn its limits.

**Prerequisites:** Isolated academy API and browser lab; synthetic fixtures only.

**Test data:** Use the specified synthetic lab fixture.

**Steps:** Ask water temperature and regional population (not in the synthetic fixture), then an ambiguous “What is its value?”. Add a separately titled contradictory synthetic note only to the lab and ask whether the sources agree. Submit the harmless injection fixture.

**Expected:** Unsupported facts should not be invented. Ambiguity/contradiction reconciliation is not guaranteed: this MVP is extractive, not a comprehensive truth adjudicator. Overt instruction-bearing chunks must not gain tool authority. Record observed cases independently of expectations.

**Actual:** Not executed by this document author; consult the current academy TEST_REPORT.md for observed outcomes.

**Failure conditions / troubleshooting:** Do not infer immunity to every prompt injection from one safe fixture. Do not insert actual secrets into any document or challenge.

**Trace:** [source guards](../../../backend/app/rag/answer.py), [explicit tool allowlist](../../../backend/app/tools.py). **API:** POST `/api/chat`; POST `/api/tools`. **Database check:** Inspect only lab document IDs and conversation responses. Confirm no arbitrary tool/SQL/shell endpoint exists.. **Logs:** academy API process log plus browser Network/Console; match `X-Request-ID` where returned.

### LLM-01 — Availability and real timing

**Objective:** Separate metadata, embeddings, generation and buffered SSE.

**Prerequisites:** Isolated academy API and browser lab; synthetic fixtures only.

**Test data:** Use the specified synthetic lab fixture.

**Steps:** Read `/api/infrastructure` and native `/api/tags`/`/api/ps`. Issue one approved short local request. Observe final model token statistics and compare first model text with first verified SSE delivery.

**Expected:** Installed tags are metadata; running model residency appears only while loaded. Model final durations are nanoseconds. API SSE is delayed until citation selection validates, so its first event is not model TTFT.

**Actual:** Not executed by this document author; consult the current academy TEST_REPORT.md for observed outcomes.

**Failure conditions / troubleshooting:** Never stop shared Ollama for this test. Missing-model/timeout/service-stop cases require isolated configuration and permission before disruptive steps; see Lab 18.

**Trace:** [Ollama adapter](../../../backend/app/rag/ollama.py), [benchmark](../../../scripts/benchmark_ollama.py). **API:** GET `/api/infrastructure`; Ollama `/api/tags`, `/api/ps`, `/api/chat`. **Database check:** Normal inference writes a conversation through `/chat`, not through direct Ollama calls.. **Logs:** academy API process log plus browser Network/Console; match `X-Request-ID` where returned.

## Simulator and infrastructure

Use [Lab 13](13-scientific-simulation.md) for independently calculated cases and [Lab 14](14-docker-testing.md) for conditional Docker checks. Infrastructure read-only checks are `/health`, `/ready`, `/metrics`, `/api/infrastructure`. A configured but unexecuted GPU/SLURM branch is not a working feature.

**Predict before opening the answer:** if the browser clears a chat view, which tables should remain unchanged? Inspect the source and DB only after writing your prediction.
