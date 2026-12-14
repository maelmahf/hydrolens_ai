---
name: hydrolens-architect
description: "Review HydroLens architecture decisions, module boundaries, database schemas and API contracts when system structure changes."
---

# hydrolens-architect

## Activation

Use when changing module boundaries, persistence models or public contracts; not for isolated styling fixes.

## Implementation

- Record consequential decisions in docs/ARCHITECTURE.md with context, alternatives and tradeoffs; preserve a modular monolith until measured needs justify services.
- Keep HTTP schemas separate from domain calculations and storage adapters. Review migration compatibility, constraints, indexes and rollback behavior before schema changes.
- Compare generated FastAPI OpenAPI with frontend request and response types; avoid hidden cross-module imports and speculative infrastructure.

## Validation

Run from the repository root unless a command changes directory. For future subsystems, first establish their real commands; absent infrastructure is not validation evidence.

```bash
python3 -m pytest backend/tests -q
cd frontend && npm run typecheck
```

## Acceptance criteria

Architecture notes match implemented behavior; schema and API changes include compatibility analysis and relevant passing tests.
