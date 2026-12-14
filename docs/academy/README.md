# HydroLens AI Academy

A source-linked learning and testing environment for the independent HydroLens prototype. Start with [the visual website](interactive/index.html), [startup laboratory](labs/00-startup-guide.md), [execution report](TEST_REPORT.md) and [learning progress](LAB_PROGRESS.md).

## Open the website

Open `docs/academy/interactive/index.html` directly in a browser; chapters and SVGs are bundled locally. For source-file links and a consistent local origin, from the repository root run:

```bash
.venv/bin/python docs/academy/scripts/serve_academy.py
```

Then open [Academy on localhost](http://127.0.0.1:4173/docs/academy/interactive/). This loopback-only server restricts files and denies hidden/private paths. Avoid serving the repository root with an unrestricted generic HTTP server.

The website is separate from the application: it does not upload documents, run SQL or call production mutation APIs. Learning progress is saved in the current browser's local storage. It is self-report, not proof of mastery. Rebuild bundled chapters after documentation edits:

```bash
.venv/bin/python docs/academy/scripts/build_site.py
node docs/academy/scripts/test_static.mjs
```

## Learning route

1. [Start the isolated application](labs/00-startup-guide.md); trace browser → FastAPI → database.
2. [Inspect API requests](labs/02-api-testing.md) and [database records](labs/03-database-testing.md).
3. [Upload the original synthetic PDF](labs/04-pdf-ingestion.md), inspect [embeddings](labs/05-embeddings.md), and verify [retrieval](labs/07-rag-pipeline.md) and [citations](labs/08-citation-verification.md).
4. Predict results in the 12 interactive sandboxes; compare illustrative examples with recorded real measurements.
5. [Interpret native benchmarks](results/BENCHMARK.md), [investigate failures](labs/18-debugging.md), and rehearse [the interview demonstration](labs/19-interview-demo.md).

[Visual index](VISUAL_INDEX.md) links all 16 atlas topics, 20 labs, actual screenshots and measured results. Blue=frontend; green=backend; orange=storage; purple=AI; cyan=science; gray=infrastructure; red=errors/trust boundaries. Conceptual teaching, configured infrastructure and tested implementations are distinguished throughout.

Two actual RAG abstention failures remain in the test report. The educational site is complete as an artifact; application correctness and learner mastery are separate acceptance gates.
