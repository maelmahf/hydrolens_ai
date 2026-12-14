# Data sources and provenance

Audit date: 2026-12-13. This inventory separates data actually acquired from potential adapters. No source is represented as official IWRI monitoring data.

## Acquired: NASA POWER daily point sample

| Property | Recorded value |
|---|---|
| Provider | NASA Langley Research Center POWER project |
| Artifact | `datasets/nasa_power_sample.json` (unmodified API response) |
| Provenance | `datasets/nasa_power_sample.provenance.json` (request, retrieval timestamp, units and hash) |
| Data kind | Estimated/reanalysis meteorology; source header `MERRA2` |
| Query point | Longitude −7.98, latitude 31.63, WGS84 / EPSG:4326 |
| Point meaning | Illustrative query near Marrakech; not a surveyed station or official aquifer centroid |
| Period | 2025-01-01 through 2025-01-31, inclusive, UTC |
| Variables | `T2M`: daily 2 m temperature, °C; `PRECTOTCORR`: corrected precipitation, mm/day |
| Response | POWER API v2.10.5; 31 paired days; no missing/fill values in this sample |
| SHA-256 | `6839323404728e4ea8e55cfc37e1cb174addf1a80819a5c895a4b77d55714693` |
| Acquisition | Live HTTPS request successfully completed during this work |
| Access/rights | Official POWER describes free public data with no account needed. Attribution and original source citation are retained; no unsupported CC license is assigned. |

[Exact reproducible request](https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M,PRECTOTCORR&community=AG&longitude=-7.98&latitude=31.63&start=20250101&end=20250131&format=JSON&time-standard=UTC).

Official references: [POWER overview](https://power.larc.nasa.gov/), [access quick start](https://power.larc.nasa.gov/docs/tutorials/data-access-viewer/quick-start/), [data source, units and quality FAQ](https://power.larc.nasa.gov/docs/faqs/data/), [UTC versus local solar time](https://power.larc.nasa.gov/docs/faqs/other/), [daily API](https://power.larc.nasa.gov/docs/services/api/temporal/daily/).

The returned unit dictionary is authoritative for this request. The API fill sentinel is −999.0; ingestion must treat it as missing, reject nonfinite/out-of-range values, validate paired dates, and preserve the raw response before normalization. Different community requests may use different units. UTC was explicitly requested rather than relying on the daily API's local-solar-time default.

Deterministic checks on the saved sample: 31 daily `T2M` values average **11.774838709677418 °C**; summing 31 daily `PRECTOTCORR` rates over complete one-day intervals gives **13.32 mm** for this point-period. These are sample calculations, not published climatology or aquifer recharge. Do not call this monthly total an annual value. No spatial averaging was performed. The model/grid elevation in GeoJSON is not a surveyed ground or well elevation. POWER documentation explains that grid-average elevation can differ substantially from a local site in complex terrain.

Attribution: data obtained from the NASA Langley Research Center POWER Project. Keep the requested variables, dates, retrieval timestamp and source URL visible in exports or provenance views.

## Researched adapters, not yet acquired

| Source | Access and rights checked | Appropriate use and limitations |
|---|---|---|
| **CHIRPS** | [UCSB/CHC v2 page](https://www.chc.ucsb.edu/data/chirps) explicitly describes public-domain data; [v3 provider page](https://www.chc.ucsb.edu/data/chirps3) describes current products. | Blended satellite/rain-gauge **estimated precipitation**, not independent station measurements or groundwater levels. CHIRPS v2: 0.05°, 50°S–50°N, 1981 onward. Provider says v2 production ends after December 2026; prefer an explicitly versioned v3 adapter for new work. Terrain/extreme-rainfall bias requires local validation. Do not mix preliminary/final versions silently. |
| **GRACE / GRACE-FO JPL mascons** | [JPL official download/processing/citation page](https://grace.jpl.nasa.gov/data/get-data/jpl_global_mascons/) supplies public data access and required citation; follow the release-specific PO.DAAC access terms before download. No release acquired here. | Monthly **terrestrial water-storage anomalies**, commonly cm equivalent water thickness; not direct groundwater depth. Effective JPL mascon resolution is about 3°, despite 0.5° sampling. Preserve anomaly baseline and uncertainty. Isolating groundwater requires other storage components and uncertainty analysis. Unsuitable as an invented individual-well signal. |
| **Copernicus ERA5** | [Official CDS ERA5 catalog](https://cds.climate.copernicus.eu/datasets/reanalysis-era5-complete?tab=overview) currently lists a CC-BY license. [ERA5 hourly time-series product](https://cds.climate.copernicus.eu/datasets/reanalysis-era5-single-levels-timeseries) offers nearest-grid-point data. Check exact product license and account/acceptance requirements when downloading. | Global meteorological **reanalysis estimates**, not field measurements. Complete ERA5 native atmosphere grid is about 31 km; the time-series product advertises 0.25° atmospheric sampling. Units and accumulation conventions vary; precipitation conversion must be tested. Product/processing version and retrieval date are mandatory. |
| **Local monitoring / MATRESA** | [IRD MATRESA project](https://www.ird.fr/matresa-contribution-la-mise-en-place-dune-approche-de-teledetection-pour-le-suivi-des-ressources) verifies the observatory theme, but no station-level dataset and license were acquired. | Obtain documented permission, coordinates/CRS, depth datum, timestamps, quality flags and reuse terms before importing. Never convert literature figures or approximate map points into official monitoring records. |
| **Supporting Haouz recharge dataset** | [NLM discovery record](https://datasetcatalog.nlm.nih.gov/dataset?q=0003452262) points to research data/code associated with DOI 10.1016/j.gsd.2026.101706; original repository/version/license still needs direct verification. | Potential hydrochemistry/tracer data, not automatically a groundwater-level time series. Distinguish original campaign samples from compiled studies; preserve per-sample source and separate data/code licenses. Not ingested. |

## Existing synthetic demonstration data

The original eight water-quality fixtures are authored software-test records. Their sites and dates are invented and they have no real coordinates. Their `synthetic` labels and provenance must survive API responses, browser views, CSV export and screenshots. They are not observations of Al-Haouz-Mejjate and must not be combined into scientific conclusions with the NASA sample.

## Import policy

1. Retain provider URL, source version, access/rights decision, retrieved-at timestamp, content hash, variable names/units, CRS, time standard and quality flags.
2. Validate types, bounds, date order, geometry/axis order and missing-value encoding. Reject malformed records with actionable errors; do not silently repair scientific meaning.
3. Make imports idempotent and preserve source identity. Keep raw inputs separately from transformed records.
4. Mark user-supplied CSV/GeoJSON as user-supplied with declared data kind; an uploaded file is not automatically verified evidence.
5. Cite the exact dataset/release and document transformations. Public availability alone does not establish paper redistribution rights.
