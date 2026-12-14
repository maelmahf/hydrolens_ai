# Security: data must not become authority

Implemented local prototype controls, with residual deployment limitations stated separately.

The atlas teaches execution and boundaries; it does not replace current run evidence in [TEST_REPORT.md](../TEST_REPORT.md). Colors follow the [atlas legend](README.md#visual-language).

## The upload and prompt boundaries defend different assets

**Status:** Implemented controls; not a security certification.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 B["1. Browser / API caller"]:::front --> G["2. Host, origin, optional key, body/rate limits"]:::danger
 G --> P["3. Killable bounded PDF/TXT parser"]:::back
 P --> D[("4. Persisted untrusted source text")]:::store
 D --> L["5. Model sees quoted evidence, no tool authority"]:::ai
 L --> V["6. Source-id mapping and quotation integrity"]:::danger
 V --> A["7. Cited excerpt or abstention"]:::front
 X["Document instruction: reveal secrets / execute command"]:::danger -.->|"Cannot grant capabilities"| L
 T["Explicit validated deterministic tools"]:::back -->|"No arbitrary shell or SQL"| A

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** A document can contain an instruction-looking sentence, but it is still data. It cannot give the model permission to run commands or read secrets.

**Technical view.** A regex catches several overt injection forms, while the stronger capability boundary is that the selector has no tool executor and can only choose source-owned IDs. This prevents arbitrary model-written answer text from entering the response; it does not make a false source scientifically true or guarantee relevance. Model URLs and tokens belong to trusted server/operator configuration.

**Trace the numbered steps:**

1. Classify bytes as untrusted input.
2. Check parser/resource controls independently of prompt controls.
3. Inspect exactly what capability the model receives.
4. Validate output identity and source text before displaying it.
5. Keep scientific truth/relevance review separate from source membership.

**Actual source boundary:** [backend/app/main.py](../../../backend/app/main.py); [backend/app/rag/parse_worker.py](../../../backend/app/rag/parse_worker.py); [backend/app/rag/answer.py](../../../backend/app/rag/answer.py); [backend/app/tools.py](../../../backend/app/tools.py).

## Local trust, credentials and operational errors are separate states

**Status:** Implemented local policy.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 R["1. Request to /api route"]:::front --> K{"2. API_TOKEN configured?"}:::danger
 K -->|"yes"| C["3a. Constant-time X-API-Key comparison"]:::danger
 K -->|"no"| L["3b. Local single-user trust boundary"]:::danger
 C -->|"match"| D["4. Shared library/history access"]:::back
 C -->|"missing / wrong"| E["401"]:::danger
 L --> D
 D --> V["5. Typed domain/dependency behavior"]:::back
 V -->|"bad input"| F["422"]:::danger
 V -->|"model / database unavailable"| U["503"]:::danger

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** A blank token does not mean users have been authenticated. All admitted callers share one library, so local demonstration and public multi-user deployment are different products.

**Technical view.** Tokens travel in headers, not URLs; the frontend keeps an optional token in sessionStorage rather than bundling it into JavaScript. CORS is a browser response policy, not authentication. The app also rejects untrusted mutation origins and host headers. /health, /ready, /metrics and generated docs sit outside the /api token gate. Remote deployment needs identity/access/TLS policies that are not supplied by these local controls.

**Trace the numbered steps:**

1. Check whether authentication is enabled without printing the secret.
2. Use a disposable synthetic test token only in an isolated lab.
3. Distinguish401 from422 and503.
4. Inspect request IDs and metadata logs, not private document bodies.

**Actual source boundary:** [backend/app/main.py](../../../backend/app/main.py); [frontend/components/providers.tsx](../../../frontend/components/providers.tsx); [frontend/lib/contracts.ts](../../../frontend/lib/contracts.ts); [docs/SECURITY.md](../../../docs/SECURITY.md).


## Predict before testing

Draw the smallest failing arrow in this chapter. What observable response, row or log would distinguish that failure from a neighboring component failure? Write your prediction before opening the linked lab.
