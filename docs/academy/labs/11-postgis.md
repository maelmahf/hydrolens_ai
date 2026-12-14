# Lab 11 — Conditional PostGIS practice with synthetic geometry

**Status:** the inspected native PostgreSQL target has pgvector; native PostGIS availability was not established. The supplied Docker PostgreSQL image installs PostGIS, but Docker runtime was not available during the earlier native milestone. This chapter is an actionable **conditional** exercise, not evidence of a successful spatial query. Do not install extensions or change a shared database without authorization.

Actual code: [GeoJSON endpoint](../../../backend/app/research_api.py), [coordinate validation](../../../backend/app/environment.py), [container extension setup](../../../infrastructure/docker/init-extensions.sql), [PostgreSQL image](../../../infrastructure/docker/postgres.Dockerfile). The app currently stores imported climate coordinates inside JSON and exports a query point. It has no implemented well-geometry schema or scientific aquifer boundary.

## Check before calling spatial functions

```sql
SELECT name, default_version, installed_version
FROM pg_available_extensions WHERE name IN ('postgis','vector');
SELECT extname,extversion FROM pg_extension WHERE extname IN ('postgis','vector');
```

Available is different from installed in the selected database. If PostGIS is absent, record **blocked/not run** and use the coordinate/GeoJSON lab. A missing-extension error is not a reason to invent successful geometry output. On an approved, disposable PostGIS-enabled lab database only, continue.

## CRS label versus coordinate transformation

```sql
SELECT ST_SRID(ST_SetSRID(ST_MakePoint(-7.98,31.63),4326)) AS srid;
SELECT ST_AsText(ST_Transform(ST_SetSRID(ST_MakePoint(-7.98,31.63),4326),3857)) AS web_mercator;
```

The input is the existing climate **query point**, not a surveyed well or aquifer centroid. GeoJSON longitude comes first. `ST_SetSRID` assigns a coordinate-system label; `ST_Transform` actually changes numeric coordinates. Web Mercator is useful for display but is not a globally accurate equal-area/distance measurement system. Do not interpret degrees as meters. [Official ST_Transform documentation](https://postgis.net/docs/ST_Transform.html).

## Temporary synthetic stations: explain index-assisted distance

These deliberately fictional points are only for query mechanics:

```sql
BEGIN;
CREATE TEMP TABLE academy_points (
 id text PRIMARY KEY,
 geom geometry(Point,4326) NOT NULL
) ON COMMIT DROP;
INSERT INTO academy_points VALUES
 ('SYNTHETIC-A',ST_SetSRID(ST_MakePoint(-7.98,31.63),4326)),
 ('SYNTHETIC-B',ST_SetSRID(ST_MakePoint(-7.98,31.64),4326)),
 ('SYNTHETIC-C',ST_SetSRID(ST_MakePoint(-7.50,31.63),4326));
CREATE INDEX academy_points_geography ON academy_points USING gist ((geom::geography));
SELECT id,round(ST_Distance(geom::geography,
 ST_SetSRID(ST_MakePoint(-7.98,31.63),4326)::geography)) AS distance_m
FROM academy_points
WHERE ST_DWithin(geom::geography,
 ST_SetSRID(ST_MakePoint(-7.98,31.63),4326)::geography,2000)
ORDER BY distance_m;
EXPLAIN SELECT id FROM academy_points
WHERE ST_DWithin(geom::geography,
 ST_SetSRID(ST_MakePoint(-7.98,31.63),4326)::geography,2000);
ROLLBACK;
```

Expected conceptually: A has zero distance; B is roughly1.1km away and should qualify; C is tens of kilometers away and should not. Exact meter values must come from the executed geodesic query. A tiny temporary table may use sequential scanning even with an index. `ST_DWithin(geography,geography,meters)` can use an appropriate index/bounding-box stage before exact distance checks. [Official ST_DWithin documentation](https://postgis.net/docs/ST_DWithin.html).

```mermaid
flowchart LR
    A["1 synthetic lon/lat · EPSG:4326"] --> B["2 geography cast"]
    B --> C["3 GiST bounding candidates"]
    C --> D["4 geodesic distance predicate · meters"]
    D --> E["5 qualifying synthetic IDs"]
    classDef gis fill:#dcf9fb,stroke:#087e8b,color:#123c43;
    classDef store fill:#fff2d5,stroke:#ba6a00,color:#452900;
    class A,B,D,E gis;
    class C store;
```

**Beginner explanation:** the index narrows the places worth checking; the final distance test decides which points are inside the radius. **Technical explanation:** spatial indexing uses bounding regions rather than proving all exact geometric relations itself. The expression index must match the geography cast used by the predicate. This is a conceptual future GIS query path; current application requests do not execute it.

## Validity and GeoJSON

```sql
SELECT ST_IsValid(ST_SetSRID(ST_MakePoint(-7.98,31.63),4326));
SELECT ST_AsGeoJSON(ST_SetSRID(ST_MakePoint(-7.98,31.63),4326));
```

Compare longitude/latitude order to `/api/environment/geojson`. Geographic range checks are a separate responsibility: an assigned SRID is not proof that input coordinates are sensible or from a verified provider. Stop and predict what swapping the two numbers would change before trying it on a temporary point.

**Acceptance:** you can explain the unimplemented-versus-configured boundary, assign/transform CRS correctly, run a synthetic distance predicate on a permitted PostGIS database, record actual output and leave no persistent station records. No claim of real monitoring locations is permitted.
