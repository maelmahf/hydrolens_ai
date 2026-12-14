from typing import Literal
from datetime import date
from pydantic import BaseModel, Field


class Observation(BaseModel):
    id: str
    site: str
    basin: str
    sampled_on: date
    ph: float = Field(ge=0, le=14)
    nitrate_mg_l: float = Field(ge=0)
    temperature_c: float
    data_kind: Literal["synthetic"] = "synthetic"
    provenance: str = (
        "HydroLens deterministic demonstration fixture v1; not field measurements"
    )


class Summary(BaseModel):
    count: int
    mean_ph: float | None
    mean_nitrate_mg_l: float | None
    mean_temperature_c: float | None
    data_kind: Literal["synthetic"] = "synthetic"
    limitation: str = "Demo values cannot establish environmental conditions or drinking-water safety."


class ObservationResult(BaseModel):
    observations: list[Observation]
    summary: Summary
