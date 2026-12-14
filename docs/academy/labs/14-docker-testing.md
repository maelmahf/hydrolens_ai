# Lab 14 — Verify deployment topology without inventing a deployment

**Current boundary:** the inspected Mac has no Docker engine. A verified standalone Compose binary previously passed schema checks; that is not a container build/start/restore. Do not install large runtimes or change the production host for an academy exercise without approval. The native app on3000/8000 remains separate from the configured Compose listener on127.0.0.1:8080.

Sources: [docker-compose.yml](../../../docker-compose.yml), [Dockerfiles/start scripts](../../../infrastructure/docker/), [NGINX](../../../infrastructure/nginx/nginx.conf), [operations guide](../../../infrastructure/README.md), [deployment diagram](../visual-atlas/infrastructure.md).

## DOCKER-01 — Read and validate the actual configuration

On an approved Docker-capable lab host:

```bash
docker --version
docker compose version
docker info --format '{{.ServerVersion}}'
docker compose config --quiet
```

| Command | Purpose / affected resource | Expected | Errors and fixes |
|---|---|---|---|
| CLI versions | Reads client metadata. | Version strings. | “not found” means install tools on the permitted lab host; do not claim runtime validation. |
| `docker info` | Contacts the selected engine context. | Server version. | Cannot connect means the client exists but engine/context is unavailable. Do not switch to an unknown remote context. |
| `config --quiet` | Parses/interpolates Compose without starting services. | Exit0. | Missing password/environment or invalid YAML; fix private config/schema. Do not print expanded config containing secrets. |

`POSTGRES_PASSWORD` is required and must be privately generated, not the sample placeholder. `OLLAMA_COMPOSE_URL` deliberately differs from native `OLLAMA_URL`. `localhost` inside a container points to that container. The default container URL uses `host.docker.internal`; native loopback-only Ollama may not accept the VM gateway connection. This must be tested, not assumed.

## DOCKER-02 — Build/start only after approving resource use

The following consumes network/disk/CPU/RAM and creates services. It has **not been executed by this document author**:

```bash
docker compose build db backend web nginx
docker compose up -d db backend web nginx
docker compose ps
docker compose logs --tail=80 backend web nginx
curl --fail http://127.0.0.1:8080/health
curl --fail http://127.0.0.1:8080/ready
```

**Prerequisites:** approved isolated engine/context, generated private credentials, adequate resources, existing models reachable by a trusted local endpoint. **Expected:** `db` accepts connections; backend migrates before Uvicorn; web serves compiled Next routes; NGINX proxies `/api/` and the frontend. **Failure:** a healthy `web` page plus API503 points toward upstream DB/model configuration. Use backend logs and `/ready`; do not mask it with fixture data.

**Database verification:** `docker compose exec -T db psql -U hydrolens -d hydrolens -c 'SELECT extname,extversion FROM pg_extension;'` should show configured extensions after initialization. Only use this inside the disposable Compose project. **Logs:** credentials/body text are not intended log fields; do not publish logs unreviewed.

## DOCKER-03 — Persistence and recovery, permission-gated

Predict what survives a restart: database rows and indexed text belong to named volumes, not a transient container filesystem. To demonstrate, upload only the synthetic academy fixture into a dedicated Compose lab, record document/chunk counts, then request approval before restarting its backend service. After approval, `docker compose restart backend` affects that lab service; GET the same synthetic document again and compare IDs/counts. Do not restart native production or the shared database.

Never use `docker compose down --volumes`, `docker volume rm`, blanket pruning or a production database reset as a teaching shortcut. The existing backup scripts create PostgreSQL dumps and restore into generated disposable databases, but their container branch must be tested before trust. Native restore evidence does not certify this path.

## CPU/GPU and metrics branches

- CPU AI is the actual `cpu-ai` profile; use `OLLAMA_COMPOSE_URL=http://ollama-cpu:11434` only within that topology. Models are not automatically downloaded by declaring the service.
- Optional Linux NVIDIA override is `infrastructure/docker/compose.gpu.yml`; schema validation cannot prove GPU utilization. Mac Metal is a different backend.
- NGINX hides `/metrics` from the host listener. The API's internal metrics are compatible text; a Prometheus example exists, but a Grafana/Prometheus runtime is not implied.
- The API's model deadline is240s; NGINX read timeout is300s, and Next's experimental proxy timeout is300000ms. These units matter when diagnosing an apparent hang.

## Debugging network hops

```mermaid
sequenceDiagram
    title DOCKER-NET — configured HTTP and database hops, not an executed run
    participant U as 1 browser :8080
    participant N as 2 nginx
    participant W as 3 web :3000
    participant B as 3 backend :8000
    participant D as 4 db :5432
    U->>N: HTTP page or /api request
    N->>W: page HTTP
    N->>B: /api HTTP + forwarded request metadata
    B->>D: PostgreSQL protocol via service DNS db
    D-->>B: rows / transaction result
    B-->>U: JSON or verified SSE through nginx
```

**Beginner explanation:** a host URL and an internal service name are different addresses. **Technical explanation:** Compose service DNS routes within its network; only NGINX's loopback port is published. Uvicorn trusts the configured proxy path; application host/origin/token limits still apply. No TLS termination is configured here; public HTTPS is a separate deployment requirement, not a feature proved by a diagram.

**Acceptance:** correctly distinguish config/client/engine/build/start/readiness/persistence/restore evidence and record every not-run step. Before executing a disruptive recovery experiment, explain the expected failure and restoration plan and obtain approval.
