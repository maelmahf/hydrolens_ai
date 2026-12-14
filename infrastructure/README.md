# Local service topology and operations

This is an independent HydroLens research prototype, not an IWRI service. Only NGINX binds a host port, on `127.0.0.1:8080`. PostgreSQL, the API and the web server stay on the Compose network. Docker Engine is unavailable on the development Mac. The official standalone Compose v5.8.1 binary was downloaded to a temporary location and its release SHA256 verified. `config --quiet` passed for the base topology, the GPU override, and backup/CPU-AI profiles; no container build or execution is claimed. Native Ollama and PostgreSQL/pgvector success are separate from container validation.

## Start

Install Docker Engine/Compose on Linux or Docker Desktop/another supported engine on macOS. Copy `.env.example` to `.env` and replace the database password with a generated URL-safe secret. Native and Compose Ollama URLs deliberately use different variables:

- `OLLAMA_URL`: native backend, normally `http://127.0.0.1:11434`.
- `OLLAMA_COMPOSE_URL`: container backend, normally `http://host.docker.internal:11434`.

On macOS, native Ollama benefits from Apple Silicon Metal acceleration. Pull `qwen2.5:1.5b` and `embeddinggemma:300m-qat-q4_0` explicitly; do not run multiple large models on an 8 GB laptop. Ensure Ollama's listener is reachable from the Docker host gateway without exposing it to an untrusted network. A loopback-only Ollama service may not accept the VM gateway connection; native full-stack development avoids that issue.

```bash
docker compose config --quiet
docker compose up --build -d
curl --fail http://127.0.0.1:8080/ready
curl --fail http://127.0.0.1:8080/api/environment
docker compose logs --tail=100 backend nginx
```

`/health` is process liveness; `/ready` checks database access. Model availability is reported separately by `/api/infrastructure` so the application can start before model pulls finish. The backend runs Alembic migrations before serving. Uploaded/indexed data and database files use separate named volumes; `docker compose down` preserves them, while `down --volumes` destroys them.

For Linux CPU-only local AI, set `OLLAMA_COMPOSE_URL=http://ollama-cpu:11434` and run:

```bash
docker compose --profile cpu-ai up --build -d
docker compose exec ollama-cpu ollama pull qwen2.5:1.5b
docker compose exec ollama-cpu ollama pull embeddinggemma:300m-qat-q4_0
```

For an optional Linux NVIDIA configuration (not tested on this Mac):

```bash
docker compose -f docker-compose.yml -f infrastructure/docker/compose.gpu.yml config --quiet
docker compose -f docker-compose.yml -f infrastructure/docker/compose.gpu.yml up --build -d
docker compose -f docker-compose.yml -f infrastructure/docker/compose.gpu.yml exec ollama-gpu ollama pull qwen2.5:1.5b
docker compose -f docker-compose.yml -f infrastructure/docker/compose.gpu.yml exec ollama-gpu ollama pull embeddinggemma:300m-qat-q4_0
```

This requires NVIDIA Container Toolkit and an actual NVIDIA GPU. CPU/memory limits are initial safeguards, not measured optimums. The base image manifests were pinned to registry digests; pgvector source is pinned to the official v1.0.0 commit. Debian extension packages resolve current compatible packages during build, so OS packages are not a byte-for-byte snapshot lock. Refresh image digests and dependency locks deliberately and revalidate.

The container Ollama services explicitly set `OLLAMA_NO_CLOUD=1`. For native Ollama, set that variable on the server process when starting it; exporting it only in a client terminal does not reconfigure an already-running daemon. The embedding default is the explicitly quantized `embeddinggemma:300m-qat-q4_0` tag rather than the unqualified model tag.

The web builder copies its MapLibre worker-generation script before `npm ci`; its postinstall creates a same-origin public module worker from the pinned dependency. CI runs PostgreSQL vector/full-text integration inside the backend container using the container's configured database URL without echoing the DSN. That test creates and drops a disposable schema only. The workflow configuration is implemented; execution in GitHub Actions is not claimed from local Compose validation.

## NGINX and access

NGINX runs unprivileged, limits API traffic and upload body sizes, disables proxy buffering for streaming, and writes request metadata without query strings or content. The API port is not published. Do not expose this local HTTP configuration publicly without TLS, authentication and a deployment review. If `API_TOKEN` is enabled, clients must send the `X-API-Key` header; never compile a secret into frontend JavaScript. `/metrics` is intentionally hidden from the host listener and is available inside the Compose network for a separately provisioned Prometheus instance using `infrastructure/monitoring/prometheus.yml`.

## Backup and restore

Manual database backup:

```bash
scripts/backup.sh backups
scripts/backup-verify.sh backups/database-YYYYMMDDTHHMMSSZ.dump
```

The verification script restores into a uniquely named disposable database, lists restored public tables and drops only that database. It never overwrites the active HydroLens database. This checks PostgreSQL restore mechanics, not all application semantics or document-file completeness.

An optional daily backup sidecar writes database dumps plus a read-only research-volume archive to a named `backup_data` volume, with configurable retention (default 7 days):

```bash
docker compose --profile backup up -d backup
docker compose cp backup:/backups ./backups-export
```

Test restore before trusting backups. A `pg_dump` snapshot is transactionally consistent; the separate research archive is not atomic with it. Stop ingestion/writes for a consistent cross-store snapshot, or add an application-coordinated snapshot strategy. Keep copies off the machine and encrypt sensitive research data according to its access policy. Sidecar schedules and restore have not been established merely by shell syntax checks.

## Source documentation

- [Docker GPU reservations](https://docs.docker.com/compose/how-tos/gpu-support/)
- [Official Ollama Docker instructions](https://docs.ollama.com/docker)
- [PostgreSQL supported versions](https://www.postgresql.org/support/versioning/)
- [pgvector build and PostgreSQL compatibility](https://github.com/pgvector/pgvector)


### Native PostgreSQL restore check

For an already authorized native PostgreSQL database, use matching server/client major versions. The development Mac has PostgreSQL15 plus a newer independent libpq client; the explicit binary directory avoids incompatible restore-session settings:

```bash
PG_BIN_DIR=/opt/homebrew/opt/postgresql@15/bin PGDATABASE=hydrolens_ai \
  .venv/bin/python scripts/verify_native_backup.py
```

The script dumps the selected database, restores into a generated temporary database, compares document/chunk counts and Alembic revision, and drops only that temporary database. A native pass does not certify the Docker backup sidecar.
