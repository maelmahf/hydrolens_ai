---
name: hydrolens-backend
description: "Implement HydroLens FastAPI endpoints, typed contracts, async persistence and API integration tests when backend behavior changes."
---

# hydrolens-backend

## Activation

Use for FastAPI routes, request validation, service logic or persistence; not for dashboard styling.

## Implementation

- Separate routers, domain services and persistence; use Pydantic models with bounds, explicit units and predictable HTTP errors.
- Use async database drivers and bounded queries when adding persistence; never block the event loop with synchronous database calls. Add reviewed migrations instead of runtime schema mutation.
- Test endpoints through HTTP with valid, invalid and empty inputs and dependency failure cases; preserve contract consistency with clients.

## Validation

Run from the repository root unless a command changes directory. For future subsystems, first establish their real commands; absent infrastructure is not validation evidence.

```bash
python3 -m pytest backend/tests -q
python3 -m compileall -q backend/app
```

## Acceptance criteria

API contracts and documented status codes match HTTP tests; persisted changes include migration and async integration evidence.
