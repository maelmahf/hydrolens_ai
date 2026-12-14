# Network architecture: ports are not interchangeable

Native topology is implemented; Compose topology is configuration-validated and runtime-dependent.

The atlas teaches execution and boundaries; it does not replace current run evidence in [TEST_REPORT.md](../TEST_REPORT.md). Colors follow the [atlas legend](README.md#visual-language).

## Native browser-to-database path

**Status:** Implemented native layout.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 B["1. Browser"]:::front -->|"HTTP 127.0.0.1:3000"| W["Next.js server"]:::front
 W -->|"2. /api rewrite HTTP 127.0.0.1:8000"| A["FastAPI"]:::back
 A -->|"3a. asyncpg / PostgreSQL wire protocol :5432"| P[("Dedicated PostgreSQL database")]:::store
 A -->|"3b. HTTP 127.0.0.1:11434"| O["Native Ollama / Metal"]:::ai
 B -->|"4. optional HTTPS raster tiles"| T["OpenStreetMap"]:::sci

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** The page port, API port, database port and model port belong to different processes. An HTTP request to a PostgreSQL port cannot test the database protocol.

**Technical view.** The browser uses same-origin /api URLs; Next performs the proxy hop. DATABASE_URL belongs on the server, never in browser code. Loopback binding narrows exposure but is not multi-user authorization. Lab instances need their own ports and database so an exercise does not stop this running stack.

**Trace the numbered steps:**

1. Open the browser Network tab.
2. Identify which server owns the URL.
3. Follow the rewrite to FastAPI.
4. Use psql for PostgreSQL and HTTP for Ollama, not the other way around.

**Actual source boundary:** [frontend/next.config.ts](../../../frontend/next.config.ts); [backend/app/settings.py](../../../backend/app/settings.py); [backend/app/main.py](../../../backend/app/main.py).

## Compose DNS is not the host loopback interface

**Status:** Configured, not a claim of container execution.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 B["1. Host browser"]:::front -->|"HTTP 127.0.0.1:8080"| N["NGINX container"]:::infra
 N -->|"2a. / route HTTP web:3000"| W["web container"]:::front
 N -->|"2b. /api route HTTP backend:8000"| A["backend container"]:::back
 A -->|"3. PostgreSQL db:5432"| D[("db container")]:::store
 A -->|"4a. host.docker.internal:11434"| O["Native host Ollama"]:::ai
 A -.->|"4b. optional Linux profile HTTP ollama-cpu:11434"| C["CPU model container"]:::ai
 X["127.0.0.1 inside a container means that container"]:::danger -.-> A

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** Container names are network addresses inside Compose. localhost inside the API container does not point to the Mac model server.

**Technical view.** Only NGINX publishes a host port. Compose gives db, backend and web service-name DNS. OLLAMA_COMPOSE_URL differs from native OLLAMA_URL. A host-loopback-only service may not accept a VM gateway connection; do not solve that by exposing Ollama to an untrusted network.

**Trace the numbered steps:**

1. Read service names in Compose.
2. Resolve the URL from the calling process perspective.
3. Test readiness independently of model availability.
4. Inspect the proxy error before blaming application routing.

**Actual source boundary:** [docker-compose.yml](../../../docker-compose.yml); [infrastructure/nginx/nginx.conf](../../../infrastructure/nginx/nginx.conf); [infrastructure/README.md](../../../infrastructure/README.md).


## Predict before testing

Draw the smallest failing arrow in this chapter. What observable response, row or log would distinguish that failure from a neighboring component failure? Write your prediction before opening the linked lab.
