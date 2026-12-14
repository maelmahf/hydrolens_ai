# Lab 15 — Read test evidence instead of counting green dots

**Objective:** explain which boundaries each suite exercises and reproduce checks without resetting the running demonstration. A passing mocked test establishes its asserted contract; it does not establish scientific relevance or real model quality.

## Commands and isolation

From the repository root:

```bash
.venv/bin/python -m pytest backend/tests -q
python3 scripts/validate_skills.py
.venv/bin/ruff check backend scripts --select F,E9
npm --prefix frontend run typecheck
npm --prefix frontend run build
```

Pytest runs the backend suites below. Skill validation checks local instruction metadata, not application behavior. Ruff's selected rules catch undefined names, unused imports and fatal syntax problems; this is not a complete security review. Type checking checks TypeScript contracts; building checks production compilation. Neither renders a page. Save exit codes and complete failure summaries; do not replace failed commands with an assertion that they “should pass”. Actual outcomes belong in [the report](../TEST_REPORT.md).

**Browser warning:** the checked-in [Playwright config](../../../frontend/playwright.config.ts) launches ports 8000/3000 and resets its own `.hydrolens/e2e` SQLite fixture. Do not run `npm --prefix frontend run test:e2e` while the shared demo owns those ports. Read [the browser lab](16-playwright-testing.md) for the separately isolated Academy configuration. Its desktop and mobile projects are Chromium viewport/device emulations, not physical iPhone testing.

## Source-grounded test inventory

| Source | Assertions and fixtures | Mocked / excluded boundary | How a failure helps |
|---|---|---|---|
| [test_api.py](../../../backend/tests/test_api.py) | ASGI HTTP health, eight synthetic observations, independently computed averages, basin and inclusive-date filters, empty results, invalid input and OpenAPI schema. Parameterization adds cases. | No live TCP, PostgreSQL or Ollama. | Check query validation and fixture labels before changing expected values. |
| [test_research.py](../../../backend/tests/test_research.py) | Temporary SQLite via dependency override; hash idempotency, sanitized filename, real tiny PDF page extraction, rejected uploads, no partial writes after embedding failure, persisted chunks/history, citation resolution, empty-library SSE, forged citations, injection refusal, real cached NASA provenance/GeoJSON, CSV roundtrip, malformed CSV, deterministic balance/sensitivity and structured tools. | Embeddings and generation are deterministic substitutes; SQLite does not execute PostgreSQL vector/FTS SQL. | Separate parser, transaction, response-contract and retrieval failures. |
| Same research suite: security cases | Token and rate limits, oversized body before parsing, nonobject model JSON, authenticated CORS preflight, corrupt-source safe errors, non-ASCII API key, long CSV field, unverified embedded PDF metadata, hostile browser origin/Host, server-owned extractive prose, unsupported measurements/safety abstention, safe search failure. | Controlled in-process configuration and synthetic requests; not a penetration test or malware sandbox evaluation. | Preserve the failing request and sanitized response, never token/body dumps. |
| [test_ollama_protocol.py](../../../backend/tests/test_ollama_protocol.py) | Mock HTTP streamed generation statistics, incomplete stream failure, embedding dimension and finite-number validation. | `httpx.MockTransport`; no daemon, downloaded model or real latency. | Inspect daemon protocol handling, not model intelligence. |
| [test_postgres.py](../../../backend/tests/test_postgres.py) | Optional actual PostgreSQL disposable schema: vectors, full-text retrieval and persistence across sessions; cleans up its own schema. | Embedding values mocked. Skips unless `TEST_POSTGRES_URL` exists. Does not run Ollama or migration deployment. | A skip is missing PostgreSQL evidence, not a pass. |
| [dashboard.spec.ts](../../../frontend/tests/dashboard.spec.ts) | Desktop/mobile rendered baseline, filter/export, error retry, keyboard behavior and screenshot. | Route fixtures may replace API responses; inspect each test's route setup. | Trace distinguishes network, locator and layout problems. |
| [research.spec.ts](../../../frontend/tests/research.spec.ts) | Environmental filters/export/GeoJSON, simulator, persisted synthetic CSV and coordinates, infrastructure/Arabic/dark mode, empty-library SSE/history, citation-card UI. | Citation UI uses a synthetic mocked contract; this does not prove end-to-end PDF/model citation quality. | Inspect actual response and supporting viewer text, not only visibility. |

Historical counts were 53 backend cases and 20 browser project cases; these are not a guarantee of today's result. Parameterized tests count separately. No separate frontend component-unit suite is configured. Real-model evaluation and retrieval relevance need [the RAG lab](07-rag-pipeline.md) and its actual measurements.

### AUTO-01 — Reproduce and interpret a failure

**Prerequisites / data:** isolated checkout/environment; synthetic fixtures. **Steps:** run the backend command, identify a named assertion, read its fixture and source function, then rerun that test with `-k NAME -vv`. **Expected:** explain input, asserted invariant and mocked dependencies. **Actual:** not executed by this lab author; consult the current report. **Failure:** treating a skip, xfail, mocked model or unrelated successful command as coverage. **Trace:** suites above; endpoints vary by case; database verification must use the disposable schema/SQLite path configured by the test. **Logs:** pytest traceback and sanitized API request IDs. **Acceptance:** report command, exit code, count, skipped tests, actual boundary and remaining gap.
