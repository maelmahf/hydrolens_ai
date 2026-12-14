"""Deterministic fixtures and pure aggregation; no fabricated station coordinates."""

from statistics import mean
from .models import Observation, Summary

OBSERVATIONS = tuple(
    Observation(
        id=f"demo-{i + 1:02d}",
        site=site,
        basin=basin,
        sampled_on=f"2026-11-{day:02d}",
        ph=ph,
        nitrate_mg_l=nitrate,
        temperature_c=temp,
    )
    for i, (site, basin, day, ph, nitrate, temp) in enumerate(
        [
            ("Demo reach A", "Demo basin North", 1, 7.2, 4.0, 18.0),
            ("Demo reach A", "Demo basin North", 8, 7.4, 5.0, 17.5),
            ("Demo reach A", "Demo basin North", 15, 7.1, 6.0, 16.8),
            ("Demo reach A", "Demo basin North", 22, 7.3, 5.0, 16.0),
            ("Demo reach B", "Demo basin South", 1, 7.8, 8.0, 21.0),
            ("Demo reach B", "Demo basin South", 8, 7.6, 9.0, 20.0),
            ("Demo reach B", "Demo basin South", 15, 7.9, 7.0, 19.0),
            ("Demo reach B", "Demo basin South", 22, 7.7, 8.0, 18.0),
        ]
    )
)


def summarize(rows: list[Observation]) -> Summary:
    return Summary(
        count=len(rows),
        mean_ph=round(mean(o.ph for o in rows), 3) if rows else None,
        mean_nitrate_mg_l=round(mean(o.nitrate_mg_l for o in rows), 3)
        if rows
        else None,
        mean_temperature_c=round(mean(o.temperature_c for o in rows), 3)
        if rows
        else None,
    )
