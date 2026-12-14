---
name: hydrolens-qa
description: "Validate HydroLens changes with unit, API integration and Playwright journeys and investigate regressions before claiming completion."
---

# hydrolens-qa

## Activation

Use when testing changed behavior, debugging regressions or verifying completion; run relevant layers rather than unrelated full infrastructure checks.

## Implementation

- Reproduce regressions with a failing test, then verify the fix at the behavior boundary. Cover invalid inputs, empty results and unavailable services.
- Use Playwright with running frontend and backend for real user journeys, responsive layouts and keyboard access; do not replace browser evidence with source inspection.
- Report exact commands, counts, outcomes and environment limitations; distinguish passed, failed, skipped and not run. Never claim completion from test files merely existing.

## Validation

Run from the repository root unless a command changes directory. For future subsystems, first establish their real commands; absent infrastructure is not validation evidence.

```bash
python3 -m pytest backend/tests -q
cd frontend && npm run typecheck && npm run test:e2e
```

## Acceptance criteria

Relevant tests actually pass and critical journeys have browser evidence; unresolved failures and untested environments are explicitly reported.
