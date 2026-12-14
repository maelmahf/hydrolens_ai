"""Educational water balance; interface boundary for future calibrated model adapters."""

from pydantic import BaseModel, Field, ConfigDict


class Scenario(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False, extra="forbid")
    precipitation_mm: float = Field(default=250, ge=0, le=10000)
    recharge_coefficient: float = Field(default=0.1, ge=0, le=1)
    area_km2: float = Field(default=100, gt=0, le=100000)
    pumping_m3: float = Field(default=3_000_000, ge=0, le=1e12)
    inflow_m3: float = Field(default=0, ge=0, le=1e12)
    other_discharge_m3: float = Field(default=0, ge=0, le=1e12)
    outflow_m3: float = Field(default=0, ge=0, le=1e12)
    years: int = Field(default=10, ge=1, le=100)


def simulate(s: Scenario):
    recharge = (
        s.precipitation_mm / 1000 * s.area_km2 * 1_000_000 * s.recharge_coefficient
    )
    balance = (
        recharge + s.inflow_m3 - s.pumping_m3 - s.other_discharge_m3 - s.outflow_m3
    )
    sensitivity = [
        {
            "recharge_coefficient": round(c, 3),
            "annual_balance_m3": s.precipitation_mm / 1000 * s.area_km2 * 1_000_000 * c
            + s.inflow_m3
            - s.pumping_m3
            - s.other_discharge_m3
            - s.outflow_m3,
        }
        for c in sorted(
            {
                max(0, s.recharge_coefficient - 0.05),
                s.recharge_coefficient,
                min(1, s.recharge_coefficient + 0.05),
            }
        )
    ]
    return {
        "recharge_m3": recharge,
        "annual_balance_m3": balance,
        "cumulative": [
            {"year": year, "storage_change_m3": balance * year}
            for year in range(1, s.years + 1)
        ],
        "sensitivity": sensitivity,
        "data_kind": "modeled",
        "units": "m³; input fluxes are annual",
        "assumptions": [
            "Educational conceptual model; not calibrated and not a groundwater forecast.",
            "Constant annual forcing and recharge fraction; homogeneous area.",
            "Storage change is volume, not groundwater depth. No storage coefficient or aquifer geometry is inferred.",
            "Recharge = precipitation_mm / 1000 × area_km² × 1,000,000 × recharge coefficient.",
        ],
    }
