# GIS: coordinates, pixels and spatial meaning

Implemented WGS84 query-point GeoJSON and MapLibre raster context. Native PostGIS geometry storage/queries are not implemented.

The atlas teaches execution and boundaries; it does not replace current run evidence in [TEST_REPORT.md](../TEST_REPORT.md). Colors follow the [atlas legend](README.md#visual-language).

## A geographic point is not a monitoring station

**Status:** Implemented environmental/GIS path.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 R["1. NASA POWER grid query / user CSV coordinates"]:::sci --> V["2. Latitude/longitude bounds and provenance"]:::back
 V --> J["3. GeoJSON Point: longitude then latitude"]:::sci
 J --> M["4. MapLibre marker and source caption"]:::front
 O["5. Optional raster basemap tiles"]:::sci --> M
 M --> N["No official well or aquifer boundary inferred"]:::danger

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** The marker shows where the climate dataset was queried. It does not prove a physical monitoring station exists at that location.

**Technical view.** GeoJSON uses WGS84 longitude/latitude order, whereas many human forms ask latitude first. Bounds alone do not prove a CRS is correct: swapping valid-valued coordinates can still pass range checks. Raster climate/imagery are grid cells; vector points/lines/polygons have explicit geometry. The current map combines a dataset vector point and raster OSM tiles and labels real estimates versus user-supplied/synthetic data.

**Trace the numbered steps:**

1. Read the provider CRS and units.
2. Check form order against GeoJSON order.
3. Verify signs and N/S/E/W labels.
4. Compare exported coordinates with the actual response.
5. Never invent monitoring-well coordinates to fill a map.

**Actual source boundary:** [backend/app/environment.py](../../../backend/app/environment.py); [backend/app/research_api.py](../../../backend/app/research_api.py); [frontend/components/study-map.tsx](../../../frontend/components/study-map.tsx); [frontend/components/csv-importer.tsx](../../../frontend/components/csv-importer.tsx).

## Transforming a CRS changes coordinates; assigning an SRID does not

**Status:** Conceptual PostGIS laboratory, not current application storage.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 X["1. Known lon/lat degrees, WGS84"]:::sci --> P["2. Construct geometry with SRID4326"]:::store
 P --> T["3. ST_Transform into a suitable projected CRS"]:::store
 T --> D["4. Measure projected distance in that CRS units"]:::back
 P --> G["Alternative: geography for appropriate geodesic distance"]:::store
 E["Relabeling with ST_SetSRID is not reprojection"]:::danger -.-> T

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** A coordinate system tells you what numbers mean. Renaming the label on a pair of numbers is different from calculating new coordinates in another projection.

**Technical view.** Geographic coordinates use angular units; projected systems use a defined planar unit and distort some properties. Web Mercator is useful for display but is not a universally accurate local distance/area system. A PostGIS geometry carries an SRID; ST_SetSRID assigns that identifier while ST_Transform computes another coordinate representation. Use a justified regional CRS or suitable geography operation for scientific distances.

**Trace the numbered steps:**

1. Establish the original CRS from the source.
2. Assign the correct SRID to known coordinates.
3. Choose a transformation for the analysis purpose.
4. Check units and a known-distance example before interpreting the result.

**Actual source boundary:** [backend/app/environment.py](../../../backend/app/environment.py); [infrastructure/docker/init-extensions.sql](../../../infrastructure/docker/init-extensions.sql); [docs/LIMITATIONS.md](../../../docs/LIMITATIONS.md).

## Spatial indexing filters candidates before exact geometry tests

**Status:** Conceptual PostGIS exercise; no production station table exists.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 Q["1. Search point and radius"]:::sci --> I["2. GiST bounding-box candidate filter"]:::store
 I --> C["3. Candidate geometries"]:::store
 C --> F["4. Exact ST_DWithin or relationship test"]:::store
 F --> R["5. Matching feature ids with units/provenance"]:::back
 B["Bounding-box overlap alone can be a false positive"]:::danger -.-> F

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** A spatial index narrows the search. The final exact test still decides whether a feature meets the requested relationship.

**Technical view.** GiST supports spatial bounding-box indexing. Operators/functions can use an index-assisted filter before exact geometry computation; a bounding-box hit alone is not proof of intersection or a correct distance. EXPLAIN shows whether the intended index path was chosen. Any academy table must be disposable/synthetic and separated from actual research records.

**Trace the numbered steps:**

1. Create only an isolated temporary teaching table when PostGIS is available.
2. Inspect a valid SRID and spatial index.
3. Run a read-only spatial predicate and its plan.
4. Check results against hand-constructed synthetic geometry.

**Actual source boundary:** [infrastructure/docker/postgres.Dockerfile](../../../infrastructure/docker/postgres.Dockerfile); [infrastructure/docker/init-extensions.sql](../../../infrastructure/docker/init-extensions.sql); [backend/app/db.py](../../../backend/app/db.py).

## Primary references

[GeoJSON RFC7946](https://www.rfc-editor.org/rfc/rfc7946) defines geographic coordinate ordering. [PostGIS indexing workshop](https://postgis.net/workshops/postgis-intro/indexing.html) explains bounding-box filtering and exact rechecks. A diagram does not establish that PostGIS is installed in the current native database.


## Predict before testing

Draw the smallest failing arrow in this chapter. What observable response, row or log would distinguish that failure from a neighboring component failure? Write your prediction before opening the linked lab.
