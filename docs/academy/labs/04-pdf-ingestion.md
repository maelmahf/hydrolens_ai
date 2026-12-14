# Lab04 — Watch a PDF become page-preserving source chunks

**Goal:** separate a PDF's visible pages, extracted text, overlapping chunks and database rows. A PDF is a container; it is not already a searchable collection of sentences.

## Trace the implemented transformation

```mermaid
flowchart LR
  P["1. Browser selects synthetic PDF"]:::front -->|"multipart/form-data over HTTP POST /api/documents"| A["2. FastAPI upload() validates bytes"]:::back
  A -->|"stdin bytes; private child process"| X["3. parse_worker → PdfReader"]:::back
  X -->|"page number + normalized text"| C["4. extract(): 1000 characters,850 stride"]:::back
  C -->|"HTTP /api/embed; bounded batches"| E["5. Local EmbeddingGemma"]:::ai
  E -->|"768 floats per chunk"| D[("6. documents + chunks transaction")]:::db
  A -->|"201 indexed metadata after commit"| P
  A -.->|"422 invalid source /503 unavailable model"| R["No partial document indexed"]:::err
  classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef back fill:#dcfce7,stroke:#16a34a,color:#14532d
  classDef db fill:#ffedd5,stroke:#ea580c,color:#7c2d12
  classDef ai fill:#f3e8ff,stroke:#9333ea,color:#581c87
  classDef err fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
```

**Beginner view:** the server reads each physical page, cuts its text into smaller pieces and remembers which page each piece came from. Only a completed embedding/index transaction produces an indexed document.

**Technical view:** `UploadFile.read(MAX_UPLOAD_BYTES+1)` enforces8MiB. `extract_async()` serializes parsing with a bounded wait and kills a subprocess after20s. `PdfReader(...,strict=True)` rejects encrypted/broken PDFs; limits are80 pages,250,000 extracted characters and200 chunks. Text normalization collapses whitespace. Chunk starts advance by850 characters, with up to1000 characters retained: nominal overlap150 characters. A short page may yield just one chunk; chunking never crosses a physical page boundary. Duplicate hashes return the existing document, still with HTTP201.

Source: [`upload()`](../../../backend/app/research_api.py), [`extract()` and subprocess boundary](../../../backend/app/rag/ingest.py), [`parse_worker`](../../../backend/app/rag/parse_worker.py), [`embeddings()`](../../../backend/app/rag/ollama.py), [`Document`/`Chunk`](../../../backend/app/db.py).

## PDF01 — Rebuild and inspect the original source

- **Prerequisites:** project virtual environment and bundled Poppler; no running application needed.
- **Test data:** the original CC0 synthetic fixture; no papers or private measurements.
- **Predict first:** how many physical pages and chunks do you expect? Does the TXT alternative preserve three physical PDF pages?

```bash
.venv/bin/python docs/academy/fixtures/create_fixture.py
pdftoppm -r 90 -png docs/academy/fixtures/test-aquifer.pdf /tmp/test-aquifer-page
.venv/bin/python - <<'PYCODE'
from pathlib import Path
from backend.app.rag.ingest import extract
name,chunks,metadata=extract(Path('docs/academy/fixtures/test-aquifer.pdf').read_bytes(),'test-aquifer.pdf')
print(name, metadata['page_count'], len(chunks))
for page,text in chunks:
    print('PAGE',page,'CHARACTERS',len(text),repr(text[:90]))
PYCODE
```

**Expected:**3 physical pages and at least one chunk per page; each chunk keeps a1-based page. Look at every rendered PNG before trusting extraction. The actual rendered fixture pages were inspected during creation and the three required fact groups were verified in extracted text. No ingestion/model result is implied by this file-generation check.

**Failure clues:** `No extractable text` means scans need OCR, which this application does not implement. A mismatched PDF signature or invalid structure must fail; changing `.exe` to `.pdf` is not conversion. Missing `reportlab`/`pypdf` means the documented environment was not activated.

## PDF02 — Upload through the actual HTTP boundary

```bash
curl --fail-with-body -X POST http://127.0.0.1:8011/api/documents \
  -F 'file=@docs/academy/fixtures/test-aquifer.pdf;type=application/pdf' \
  -F 'title=Fictional Test Aquifer - Synthetic Academy Fixture' \
  -F 'license=CC0-1.0'
```

Save the returned UUID as `DOC_ID` locally; do not substitute a UUID from someone else's database. If the isolated lab enables authentication, add `-H "X-API-Key: $LAB_API_TOKEN"` using a private shell variable, not a pasted credential. `source_url`/`doi` are optional and should be omitted; this original fixture has no DOI.

**Expected:**201, `status=indexed`,3 pages and a positive chunk count after local embedding. A running model download is not required: use the already installed embedding tag. A503 is a real blocked indexing result, not a successful upload. Repeat the identical upload: same document ID and row count, not duplicates.

```bash
curl --fail http://127.0.0.1:8011/api/documents
curl --fail "http://127.0.0.1:8011/api/documents/$DOC_ID/chunks"
```

**Database verification:** in the separate lab database, inspect only the known fixture hash/ID, `SELECT id,pages,chunk_count,status FROM documents WHERE id=:'doc_id';` and `SELECT page,position,length(text),vector_dims(embedding) FROM chunks WHERE document_id=:'doc_id' ORDER BY position;`. See [SQL lab](03-database-testing.md) for safely supplying `psql` variables. Native vectors are768-dimensional; SQLite JSON inspection is a different fallback.

## PDF03 — Harmless invalid inputs and restoration

Upload `empty.txt`, `corrupted.pdf` and `unsupported.exe` from `../fixtures/` only to8011. They should return422; nothing should be indexed. `unsupported.exe` is harmless text, not executable content. Inspect the isolated API log and count fixture rows before/after. Then upload the valid PDF again and verify normal201/idempotent behavior.

A near-limit test should use the already licensed8,188,411-byte project paper only if the lab operator explicitly chooses to test the8MiB boundary; it must not be uploaded to a shared database accidentally. Do not generate huge files or memory bombs. No deletion endpoint exists. Remove a disposable test record only through an explicit lab transaction/rollback or recreate a lab database using the owner-approved cleanup procedure; never invent `DELETE /api/documents/{id}`.

**Explain back:** why are `pages`, `chunk_count` and `vector_dims` three different measurements? Which one can a scanned but visually readable PDF fail to provide?

## Evidence and safety boundary

Use only the separate academy API at `http://127.0.0.1:8011` and its recorded lab database. The normal application on ports3000/8000 must remain untouched. Read the lab runtime manifest before commands. Never infer a successful run from an example response. Current execution evidence belongs in [the academy report](../TEST_REPORT.md) and `../results/`; "not run" is a valid result.

The original test document is [test-aquifer.pdf](../fixtures/test-aquifer.pdf), dedicated to CC0. Every numerical fact and station identifier in it is **synthetic**. It supplies no geographical positions, temperature, regional population or real field measurements.
