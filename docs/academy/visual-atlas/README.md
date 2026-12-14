# HydroLens visual atlas

An execution atlas for the actual repository, inspected December 14, 2026. Start with the current system and a single request; only then move to model internals, indexing and future integrations. This is an independent teaching resource, not an official IWRI or UM6P product.

## Visual language

| Color | Meaning |
|---|---|
| Blue `#2563eb` | Frontend/browser |
| Green `#15803d` | Backend/domain logic |
| Orange `#d97706` | Database/storage |
| Purple `#7c3aed` | AI/model computation |
| Cyan `#0891b2` | Scientific/geographic data |
| Gray `#64748b` | Infrastructure/runtime |
| Red `#dc2626` | Errors, limits and trust boundaries |

Flow arrows name the moving data and protocols where they cross processes. Numbers are an execution/read order, not latency or importance. ER/class/state diagrams use their own relationship semantics; numbered explanations below them supply the execution trace.

**Implemented** means code exists and the diagram follows it; it is not a fresh test pass. **Configured** means a configuration exists but runtime evidence must be checked. **Conceptual** teaches a mechanism without claiming a corresponding custom implementation. **Future** is an architecture boundary with no current feature claim. The live test report distinguishes executed, failed, skipped and unavailable checks.

## Read in this order

1. [System architecture: follow the evidence](system-architecture.md)
2. [Frontend architecture: state becomes a scientific view](frontend-architecture.md)
3. [Backend architecture: validate, coordinate, release](backend-architecture.md)
4. [Database architecture: identity, evidence and indexes](database-architecture.md)
5. [Network architecture: ports are not interchangeable](network-architecture.md)
6. [AI architecture: learned weights, local inference, source evidence](ai-architecture.md)
7. [RAG workflows: PDF bytes to auditable answer](rag-workflows.md)
8. [Embeddings: geometry is a ranking tool, not a truth detector](embeddings.md)
9. [Transformer fundamentals: from tokens to a next-token distribution](transformer.md)
10. [Quantization and inference resources: count bytes before choosing a model](quantization.md)
11. [GIS: coordinates, pixels and spatial meaning](gis.md)
12. [Hydrogeology: storage, flow and the limits of a dashboard](hydrogeology.md)
13. [Scientific simulation: close a transparent water balance](scientific-simulation.md)
14. [Infrastructure: startup, containers, delivery and future clients](infrastructure.md)
15. [HPC and SLURM: an allocation is not a completed computation](hpc.md)
16. [Security: data must not become authority](security.md)

## How to use a diagram

1. Name the input data and its provenance.
2. Point to the process that owns each box.
3. Follow one numbered arrow and name its protocol/representation.
4. Open the linked source function and find the actual validation or transformation.
5. Predict a failure at that arrow, then use the isolated lab to observe it.
6. Explain what successful output does **not** prove.

Do not infer unimplemented services from conceptual diagrams. Native PostgreSQL/pgvector and the local model pipeline are distinct from configured Docker/PostGIS and future mobile/Drupal/cluster execution. No actual station coordinates or private records are invented here.

`coverage.json` maps requested concepts to chapters and headings for the static website. Mermaid source remains readable even when a Markdown renderer cannot draw diagrams. Mermaid rendering/parsing status is recorded in `validation.json`; a syntax check is not a proof of architectural truth.

## Validate this atlas

From the repository root, run `node docs/academy/visual-atlas/validate.mjs`. It uses the existing frontend Playwright installation and cached Chromium, loads pinned Mermaid 11.12.2 from a CDN, parses and renders every atlas and laboratory diagram, checks relative files and coverage headings, and writes `validation.json`, local SVGs in `diagrams/`, and the `diagrams.json` asset manifest with separate atlas/lab counts. The saved SVGs render offline and include accessible labels and viewBox attributes. A network/CDN failure is a validation blocker rather than a successful check. Shared `TEST_REPORT.md` links are reported separately while the academy report is being assembled.
