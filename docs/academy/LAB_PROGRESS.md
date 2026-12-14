# Academy progress — December 14, 2026

## Deliverables completed

- 16 source-linked visual atlas chapters, 105 concept coverage entries and 56 local SVG diagrams (42 atlas, 14 lab).
- All 20 practical laboratories; actual 16-operation OpenAPI/Postman inventory; safe isolated runtime launcher.
- Original synthetic CC0 three-page PDF and error fixtures, real extraction/indexing, six real embedding vectors and pgvector comparison.
- Actual application screenshots, five annotated captures, real prompt capture, browser/model outcomes and native benchmark table/chart.
- Independent static educational site: 36 chapters, search, 12 interactive demonstrations, flashcards, glossary, quiz, expandable source and local progress.
- Machine-readable test evidence and honest defect/availability report.

Files changed are confined to `docs/academy/` plus a progress entry in `docs/PROGRESS.md`; no production application logic was changed for this request. Exact commands, counts and limitations are in [TEST_REPORT.md](TEST_REPORT.md).

## Remaining application issues

Two tested RAG cases failed abstention: absent temperature and cross-page calculation. These are preserved, not fixed under the Academy-only authorization. Docker/PostGIS/SLURM runtime paths remain conditional and untested here. Disruptive failure injections were documented, not executed. No learner mastery score has been assigned.

## Learner checkpoints — pending your execution

- [ ] Start and diagnose the application independently.
- [ ] Draw the native request/data flow and distinguish configured services.
- [ ] Inspect PDF pages, chunk records and real vector dimensions.
- [ ] Calculate cosine similarity and compare Python/pgvector.
- [ ] Explain an irrelevant but source-valid citation.
- [ ] Predict one-variable experiment results before running them.
- [ ] Explain deterministic units and simulator assumptions.
- [ ] Interpret benchmark limits and rehearse the five/two-minute demos.
- [ ] Perform PostGIS exercises when a real spatial runtime is available.

## First guided exercise

Theory: readiness reports dependency availability; liveness only establishes that a process responds. Use [the request tracer](interactive/index.html#demo/architecture) and inspect [FastAPI routes](../../backend/app/main.py).

Before running anything, predict: if PostgreSQL were unreachable while FastAPI remained running, would `/health` and `/ready` necessarily return the same status? Explain why. Do not stop any service.

Then run these read-only commands against the isolated lab:

```bash
curl -i http://127.0.0.1:8011/health
curl -i http://127.0.0.1:8011/ready
```

Record the actual status and JSON fields; explain which response verifies database/schema readiness. Next compare `GET /api/environment` and `GET /api/documents`: predict which uses the database. Inspect the source and response to test that prediction. Bring your prediction and observations back for feedback; a score follows your explanation, never precedes it.
