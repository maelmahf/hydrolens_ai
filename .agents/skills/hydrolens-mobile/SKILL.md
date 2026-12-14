---
name: hydrolens-mobile
description: "Implement HydroLens React Native and Expo offline storage and synchronization when the mobile client is in scope."
---

# hydrolens-mobile

## Activation

Use for Expo/React Native screens, SQLite persistence or mobile synchronization; not for Next.js web work.

## Implementation

- Use typed API contracts and versioned SQLite migrations. Persist queued mutations with stable idempotency keys and transactionally update local state.
- Define a conflict policy per entity using server versions; make conflicts visible instead of silently losing changes. Retry transient failures with bounded exponential backoff and jitter.
- Test airplane mode, reconnect, restart with queued writes, duplicate requests, expired auth and concurrent changes. Protect local sensitive data and avoid claiming simulator results prove physical-device behavior.

## Validation

Run from the repository root unless a command changes directory. For future subsystems, first establish their real commands; absent infrastructure is not validation evidence.

```bash
cd mobile && npx tsc --noEmit
cd mobile && npm test -- --runInBand
```

## Acceptance criteria

These commands apply only after mobile is implemented and has matching scripts. Offline persistence and reconnect/conflict journeys require actual device or emulator evidence; missing mobile code is not a pass.
