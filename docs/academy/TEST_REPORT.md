# Academy execution report — December 14, 2026

These are executed results, not a declaration that every HydroLens feature works. Academy fixtures are original, explicitly synthetic CC0 data. Application logic was left unchanged. Tests used a separate PostgreSQL database and app ports 3011/8011. Existing production services on 3000/8000 were retained.

## Executed checks

| Check | Passed | Failed | Skipped | Evidence |
|---|---:|---:|---:|---|
| Backend pytest, including available real PostgreSQL tests | 53 | 0 | 0 | [JUnit](results/backend-junit.xml), [log](results/backend-tests.log) |
| Safe API smoke checks | 10 | 0 | 0 | [JSON](results/safe-api.json) |
| Original real application browser/model run | 23 | 3 | 0 | [Original immutable outcomes](results/browser-lab.json) |
| Corrected navigation-only rerun | 15 | 0 | 1 | [JSON](results/browser-navigation.json); model phase intentionally disabled |
| Reviewed unique application browser checks | 24 | 2 | 0 | [Review](results/browser-review.json); replaces one locator harness error, does not combine duplicate runs |
| Static Academy browser checks | 63 | 0 | 0 | [JSON](results/static-site.json) |

Do not add these rows into one total: scopes overlap. Backend tests use mocks for some inference paths; only the recorded browser/model, embeddings and benchmark experiments establish real local model execution.

## Two unresolved application defects

1. **Missing temperature:** the synthetic PDF contains no water-temperature measurements. The assistant returned a genuine but irrelevant page excerpt with `abstained=false`.
2. **Cross-page balance:** asked to combine facts on two pages, the assistant selected page 1 and did not compute the requested result or abstain. The deterministic simulator independently returned −20,000 m³/year and −60,000 m³ over three years for the fictional 1 km² inputs.

Source identity, page and excerpt matching do not establish that a passage answers the question. These failures remain reproducible teaching cases. No application fix was made under this Academy-only request. The absent population question did abstain. Supported multilingual/paraphrase checks are preserved in the original browser JSON.

## Actual experiments

- Three-page synthetic PDF extracted, rendered and uploaded; three indexed chunks and real local embeddings. [Fixture provenance](fixtures/) and [screenshots](screenshots/README.md).
- Six real embedding vectors, each 768 dimensions; Python and temporary pgvector cosine results agree within 1e−6. [Full vectors and calculations](results/embeddings.json).
- Alternative teaching chunk sizes 64/128/256 characters, overlap 0/32/64, top-k 1/3, four thresholds, two temperatures and a missing-model HTTP 404 probe were executed. [Raw record](results/debug-experiments.json). This does not change production chunking or prove an improvement. Literal substring checks depend on capitalization/wording as well as splitting.
- Existing Qwen model, contexts 1024/2048, one cold/warm pair each: [measured table and chart](results/BENCHMARK.md). No new models downloaded.
- [Actual augmented prompt](results/augmented-prompt.json): synthetic source content, schema, model selection and final source-owned answer.
- Actual browser console errors: zero. Eight optional basemap request cancellations were recorded separately during page transitions; they are not API failures.
- Static site: every chapter and 56 diagrams rendered; 12 demos opened; calculation checks, quiz hiding/scoring, local progress persistence, mobile overflow and offline file opening passed. Quiz-engine inputs were automated and are **not the learner's score**. Private `.env`, runtime manifest and Git paths returned 403 from the safe server.

## Commands executed

From the repository root:

```bash
.venv/bin/python docs/academy/scripts/academy_lab.py prepare
.venv/bin/python docs/academy/scripts/academy_lab.py api
.venv/bin/python docs/academy/scripts/academy_lab.py web
.venv/bin/python docs/academy/scripts/run_experiments.py all
.venv/bin/python docs/academy/scripts/benchmark_lab.py
.venv/bin/python docs/academy/scripts/debug_experiments.py
node docs/academy/scripts/browser_lab.mjs --with-model
node docs/academy/scripts/browser_lab.mjs
.venv/bin/python -m pytest backend/tests -q --junitxml=docs/academy/results/backend-junit.xml
.venv/bin/python docs/academy/scripts/build_site.py
node docs/academy/scripts/test_static.mjs
node docs/academy/visual-atlas/validate.mjs
.venv/bin/python scripts/validate_skills.py
```

The pytest execution set DATABASE_URL and TEST_POSTGRES_URL to the isolated database using the private local manifest. Do not publish its connection string. Consult each script's help before rerunning: uploads persist in the dedicated lab database and model benchmarks unload/reload the installed runner.

## Not executed / not proven

Docker is absent; container builds/network failure injection were not executed. Native PostGIS is unavailable; spatial SQL is conditional teaching material. No SLURM cluster, GPU utilization percentage, mobile sync, Drupal or MODFLOW runtime was demonstrated. No destructive data changes, induced out-of-memory events, production outages or model downloads were performed. Failure-injection instructions requiring service disruption are exercises awaiting explicit authorization, not claimed results. Existing lint/build/security evidence in project documentation predates this Academy change; it is not relabeled as a new execution.

Learner independence and interview mastery require the learner to execute, explain and predict results. They cannot be validated by a generated document or an automated quiz run.

## Final documentation checks

The diagram validator rendered all 56 SVGs successfully, checked 346 local links with no broken targets, and verified 105 concept anchors. All 11 project skill structures passed using the project virtual environment. An initial system-Python skill check lacked PyYAML; rerunning with `.venv/bin/python` passed. Isolated API and web startup probes returned HTTP 200.
