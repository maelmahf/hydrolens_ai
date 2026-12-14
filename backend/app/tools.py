"""Allowlisted scientific tools. No dynamic Python, shell or SQL dispatch."""

from typing import Literal
from datetime import date
from pydantic import BaseModel, Field, ConfigDict
from fastapi import APIRouter, HTTPException
import httpx
from .research_api import Session
from .environment import cached_power
from .simulation import Scenario, simulate
from .rag.retrieval import retrieve

router = APIRouter(prefix="/api/tools")


class ToolRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: Literal[
        "get_precipitation_history",
        "get_temperature_history",
        "compare_annual_precipitation",
        "get_monitoring_station",
        "get_groundwater_measurements",
        "calculate_water_balance",
        "search_scientific_documents",
    ]
    start: date | None = None
    end: date | None = None
    station_id: str | None = Field(default=None, max_length=100)
    question: str | None = Field(default=None, min_length=3, max_length=2000)
    document_id: str | None = Field(default=None, pattern=r"^[a-f0-9-]{36}$")
    top_k: int = Field(default=4, ge=1, le=8)
    scenario: Scenario | None = None


@router.post("")
async def tool(request: ToolRequest, session: Session):
    if request.start and request.end and request.start > request.end:
        raise HTTPException(422, "Reversed dates")
    if request.name == "calculate_water_balance":
        if request.scenario is None:
            raise HTTPException(422, "scenario is required")
        return {
            "tool": request.name,
            "result": simulate(request.scenario),
            "source": {"kind": "modeled", "method": "deterministic conceptual balance"},
        }
    if request.name in {"get_monitoring_station", "get_groundwater_measurements"}:
        # No real well series is present. Do not infer groundwater depth from water-quality fixtures.
        return {
            "tool": request.name,
            "result": [],
            "source": {
                "kind": "unavailable",
                "reason": "No verified monitoring station locations or groundwater-depth observations are installed.",
            },
        }
    if request.name == "search_scientific_documents":
        if not request.question:
            raise HTTPException(422, "question is required")
        try:
            hits = await retrieve(
                session, request.question, request.document_id, request.top_k
            )
        except (httpx.HTTPError, ValueError, KeyError) as exc:
            raise HTTPException(503, "Local retrieval model unavailable") from exc
        return {
            "tool": request.name,
            "result": [
                {
                    "id": c.id,
                    "document_id": d.id,
                    "title": d.title,
                    "page": c.page,
                    "excerpt": c.text,
                    "similarity": s,
                }
                for c, d, s in hits
            ],
            "source": {"kind": "indexed_document_chunks"},
        }
    data = cached_power()
    rows = [
        r
        for r in data["records"]
        if (not request.start or r["date"] >= request.start.isoformat())
        and (not request.end or r["date"] <= request.end.isoformat())
    ]
    if request.name == "compare_annual_precipitation":
        result = []
        for year in sorted({r["date"][:4] for r in rows}):
            valid = [
                r["precipitation_mm"]
                for r in rows
                if r["date"].startswith(year) and r["precipitation_mm"] is not None
            ]
            result.append(
                {
                    "year": int(year),
                    "available_days": len(valid),
                    "period_precipitation_mm": round(sum(valid), 6),
                    "complete_year": len(valid)
                    == (date(int(year) + 1, 1, 1) - date(int(year), 1, 1)).days,
                }
            )
        return {
            "tool": request.name,
            "result": result,
            "source": data["provenance"],
            "limitation": "Partial-year sums must not be compared as complete annual totals.",
        }
    key = (
        "precipitation_mm"
        if request.name == "get_precipitation_history"
        else "temperature_c"
    )
    return {
        "tool": request.name,
        "result": [{"date": r["date"], key: r[key]} for r in rows],
        "source": data["provenance"],
    }
