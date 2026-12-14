# Lab 12 — Trace environmental data and its provenance

The implemented public-data source is the bundled NASA POWER daily response, not CHIRPS/GRACE/Copernicus ingestion. Those other sources are researched in [DATA_SOURCES.md](../../DATA_SOURCES.md). The selected point near Marrakech is not a measured well or verified aquifer centroid.

## DATA-01 — Bytes → records → display

**Objective:** prove that a displayed value came from the retained source, with units and missingness intact. **Prerequisites:** isolated API ready; source files present. **Test data:** January1–31,2025 NASA sample. **Steps:**

```bash
curl --fail --silent "$LAB_API/api/environment" -H "X-API-Key: ${LAB_API_TOKEN:-}"
curl --fail --silent "$LAB_API/api/environment/geojson" -H "X-API-Key: ${LAB_API_TOKEN:-}"
```

Inspect `datasets/nasa_power_sample.json` and its adjacent provenance file locally. Compare `properties.parameter.T2M` and `PRECTOTCORR` to the API's normalized dates/values. The source fills missing data with−999; normalization preserves those as null rather than inventing zero rainfall. The original SHA-256 is verified before serving the cache.

**Expected:**31 paired daily records; `data_kind=estimated`; source T2M units C, precipitation units mm/day; UTC time standard. Sum complete one-day precipitation intervals to obtain13.32mm period depth; mean temperature is approximately11.7748387097°C. These known retained-sample expectations are not a new independent observation of the aquifer. **Actual:** consult the current academy result record; no new live fetch is asserted by this chapter.

**Failure:**503 means cached source unavailable/hash mismatch; do not silently substitute synthetic data. A valid empty filtered interval is a different outcome. **DB verification:** bundled data is read from files and need not create a `climate_datasets` row. **Logs:** GET status/request ID; do not expect a document-ingestion worker. Source: [environment.py](../../../backend/app/environment.py), [routes](../../../backend/app/research_api.py), [observatory](../../../frontend/app/%28research%29/observatory/page.tsx).

```mermaid
flowchart LR
    S["1 NASA raw JSON + SHA provenance"] -->|file read + hash| N["2 validate units / bounds / fill values"]
    N -->|typed JSON over HTTP| A["3 API filtered daily records"]
    A -->|fetch + Zod| U["4 chart / table / map query point"]
    U -->|user export| C["5 CSV / GeoJSON with data kind"]
    classDef science fill:#dcf9fb,stroke:#087e8b,color:#123c43;
    classDef back fill:#e1f5e4,stroke:#26743a,color:#173d20;
    classDef front fill:#e6f0ff,stroke:#2b60ad,color:#12315b;
    class S,N,C science;
    class A back;
    class U front;
```

**Beginner explanation:** the chart is the last step, not the original evidence. **Technical explanation:** source identity, unit validation and missing-value conversion precede filtering/rendering. A marker gives query location; it does not manufacture station measurements. Source paths are linked above.

## DATA-02 — Import a deliberately synthetic CSV

**Test ID/data:** `DATA-02`, original synthetic two-day CSV. The actual schema is exactly `date,precipitation_mm,temperature_c`; units belong to those names.

```bash
curl --silent --show-error -i "$LAB_API/api/environment/import" \
  -H "X-API-Key: ${LAB_API_TOKEN:-}" \
  -F 'file=@docs/academy/fixtures/synthetic-climate.csv' \
  -F 'title=Academy synthetic climate' -F 'data_kind=synthetic' \
  -F 'latitude=-31.63' -F 'longitude=7.98'
```

**Steps:** record returned `dataset_id`; call `/api/environment?dataset_id=…`; select that dataset in the isolated browser; inspect S/E hemispheres and neutral dataset popup; export current records. **Expected:** HTTP201, retained synthetic label and user-supplied/unverified provenance; no automatic claim of NASA origin. **Actual:** only claim pass if the request/report was executed. **DB check:** one lab `climate_datasets` JSON payload with the same records/coordinates. **Failure:** malformed dates, duplicates, NaN, negative precipitation or latitude beyond90 should422, not become plausible zeroes. API raw column errors are not chart errors.

## DATA-03 — Reproducible live public fetch, optional network branch

The actual script is:

```bash
.venv/bin/python scripts/ingest_power.py --start 2025-01-01 --end 2025-01-07
```

It uses the configured database, writes a new dataset and saves original response/provenance under `DATA_DIR/sources/`. It does not accept an arbitrary endpoint URL: NASA is fixed. Execute it only with the isolated database environment. It can fail because of external connectivity/rate/service changes; keep the original cached sample for reproducibility. Do not call every refresh a new field observation. Bounds limit the requested interval to367 days, inclusive.

**Predict:** if one source precipitation day is missing, should a period sum be displayed as complete coverage? Explain how you would carry the coverage count alongside the sum before checking the frontend implementation.
