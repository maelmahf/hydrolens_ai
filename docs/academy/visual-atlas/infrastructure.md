# Infrastructure: startup, containers, delivery and future clients

Native startup is implemented; Docker/NGINX/CI configuration exists, while container execution and remote CI results require separate evidence.

The atlas teaches execution and boundaries; it does not replace current run evidence in [TEST_REPORT.md](../TEST_REPORT.md). Colors follow the [atlas legend](README.md#visual-language).

## Startup and shutdown preserve different kinds of state

**Status:** Implemented native lifecycle; run commands are in the startup lab.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 E["1. Private environment configuration"]:::infra --> M["2. Alembic migration"]:::store
 M --> A["3. API process and readiness check"]:::back
 O["3. Native Ollama and installed models"]:::ai --> R["4. Model status independent of DB readiness"]:::back
 A --> W["5. Next.js page server"]:::front
 W --> U["6. Browser scientific journeys"]:::front
 U --> S["7. Graceful stop of only the owned development process"]:::infra
 S --> D[("8. Database/source files remain persisted")]:::store
 X["Deleting volumes is not ordinary shutdown"]:::danger -.-> D

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** Installing software, migrating a database and starting a server are separate steps. Readiness can succeed before a model is downloaded.

**Technical view.** The server does not create tables at startup; native commands run Alembic explicitly, while the container start script runs it before Uvicorn. /health is process liveness and /ready queries the documents table. Model availability is reported separately. A normal stop ends owned processes and closes sessions; it must not delete user data or other services.

**Trace the numbered steps:**

1. Inspect configuration without printing secrets.
2. Migrate the dedicated database.
3. Verify API readiness and model status separately.
4. Start the frontend and a browser request.
5. Stop only the process you own, then verify persisted records on restart.

**Actual source boundary:** [backend/migrations/env.py](../../../backend/migrations/env.py); [infrastructure/docker/start-backend.sh](../../../infrastructure/docker/start-backend.sh); [backend/app/main.py](../../../backend/app/main.py); [README.md](../../../README.md).

## An image is a recipe snapshot; a container is a running instance

**Status:** Configured Docker architecture, not observed container runtime.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 S["1. Source + dependency locks + Dockerfile"]:::infra --> B["2. Build image layers"]:::infra
 B --> I["3. Versioned image"]:::infra
 I --> C["4. Start container: process + writable layer"]:::infra
 V[("Named volume: persistent database/research data")]:::store --> C
 C --> N["5. Compose network service names"]:::infra
 N --> P["6. NGINX routes web/API traffic"]:::infra
 R["Container removal does not automatically remove a named volume"]:::danger -.-> V

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** The image describes what can run. The container is a running instance, and the volume holds data that should survive replacing that instance.

**Technical view.** The Compose file publishes only NGINX on loopback 8080. Backend, web and db are separate services; CPU-AI and backup services are optional profiles. Image digests and dependency locks improve repeatability, but compatible OS package resolution is not a byte-for-byte snapshot. Container limits are initial safeguards, not measured optimal settings.

**Trace the numbered steps:**

1. Identify build input and base-image digest.
2. Separate image content from writable container state.
3. Inspect volume mounts before replacing a container.
4. Follow service-name DNS and reverse-proxy routing.

**Actual source boundary:** [docker-compose.yml](../../../docker-compose.yml); [infrastructure/docker/backend.Dockerfile](../../../infrastructure/docker/backend.Dockerfile); [infrastructure/docker/web.Dockerfile](../../../infrastructure/docker/web.Dockerfile); [infrastructure/nginx/nginx.conf](../../../infrastructure/nginx/nginx.conf).

## HTTP, HTTPS and a CI pipeline solve different problems

**Status:** Configured HTTP proxy/CI; TLS deployment and Git history are conceptual.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 G["1. Feature branch commit"]:::infra --> PR["2. Pull request / push event"]:::infra
 PR --> CI["3. CI: tests, types, build, audits"]:::infra
 CI --> E["4. Evidence/artifact or failure"]:::back
 B["Browser"]:::front -->|"Conceptual TLS handshake + encrypted HTTPS"| T["TLS termination boundary"]:::infra
 T -->|"Configured internal HTTP"| N["NGINX route"]:::infra
 N --> A["FastAPI or Next.js"]:::back
 X["A passing workflow file is not a deployed service"]:::danger -.-> E

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** A Git branch organizes changes, CI tests a revision, and TLS protects traffic in transit. None of these automatically proves the others happened.

**Technical view.** The repository has a GitHub Actions workflow with read-only repository permissions and pinned action commits. It defines unit/integration/browser/build/advisory and Compose checks; a file existing is not a remote run. The supplied local NGINX service uses HTTP, not a configured certificate workflow. Never describe the current loopback demo as a public HTTPS deployment.

**Trace the numbered steps:**

1. Inspect the branch/diff before a commit.
2. Read workflow triggers and required tools.
3. Distinguish configured jobs from recorded execution.
4. Identify where TLS would terminate before exposing a service beyond the local machine.

**Actual source boundary:** [.github/workflows/ci.yml](../../../.github/workflows/ci.yml); [infrastructure/nginx/nginx.conf](../../../infrastructure/nginx/nginx.conf); [docs/PROGRESS.md](../../../docs/PROGRESS.md).

## Future offline mobile and headless Drupal are separate boundaries

**Status:** Future conceptual architecture, not implemented features.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 F["1a. Field user / GPS / camera"]:::front --> Q[("2a. Device SQLite queue + idempotency key")]:::store
 Q -->|"3a. Authenticated HTTPS when online"| A["Future sync API and conflict policy"]:::back
 A -->|"4a. Version/ack or explicit conflict"| Q
 D["1b. Research editor"]:::front --> C["2b. Drupal approved multilingual content"]:::infra
 C -->|"3b. JSON:API over HTTPS"| W["4b. Research portal"]:::front
 X["Neither pipeline exists in the current routes"]:::danger -.-> A
 X -.-> C

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** Offline collection needs a durable queue and conflict rules, not just a disconnected form. A headless CMS separates content editing from the frontend that reads approved content.

**Technical view.** A future mobile workflow needs SQLite migrations, retry/backoff, idempotent submissions and per-record versions. A future Drupal workflow needs content types, publication permissions and multilingual fields before exposing JSON:API. These boxes are not current endpoints and should never appear as working demo claims.

**Trace the numbered steps:**

1. Separate device storage from server storage.
2. Define acknowledgement/idempotency and conflict behavior.
3. Separate editorial approval from public API access.
4. Compare the diagram with actual route lists before asserting implementation.

**Actual source boundary:** [docs/ROADMAP.md](../../../docs/ROADMAP.md); [docs/IMPLEMENTATION_PLAN.md](../../../docs/IMPLEMENTATION_PLAN.md); [.agents/skills/hydrolens-mobile/SKILL.md](../../../.agents/skills/hydrolens-mobile/SKILL.md).


## Predict before testing

Draw the smallest failing arrow in this chapter. What observable response, row or log would distinguish that failure from a neighboring component failure? Write your prediction before opening the linked lab.
