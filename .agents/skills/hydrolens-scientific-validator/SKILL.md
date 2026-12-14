---
name: hydrolens-scientific-validator
description: "Validate HydroLens scientific claims, datasets, equations, units and deterministic numerical outputs when scientific evidence or calculations change."
---

# hydrolens-scientific-validator

## Activation

Use for scientific claims, calculations, interpretation and dataset validation; not for purely cosmetic changes.

## Implementation

- Verify publication identifiers and dataset provenance against original sources; label unverified claims and never invent citations.
- Check dimensions, unit conversions, domain validity, missingness and rounding. Distinguish observations, estimates, simulations and synthetic fixtures at every output boundary.
- Validate numerical results with independently calculated deterministic examples and tolerance justified by precision; document assumptions, uncertainty and limits. Do not infer safety or regulatory compliance from demo values.

## Validation

Run from the repository root unless a command changes directory. For future subsystems, first establish their real commands; absent infrastructure is not validation evidence.

```bash
python3 -m pytest backend/tests -q
```

## Acceptance criteria

Changed equations have independent numerical fixtures including edge cases; units and data kinds are visible, and limitations and source verification status are documented.
