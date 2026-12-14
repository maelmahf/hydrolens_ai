#!/usr/bin/env python3
"""Fetch a bounded NASA POWER daily point series, preserve bytes, and persist a dataset.

Run from repository root with the project virtual environment. No station or
hydrological measurement is inferred from gridded meteorological estimates.
"""

import argparse
import asyncio
from datetime import date
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from backend.app.environment import fetch_power
from backend.app.db import SessionLocal, ClimateDataset
from backend.app.settings import DATA_DIR


async def main(args):
    raw, provenance, payload = await fetch_power(
        args.latitude, args.longitude, args.start, args.end
    )
    directory = DATA_DIR / "sources"
    directory.mkdir(parents=True, exist_ok=True)
    destination = directory / (provenance["sha256"] + ".json")
    destination.write_bytes(raw)
    destination.with_suffix(".provenance.json").write_text(
        json.dumps(provenance, indent=2)
    )
    async with SessionLocal() as session:
        dataset = ClimateDataset(
            name=f"NASA POWER {args.start}–{args.end}", payload=payload
        )
        session.add(dataset)
        await session.commit()
        print(
            json.dumps(
                {
                    "dataset_id": dataset.id,
                    "records": len(payload["records"]),
                    "raw_file": str(destination),
                    "data_kind": "estimated",
                    "source": provenance["source_url"],
                }
            )
        )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--latitude", type=float, default=31.63)
    parser.add_argument("--longitude", type=float, default=-7.98)
    parser.add_argument("--start", type=date.fromisoformat, required=True)
    parser.add_argument("--end", type=date.fromisoformat, required=True)
    asyncio.run(main(parser.parse_args()))
