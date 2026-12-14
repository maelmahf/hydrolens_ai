# Visual learning index

56 locally rendered SVG diagrams: 42 atlas and 14 laboratory diagrams. [Machine-readable inventory](visual-atlas/diagrams.json) and [concept coverage](visual-atlas/coverage.json). Every chapter includes explanations and actual source references.

## Atlas

- [AI architecture: learned weights, local inference, source evidence](visual-atlas/ai-architecture.md)
- [Backend architecture: validate, coordinate, release](visual-atlas/backend-architecture.md)
- [Database architecture: identity, evidence and indexes](visual-atlas/database-architecture.md)
- [Embeddings: geometry is a ranking tool, not a truth detector](visual-atlas/embeddings.md)
- [Frontend architecture: state becomes a scientific view](visual-atlas/frontend-architecture.md)
- [GIS: coordinates, pixels and spatial meaning](visual-atlas/gis.md)
- [HPC and SLURM: an allocation is not a completed computation](visual-atlas/hpc.md)
- [Hydrogeology: storage, flow and the limits of a dashboard](visual-atlas/hydrogeology.md)
- [Infrastructure: startup, containers, delivery and future clients](visual-atlas/infrastructure.md)
- [Network architecture: ports are not interchangeable](visual-atlas/network-architecture.md)
- [Quantization and inference resources: count bytes before choosing a model](visual-atlas/quantization.md)
- [RAG workflows: PDF bytes to auditable answer](visual-atlas/rag-workflows.md)
- [Scientific simulation: close a transparent water balance](visual-atlas/scientific-simulation.md)
- [Security: data must not become authority](visual-atlas/security.md)
- [System architecture: follow the evidence](visual-atlas/system-architecture.md)
- [Transformer fundamentals: from tokens to a next-token distribution](visual-atlas/transformer.md)

## Practical laboratories

- [Lab 00 — Start the real system without disturbing the running demo](labs/00-startup-guide.md)
- [Lab 01 — Manual application acceptance testing](labs/01-application-testing.md)
- [Lab 02 — Inspect and exercise every implemented API](labs/02-api-testing.md)
- [Lab 03 — Read PostgreSQL as an engineer](labs/03-database-testing.md)
- [Lab04 — Watch a PDF become page-preserving source chunks](labs/04-pdf-ingestion.md)
- [Lab05 — Understand an embedding without pretending it is a fact table](labs/05-embeddings.md)
- [Lab 06 — Compare Python and PostgreSQL vector search](labs/06-pgvector.md)
- [Lab07 — Trace source evidence through the real local RAG pipeline](labs/07-rag-pipeline.md)
- [Lab08 — A citation can be valid and still be the wrong answer](labs/08-citation-verification.md)
- [Lab09 — Inspect local inference without confusing service status with a model run](labs/09-ollama-testing.md)
- [Lab10 — Measure cold/warm inference and understand what was measured](labs/10-model-benchmarking.md)
- [Lab 11 — Conditional PostGIS practice with synthetic geometry](labs/11-postgis.md)
- [Lab 12 — Trace environmental data and its provenance](labs/12-environmental-data.md)
- [Lab 13 — Calculate the water balance independently](labs/13-scientific-simulation.md)
- [Lab 14 — Verify deployment topology without inventing a deployment](labs/14-docker-testing.md)
- [Lab 15 — Read test evidence instead of counting green dots](labs/15-automated-testing.md)
- [Lab16 — Inspect the real interface and separate browser contracts from inference](labs/16-playwright-testing.md)
- [Lab 17 — Test concrete trust boundaries safely](labs/17-security-testing.md)
- [Lab 18 — Diagnose a boundary before changing it](labs/18-debugging.md)
- [Lab 19 — Rehearse an honest research demonstration](labs/19-interview-demo.md)

## Actual screenshots and measurements

- [Annotated screenshot gallery](screenshots/README.md), [gallery manifest](screenshots/index.json).
- [Actual benchmark table/chart](results/BENCHMARK.md).
- [Recorded test results and limitations](TEST_REPORT.md).
- [Interactive experiments](interactive/index.html#experiments): vectors, chunks, RAG, tokens, attention, quantization, database relationships, spatial projection, water balance, network and scheduling. These are clearly labeled teaching models.
