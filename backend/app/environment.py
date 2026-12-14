"""Real NASA POWER ingestion and strict user CSV validation."""

import csv
import hashlib
import io
import json
import math
from datetime import date, datetime, timezone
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
        reader = csv.DictReader(io.StringIO(data.decode("utf-8-sig")))
        if set(reader.fieldnames or []) != {
            "date",
            "precipitation_mm",
            "temperature_c",
        }:
            raise ValueError("CSV columns must be date,precipitation_mm,temperature_c")
        records = []
        seen = set()
        for row in reader:
            d = date.fromisoformat(row["date"]).isoformat()
            if d in seen:
                raise ValueError("Duplicate dates are not permitted")
            seen.add(d)
            rain = float(row["precipitation_mm"])
            temp = float(row["temperature_c"])
            if (
                not math.isfinite(rain)
                or not math.isfinite(temp)
                or rain < 0
                or not -100 <= temp <= 70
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
