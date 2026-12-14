# Security boundary and residual risks

HydroLens is an independent, local, single-user research prototype. This document describes controls present in code, not a production security certification. The test suite checks selected controls with isolated fixtures; real model quality, deployment and load results must be recorded separately.

## Trust model

The intended operator is trusted and accesses a loopback-bound frontend/API. When `API_TOKEN` is set, `/api/` requests require a shared `X-API-Key`, compared with `hmac.compare_digest`. When blank, no API authentication is performed. The environment setting is **API_TOKEN**, not API_KEY; the header name is **X-API-Key**. This is not bearer/OAuth identity, user enrollment, tenant isolation or role-based authorization.

All admitted callers share the same document library, imported datasets and conversation history. Do not expose the service to an untrusted network or upload private research records without adding identity, access control, TLS, retention and an operating policy. `/health`, `/ready`, `/metrics` and generated API documentation are outside the token gate. The Compose NGINX listener is bound to loopback and blocks `/metrics`; direct backend exposure would still expose that endpoint. Sources: [`main.py`](../backend/app/main.py), [`settings.py`](../backend/app/settings.py), [`docker-compose.yml`](../docker-compose.yml), [`NGINX configuration`](../infrastructure/nginx/nginx.conf).

## Implemented controls

| Boundary | Control and scope |
|---|---|
| API input | Pydantic bounds/date/type validation; question and tool schemas forbid extra fields; unknown tool names rejected. POST bodies bounded before route parsing. |
| Request pressure | Per-process/IP rolling POST limiter: 60/minute; at most 256 IP queues retained. NGINX has a separate request limiter in its supplied configuration. Neither is a distributed quota system. |
| Uploads | PDF/TXT allowlist, PDF signature check, encrypted-PDF rejection, UTF-8/null-byte validation, 8 MiB file cap, 80-page/250k-character/200-chunk bounds and extraction timeout. Basenames sanitized; no user filename is used to construct a writable filesystem path. |
| Data persistence | Async SQLAlchemy query construction and fixed queries; no public SQL execution route. SHA-256 document deduplication and transactional commit after successful embedding. Async database-session boundary. |
| Environmental imports | Fixed CSV schema, finite values, coordinate bounds, unique dates, nonnegative precipitation, temperature bounds and row/size limits. Bundled NASA response is hash-checked against retained provenance before normalization. |
| Cross-origin browser requests | Explicit loopback-origin allowlist, restricted methods/headers and no credentials. State-changing browser requests from other origins are rejected before parsing; host headers are also restricted. CORS is not a substitute for authentication. |
| Errors/logging | Database errors mapped to generic `503`; model-unavailable responses avoid cloud fallback. Structured request logs omit bodies, uploaded text and secrets. Request IDs aid debugging. `nosniff` is set on normal responses. |
| Configuration | Secrets supplied through environment, with `.env` ignored by Git. Compose does not publish database or Ollama service ports by default. Sample credentials are examples requiring replacement. |

Sources: [`main.py`](../backend/app/main.py), [`research_api.py`](../backend/app/research_api.py), [`rag/ingest.py`](../backend/app/rag/ingest.py), [`db.py`](../backend/app/db.py), [`environment.py`](../backend/app/environment.py), [`.gitignore`](../.gitignore).

## RAG and document prompt injection

Uploaded text is evidence, never authority. The selector system message explicitly treats retrieved passages as untrusted. Documents cannot change system instructions, request server tools, open URLs, execute commands or supply new citation identities. A fixed regex filters several overt injection patterns in questions and retrieved chunks. This is a heuristic, not a comprehensive malicious-content detector.

The local model selects one request-local passage identifier through a constrained JSON schema. The backend maps it to an actual retrieved database row and supplies the unchanged source excerpt itself, rechecking it against persisted text and unsafe-pattern checks. Model-written prose or quotations are never used as answer text. Titles/pages/DOIs/URLs are filled from stored document metadata rather than invented by the model. Failure to validate yields abstention. These controls prevent accepted arbitrary citation IDs/quotes; they do **not** prove scientific correctness, relevance, complete coverage or immunity to subtle persuasion. A misleading source can still contain a verbatim false claim.

`POST /api/tools` dispatches only seven named backend operations with validated inputs. It never dispatches arbitrary SQL, Python or shell commands. The chat pipeline has no tool-execution authority and does not automatically invoke these tools. Documents/model outputs therefore cannot authorize tool calls. Numerical computations belong in deterministic tools, not model arithmetic. Sources: [`rag/answer.py`](../backend/app/rag/answer.py), [`rag/retrieval.py`](../backend/app/rag/retrieval.py), [`tools.py`](../backend/app/tools.py).

## Privacy and metadata

Generation and embeddings use the configured local Ollama endpoint with no external-AI fallback. Operators can override `OLLAMA_URL`; ensure it remains a trusted local host. Upload text and questions are persisted in the research database. There is no automatic retention/deletion policy, per-user isolation, encryption-at-rest guarantee or audit-grade access trail. Backup files may also contain research text/history and require private access and an appropriate retention policy.

User-supplied title, DOI, URL, license and CSV data-kind declarations are **not independently verified**. PDF embedded title/author metadata is explicitly marked unverified; embedded metadata can lie. A source URL is attribution data, not evidence of publisher approval. No remote URL fetch occurs during document ingestion. Keep verified bundled-paper provenance separate from arbitrary user uploads.

The server stores normalized chunks and metadata, not an original-file download. Passage access is available to any admitted API caller through `/api/documents/{id}/chunks`; absence of a public file path is not document-level authorization.

## Residual risks and deployment requirements

- PDF parsing now runs in a separate subprocess, is killed on a 20-second deadline and has a Linux 768 MiB address-space ceiling. Parser admission waits at most 5 seconds; four active POST slots bound buffering and expensive requests. This is resource isolation, not a malware sandbox; macOS has no equivalent enforced per-parser address-space ceiling here. Keep containers and parser libraries patched before considering untrusted public uploads.
- Rate limits are in-memory per process and use connection client IP; reverse proxies and multiple workers affect their meaning. Early rejects are not part of normal instrumentation. Add trusted-proxy handling and shared quotas for remote operation.
- Models have a 15-second admission deadline and 240-second overall execution deadline, are serialized within the application process, and unloaded after final calls, but other API processes or native Ollama clients can bypass that lock and compete for RAM. Bind/protect Ollama separately; do not expose its native API to the internet.
- No production identity, TLS termination/certification, CSRF/session model, organization ACLs, hardened content-security policy, full dependency-security attestation or penetration test is claimed.
- There is no quarantine workflow or human verification gate for scientific assertions. License and source verification remain operator responsibilities.
- Supplied Docker, backup, CI and NGINX configuration must be evaluated against actual execution evidence. Configuration presence alone does not prove restore, deployment or isolation works.

## Repeatable checks

From the repository root in the documented virtual environment:

```bash
.venv/bin/python -m pytest backend/tests -q
.venv/bin/python -m pip check
cd frontend && npm audit --omit=dev
```

Selected tests in [`backend/tests/test_research.py`](../backend/tests/test_research.py) exercise malformed uploads, page preservation, failed embeddings without partial persistence, forged citations, overt injection, tool allowlist, token gate, rate limit and oversized bodies. Several inference tests intentionally replace local models with deterministic fixtures, so passing them is not an actual groundedness or adversarial-model evaluation. Current run counts/results belong in PROGRESS.md and AI_EVALUATION.md. Dependency scanners report only known advisories at their execution time.
