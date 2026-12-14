# Lab 13 — Calculate the water balance independently

This is an educational conceptual model, not MODFLOW, a calibrated aquifer model or a forecast. There is no conversion from storage volume to groundwater depth because aquifer geometry/storage coefficients are not supplied. The pure implementation is [simulation/__init__.py](../../../backend/app/simulation/__init__.py); the API is `POST /api/simulate`, and the UI is [the Simulator route](../../../frontend/app/%28research%29/simulator/page.tsx).

## Units first

`precipitation_mm` is annual depth; `area_km2` is area; recharge coefficient is dimensionless. Convert to annual recharge volume:

`R = precipitation_mm / 1000 × area_km2 × 1,000,000 × recharge_coefficient`.

All other inputs ending `_m3` are **annual flux volumes**. The property names omit `_year`, but the response explicitly states annual input fluxes. `annual_balance_m3 = R + inflow − pumping − other_discharge − outflow`. With constant forcing, year n cumulative change is n times that annual balance. This is a storage **change**, not absolute remaining reserves.

```mermaid
flowchart LR
    P["1 precipitation mm/year × area km²"] -->|convert mm/km² to m³/year| R["2 recharge × dimensionless fraction"]
    I["3 annual inflow m³"] --> B["4 net annual storage balance"]
    R --> B
    X["3 pumping + other discharge + outflow m³/year"] -->|subtract| B
    B -->|multiply by year count| C["5 cumulative storage change m³"]
    classDef science fill:#dcf9fb,stroke:#087e8b,color:#123c43;
    class P,R,I,X,B,C science;
```

**Beginner explanation:** turn rainfall depth into a volume before subtracting pumping volumes. **Technical explanation:** dimensional consistency is enforced by a fixed conversion, not learned from an LLM; a recharge fraction is a simplified lumped parameter. Sensitivity varies that fraction by±0.05 clipped to[0,1], rather than claiming a calibrated uncertainty distribution. Source: [pure function](../../../backend/app/simulation/__init__.py).

## SIM-01 — Original fictional Test Aquifer arithmetic

The synthetic teaching document states60mm recharge,75mm pumping,10mm inflow and15mm other discharge each year. Independently, `60 + 10 − 75 − 15 = −20 mm/year`. For an explicitly assumed1km² teaching area, this is−20,000m³/year. These are synthetic educational facts, never measurements for Al-Haouz.

To express60mm recharge through this API's precipitation×fraction input, choose an educational300mm precipitation and0.2 fraction:

```bash
curl --fail --silent "$LAB_API/api/simulate" \
 -H "X-API-Key: ${LAB_API_TOKEN:-}" -H 'Content-Type: application/json' \
 -d '{"precipitation_mm":300,"recharge_coefficient":0.2,"area_km2":1,"pumping_m3":75000,"inflow_m3":10000,"other_discharge_m3":15000,"outflow_m3":0,"years":2}'
```

**Prerequisites:** isolated API; no LLM or database write needed. **Expected:** recharge60,000m³/year; annual balance−20,000m³/year; second cumulative change−40,000m³. **Actual:** record the executed response, not this expected table. **Failure:** a factor1000/1,000,000 discrepancy usually means depth/area units were mixed. **DB:** no scenario table/write exists; saved UI comparisons are client state. **Logs:** POST status/duration and request ID.

## Boundary and sign cases

| ID | Inputs / exact change from SIM-01 | Independent expected result | Failure meaning |
|---|---|---|---|
| SIM-02 | precipitation0; coefficient0; all fluxes0; area1; years1 | R=0, net=0 | An area of0 is invalid, even when every flux is0. |
| SIM-03 | R60k, inflow10k, pumping55k, other15k, outflow0 | net=0 | Nonzero result indicates arithmetic/input mismatch. |
| SIM-04 | R60k, inflow10k, pumping35k, other15k | net=+20k | Positive means storage increase, not guaranteed higher measured well head. |
| SIM-05 | R60k, inflow10k, pumping75k, other15k | net=−20k | Negative means modeled depletion; absolute aquifer exhaustion date cannot be calculated. |
| SIM-06 | negative precipitation/pumping, area0, fraction1.1, years0 or101 | HTTP422 | A successful response would violate input bounds. |
| SIM-07 | fraction1, years100 with otherwise valid finite inputs | Valid bounded result | It is an input boundary test, not a physically plausible scenario claim. |
| SIM-08 | submit unknown property or NaN/nonfinite number | HTTP422 | Do not turn invalid numeric input into a modeled value. |

For each case, change only the stated variables, preserve the response and compare against manual arithmetic. In the UI test controls, compare two scenarios, inspect annual/cumulative units and read every scientific limitation notice. A chart drawing successfully does not verify the calculation.

## Check scientific interpretation

Precipitation is not automatically recharge; recharge is not automatically exploitable yield; net storage is not directly water-table depth. This lumped annual balance omits spatial heterogeneity, lag, surface routing, detailed evapotranspiration and hydraulic feedbacks. [Hydrogeology atlas](../visual-atlas/hydrogeology.md) explains conceptual boundaries.

**Predict before running:** if area doubles but pumping volume stays fixed, which terms change? If instead pumping were expressed as mm over area, what additional conversion would be necessary? Explain the distinction before viewing another chart.
