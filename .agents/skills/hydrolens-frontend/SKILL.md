---
name: hydrolens-frontend
description: "Implement HydroLens scientific dashboards in Next.js and TypeScript, including accessible interactions and rendered browser validation."
---

# hydrolens-frontend

## Activation

Use for dashboard pages, components, navigation and browser interactions; not for mobile or API-only work.

## Implementation

- Use App Router, strict TypeScript and typed API responses. Keep scientific units, provenance and observation kind visible beside values.
- Provide loading, empty and error states, keyboard focus, semantic controls, readable contrast and responsive layouts; every visible control must work.
- Use Playwright against actual running pages at desktop and mobile widths. Verify filters, API errors and keyboard interaction; capture evidence rather than inferring appearance from source.

## Validation

Run from the repository root unless a command changes directory. For future subsystems, first establish their real commands; absent infrastructure is not validation evidence.

```bash
cd frontend && npm run typecheck && npm run build
cd frontend && npm run test:e2e
```

## Acceptance criteria

Rendered pages have no horizontal overflow or broken interactions; critical journeys and error states pass in Playwright.
