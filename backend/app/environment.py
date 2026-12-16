"""Real NASA POWER ingestion and strict user CSV validation."""

import csv
import hashlib
import io
import json
import math
from datetime import date, datetime, timezone, timedelta
from pathlib import Path
import httpx

DATASETS = Path(__file__).resolve().parents[2] / "datasets"
POWER_URL = "https://power.larc.nasa.gov/api/temporal/daily/point"


def from_power(raw: dict, provenance: dict) -> dict:
    try:
        lon, lat = raw["geometry"]["coordinates"][:2]
        if not (-180 <= lon <= 180 and -90 <= lat <= 90):
            raise ValueError("Invalid WGS84 coordinates")
        values = raw["properties"]["parameter"]
        fill = raw["header"].get("fill_value", -999)
        temps = values["T2M"]
        rain = values["PRECTOTCORR"]
        if (
            raw["parameters"]["T2M"]["units"] not in ("C", "°C")
            or raw["parameters"]["PRECTOTCORR"]["units"] != "mm/day"
        ):
            raise ValueError("Unexpected POWER units")

        def valid(value, precip=False):
            if value is None or value == fill:
                return None
            value = float(value)
            if not math.isfinite(value) or (precip and value < 0):
                raise ValueError("Invalid environmental value")
            return value

        records = [
            {
                "date": datetime.strptime(d, "%Y%m%d").date().isoformat(),
                "temperature_c": valid(temps.get(d)),
                "precipitation_mm": valid(rain.get(d), True),
            }
            for d in sorted(set(temps) | set(rain))
        ]
        return {
            "records": records,
            "provenance": {
                "title": raw["header"]["title"],
                "url": provenance["source_url"],
                "license": provenance["license_note"],
                "data_kind": "estimated",
                "latitude": lat,
                "longitude": lon,
                "crs": "EPSG:4326",
                "retrieved_at": provenance.get("retrieved_at"),
                "parameters": raw["parameters"],
                "sha256": provenance.get("sha256"),
                "limitations": provenance.get("limitations", []),
                "time_standard": raw["header"]["time_standard"],
            },
        }
    except (KeyError, TypeError, ValueError) as exc:
        raise ValueError(f"Invalid NASA POWER dataset: {exc}") from exc


class SourceUnavailable(ValueError):
    pass


def _cached_power() -> dict:
    path = DATASETS / "nasa_power_sample.json"
    provenance = json.loads(
        (DATASETS / "nasa_power_sample.provenance.json").read_text()
    )
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != provenance["sha256"]:
        raise ValueError("Cached source hash mismatch")
    return from_power(json.loads(data), provenance)


def cached_power() -> dict:
    try:
        return _cached_power()
    except (OSError, ValueError, KeyError) as exc:
        raise SourceUnavailable(
            "Cached environmental data unavailable or integrity check failed"
        ) from exc


async def fetch_power(latitude: float, longitude: float, start: date, end: date):
    if not (-90 <= latitude <= 90 and -180 <= longitude <= 180):
        raise ValueError("Invalid coordinates")
    if start > end or (end - start).days > 366:
        raise ValueError("Select an ordered interval of at most 367 days")
    params = {
        "parameters": "T2M,PRECTOTCORR",
        "community": "AG",
        "latitude": latitude,
        "longitude": longitude,
        "start": start.strftime("%Y%m%d"),
        "end": end.strftime("%Y%m%d"),
        "format": "JSON",
        "time-standard": "UTC",
    }
    async with httpx.AsyncClient(timeout=60, follow_redirects=False) as client:
        response = await client.get(POWER_URL, params=params)
        response.raise_for_status()
    provenance = {
        "source_url": str(response.url),
        "retrieved_at": datetime.now(timezone.utc).isoformat(),
        "license_note": "NASA POWER public data; attribution requested. See POWER citation policy.",
        "sha256": hashlib.sha256(response.content).hexdigest(),
        "limitations": [
            "Gridded estimates, not monitoring-well measurements. Point is not an aquifer spatial average."
        ],
    }
    return response.content, provenance, from_power(response.json(), provenance)


