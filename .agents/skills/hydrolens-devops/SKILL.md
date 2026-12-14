---
name: hydrolens-devops
description: "Implement HydroLens Docker, NGINX, GitHub Actions and operational reliability when delivery or runtime infrastructure changes."
---

# hydrolens-devops

## Activation

Use for containers, CI, reverse proxy, health checks, logging, resource limits or backup workflows; not for ordinary UI features.

## Implementation

- Pin dependencies with lockfiles, use reproducible builds and nonroot runtime users, and distinguish liveness from dependency readiness.
- Configure NGINX timeouts and request limits deliberately; forward only intended headers. Emit useful structured logs without credentials or sensitive document text.
- Keep secrets outside images and tracked files. Add resource limits based on measurement; document backup retention and test restore before claiming durability.
- Use GitHub Actions to run existing validation commands; record unavailable Docker or deployment checks rather than calling configuration tested.

## Validation

Run from the repository root unless a command changes directory. For future subsystems, first establish their real commands; absent infrastructure is not validation evidence.

```bash
docker compose config --quiet
python3 -m pytest backend/tests -q
cd frontend && npm ci && npm run typecheck && npm run build
```

## Acceptance criteria

Changed infrastructure is built and smoke-tested where available; readiness and failure behavior are observed, secrets remain untracked, and backup claims include restore evidence.
