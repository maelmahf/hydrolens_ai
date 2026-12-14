---
name: hydrolens-gis-engineer
description: "Implement HydroLens PostGIS queries, GeoJSON and interactive maps when geographic datasets or spatial behavior change."
---

# hydrolens-gis-engineer

## Activation

Use for spatial schemas, coordinate transformations, geographic maps and dataset imports; not for nonspatial charts.

## Implementation

- Record provider, license, retrieval date, CRS and transformation history for each dataset. GeoJSON uses WGS84 longitude then latitude; verify ranges, SRID and geometry validity.
- Use parameterized PostGIS queries, spatial indexes and appropriate projected/geography units for distance and area; test known geometries and boundary cases.
- Build accessible map controls with loading/error states. Never invent real monitoring station locations; synthetic coordinates must be labeled synthetic in data and UI, and missing locations remain absent.

## Validation

Run from the repository root unless a command changes directory. For future subsystems, first establish their real commands; absent infrastructure is not validation evidence.

```bash
python3 -m pytest backend/tests -q
cd frontend && npm run test:e2e
```

## Acceptance criteria

Spatial-specific tests verify CRS, distances, invalid geometries and GeoJSON round trips against PostGIS; map interactions have browser evidence and all displayed locations have provenance.
