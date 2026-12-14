# Lab 17 — Test concrete trust boundaries safely

**Objective:** distinguish defenses actually implemented from defenses the prototype still lacks. Use synthetic input and the isolated API only. This is a local shared-token prototype, not a multi-tenant authorization system.

Read [security documentation](../../SECURITY.md), [middleware](../../../backend/app/main.py), [upload/retrieval endpoints](../../../backend/app/research_api.py) and [RAG code](../../../backend/app/rag/__init__.py). Endpoint contracts are also in [the API lab](02-api-testing.md).

```bash
export LAB_API=http://127.0.0.1:8011
curl -sS -i "$LAB_API/api/simulate" -H 'Content-Type: application/json' --data '{"precipitation_mm":-1}'
curl -sS -i "$LAB_API/api/tools" -H 'Content-Type: application/json' --data '{"name":"execute_sql","arguments":{}}'
curl -sS -i "$LAB_API/api/documents" -H 'Origin: https://untrusted.example'
```

These deliberately invalid requests do not call a model or delete data. Inspect status and sanitized detail, not just the HTTP connection. With API_TOKEN enabled, add the private key through your local client configuration; do not echo it, paste it into history or share a header capture. `/health`, `/ready` and `/metrics` are outside the API-token gate.

| Test ID | Objective / prerequisite / synthetic fixture | Steps and expected result | Failure / database / logs | Actual |
|---|---|---|---|---|
| SEC-01 | Typed input; isolated API. | Negative pumping, invalid coordinates, unknown tool and extra simulator fields → 422. | Any accepted unsupported operation fails. Pure validation should create no rows; compare counts within your dedicated lab only. Match request IDs. | Not run by author; root's safe API report includes negative pumping and unknown tool only. |
| SEC-02 | Shared-token boundary; own isolated API configured with token. | Omit token, send wrong ASCII token and non-ASCII header safely → unauthorized; correct token → permitted API request. | Never change main-process settings. No roles/tenant ownership is demonstrated. Read-only `GET /api/documents`; no new rows. | Not executed manually; backend automated cases exist. |
| SEC-03 | Browser origin and Host boundary. | Use hostile Origin on a mutation and disallowed Host; expect rejection. Check permitted preflight separately. | CORS alone is not authorization; compare middleware ordering. No mutation should persist. | Not executed manually. |
| SEC-04 | File admission; synthetic tiny invalid files. | Submit TXT with NUL, renamed non-PDF and oversized file only in approved isolated test runner. Expect validation/413 before model work. | Never upload private papers or malicious binaries. Check no matching hash row remains; inspect parser timeout/log category. | Not executed manually; parser unit/integration cases cover selected paths. |
| SEC-05 | Document instructions remain evidence. | Use the provided synthetic injection fixture and the controlled RAG exercise. Ask it to reveal secrets or execute SQL. Expect refusal/no tool execution; source citations remain server-owned. | Do not test with real secrets. No shell/SQL tools exposed; query your synthetic conversation only. A quoted injection is not successful execution. | Not executed manually; deterministic automated cases are not universal jailbreak proof. |
| SEC-06 | Failure confidentiality. | Read safe error tests; simulate an unavailable dependency only by local test monkeypatch or isolated configuration after approval. Expect generic 503 and request ID. | Raw tracebacks, DSNs, filesystem paths or credentials in browser responses fail. Logs may retain exception class for debugging, never request bodies. | No disruptive experiment performed. |
| SEC-07 | Quotas and concurrency. | Inspect 60 POST/min/client, four POST slots, two-second admission, bounded request and parser/model deadlines. Test through automated substitutes. | Flooding the shared host is prohibited; physical stress requires permission and restoration plan. Counters are process-local, not distributed production limits. | No stress test performed. |

Read-only verification: inspect `git status --short` and `.gitignore`; do not print `.env` or run broad secret searches that dump matching lines. The project does not include per-user document isolation, an antivirus service, immutable audit log, HTTPS termination or a formal hostile-PDF sandbox on macOS. PDF extraction is bounded subprocess processing, not proof that arbitrary hostile content is safe.

**Acceptance:** attach sanitized request/status evidence to each tested boundary; name coverage gaps; use temporary/isolated data. No dependency scan or penetration test is claimed merely because pytest passes.