def from_csv(
    data: bytes, kind: str, title: str, latitude: float, longitude: float
) -> dict:
    if len(data) > 1024 * 1024 or not data:
        raise ValueError("CSV must be nonempty and at most 1 MiB")
    if kind not in {"observed", "estimated", "modeled", "synthetic"}:
        raise ValueError("Explicit data kind is required")
    if not (-90 <= latitude <= 90 and -180 <= longitude <= 180):
        raise ValueError("Invalid WGS84 query coordinates")
    try:
        text = data.decode("utf-8-sig")
        lines = text.splitlines()
        metadata = []
        if lines and lines[0].strip() == "-BEGIN HEADER-":
            try:
                end = next(i for i, line in enumerate(lines) if line.strip() == "-END HEADER-")
            except StopIteration:
                raise ValueError("NASA metadata header is missing -END HEADER-")
            metadata, lines = lines[:end + 1], lines[end + 1:]
        reader = csv.DictReader(io.StringIO("\n".join(lines)), strict=True)
        fields = reader.fieldnames or []
        nasa = "YEAR" in fields
        rain_column = "PRECTOTCORR" if "PRECTOTCORR" in fields else "PRECTOT"
        if len(fields) != len(set(fields)):
            raise ValueError("Duplicate CSV column names")
        if nasa:
            if not ({"YEAR", "DOY"} <= set(fields) or {"YEAR", "MO", "DY"} <= set(fields)) or rain_column not in fields or "T2M" not in fields:
                raise ValueError("NASA CSV requires YEAR/DOY or YEAR/MO/DY, PRECTOTCORR or PRECTOT, and T2M")
            if kind != "estimated":
                raise ValueError("NASA POWER data kind must be estimated")
        elif set(fields) != {"date", "precipitation_mm", "temperature_c"}:
            raise ValueError("CSV columns must be date,precipitation_mm,temperature_c or NASA POWER columns")
        records = []
        seen = set()
        for row in reader:
            if None in row or any(v is None for v in row.values()):
                raise ValueError(f"Row {reader.line_num}: column count does not match header")
            try:
                if nasa:
                    year = int(row["YEAR"])
                    if "DOY" in fields:
                        doy = int(row["DOY"])
                        day = date(year, 1, 1) + timedelta(days=doy - 1)
                        if doy < 1 or day.year != year:
                            raise ValueError("Invalid day of year")
                    else:
                        day = date(year, int(row["MO"]), int(row["DY"]))
                    d = day.isoformat()
                else:
                    d = date.fromisoformat(row["date"]).isoformat()
                def number(column):
                    value = row[column].strip()
                    if nasa and (not value or float(value) == -999):
                        return None
                    return float(value)
                rain = number(rain_column if nasa else "precipitation_mm")
                temp = number("T2M" if nasa else "temperature_c")
            except ValueError as exc:
                raise ValueError(f"Row {reader.line_num}: invalid date or numeric value: {exc}") from exc
            if d in seen:
                raise ValueError(f"Row {reader.line_num}: duplicate date {d}")
            seen.add(d)
            if (
                (rain is not None and not math.isfinite(rain))
                or (temp is not None and not math.isfinite(temp))
                or (rain is not None and rain < 0)
                or (temp is not None and not -100 <= temp <= 70)
            ):
                raise ValueError("Invalid precipitation or temperature")
            records.append({"date": d, "precipitation_mm": rain, "temperature_c": temp})
            if len(records) > 10000:
                raise ValueError("Maximum 10000 rows")
        if not records:
            raise ValueError("CSV has no records")
    except (UnicodeError, TypeError, KeyError, csv.Error) as exc:
        raise ValueError("Malformed UTF-8 CSV") from exc
    return {
        "records": sorted(records, key=lambda r: r["date"]),
        "provenance": {
            "source_format": "NASA POWER CSV" if nasa else "HydroLens CSV",
            "source_metadata": metadata,
            "variable_mapping": {"precipitation_mm": rain_column, "temperature_c": "T2M"} if nasa else {},
            "quality_report": {
                "record_count": len(records),
                "missing_precipitation": sum(r["precipitation_mm"] is None for r in records),
                "missing_temperature": sum(r["temperature_c"] is None for r in records),
                "missing_value_policy": "Missing values remain null; never imputed as zero",
            },
            "title": title[:200],
            "url": "",
            "license": "User supplied; rights and measurement claims not independently verified",
            "data_kind": kind,
            "latitude": latitude,
            "longitude": longitude,
            "crs": "EPSG:4326",
            "retrieved_at": datetime.now(timezone.utc).isoformat(),
            "sha256": hashlib.sha256(data).hexdigest(),
            "limitations": [
                "User-supplied CSV metadata is unverified; location identifies the dataset query point, not an official station."
            ],
        },
    }
