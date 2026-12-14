---
name: hydrolens-demo
description: "Prepare a reproducible HydroLens interview demonstration, architecture explanation and honest capability walkthrough when demo preparation is requested."
---

# hydrolens-demo

## Activation

Use for interview walkthroughs, demonstration fixtures, architecture explanations and technical Q&A; not for implementing unrelated features.

## Implementation

- Keep demo data deterministic and explicitly synthetic; document startup, reset and expected outputs without external paid services or undeclared dependencies.
- Run every showcased journey on the demonstration environment and record evidence; omit or explicitly label features that are planned or unavailable.
- Maintain architecture documentation and explain tradeoffs, scientific limitations, failure modes and likely interview questions using implemented code as evidence.

## Validation

Run from the repository root unless a command changes directory. For future subsystems, first establish their real commands; absent infrastructure is not validation evidence.

```bash
python3 -m pytest backend/tests -q
cd frontend && npm run test:e2e
```

## Acceptance criteria

A fresh setup can reproduce the walkthrough; each showcased feature is verified and architecture/Q&A clearly separate implemented capabilities from future work.
