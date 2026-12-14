#!/usr/bin/env python3
"""Index the bundled permitted paper through the actual HTTP ingestion boundary."""

import argparse
import hashlib
import json
from pathlib import Path
import os
import httpx

ROOT = Path(__file__).resolve().parents[1]
from dotenv import load_dotenv

load_dotenv(ROOT / ".env", override=False)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--api", default="http://127.0.0.1:8000")
    args = p.parse_args()
    pdf = ROOT / "datasets/papers/el_mezouary_2024_aquifer_geometry.pdf"
    metadata = json.loads(pdf.with_suffix(".provenance.json").read_text())
    data = pdf.read_bytes()
    if hashlib.sha256(data).hexdigest() != metadata["sha256"]:
        raise SystemExit("Bundled paper source hash mismatch; ingestion stopped")
    headers = {"X-API-Key": os.getenv("API_TOKEN", "")}
    with httpx.Client(timeout=300) as client:
        r = client.post(
            args.api.rstrip("/") + "/api/documents",
            headers=headers,
            files={"file": (pdf.name, data, "application/pdf")},
            data={
                "title": metadata["title"],
                "doi": metadata["doi"],
                "source_url": metadata["publisher_url"],
                "license": metadata["license"],
            },
        )
        r.raise_for_status()
        print(json.dumps(r.json(), indent=2))


if __name__ == "__main__":
    main()
