# Scientific simulation: close a transparent water balance

Implemented deterministic educational model, not calibrated groundwater forecasting or MODFLOW execution.

The atlas teaches execution and boundaries; it does not replace current run evidence in [TEST_REPORT.md](../TEST_REPORT.md). Colors follow the [atlas legend](README.md#visual-language).

## Annual volumetric balance is a conservation calculation

**Status:** Implemented.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 P["1. Precipitation mm/year"]:::sci --> U["2. Divide by 1000 to metres"]:::back
 A["1. Area km² × 1,000,000 to m²"]:::sci --> R["3. Recharge = depth × area × fraction"]:::back
 U --> R
 F["Recharge coefficient 0..1"]:::sci --> R
 R --> B["4. Annual balance: recharge + inflow - pumping - discharge - outflow"]:::back
 B --> C["5. Constant forcing × years: cumulative m³"]:::back
 C --> V["6. Comparison and sensitivity chart"]:::front
 N["Not groundwater depth or calibrated forecast"]:::danger -.-> C

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** Put all annual inputs and outputs into the same volume units before subtracting them. A negative result is modeled storage loss under those assumptions.

**Technical view.** The code computes precipitation_mm/1000 × area_km2× 1,000,000 × recharge_coefficient. Additional fluxes are annualm³. Multiplying a fixed annual balance by year is a constant-forcing scenario, not time-dependent hydrogeology. Converting storage volume into water-level change would require additional geometry/storage parameters and a justified model.

**Trace the numbered steps:**

1. Validate finite nonnegative inputs and positive area.
2. Convert depth and area before multiplying.
3. Add inflow and subtract all separate outputs.
4. Check the sign of annual balance.
5. Scale only under the stated constant-forcing assumption.

**Actual source boundary:** [backend/app/simulation/__init__.py](../../../backend/app/simulation/__init__.py); [frontend/app/(research)/simulator/page.tsx](../../../frontend/app/%28research%29/simulator/page.tsx); [backend/tests/test_research.py](../../../backend/tests/test_research.py).

## Sensitivity is different from a probability forecast

**Status:** Implemented three-coefficient sensitivity; future calibrated adapter boundary.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 S["1. Fixed scenario inputs"]:::sci --> L["2a. coefficient -0.05 clipped to0"]:::back
 S --> M["2b. chosen coefficient"]:::back
 S --> H["2c. coefficient +0.05 clipped to1"]:::back
 L --> R["3. Compare annual storage changes"]:::front
 M --> R
 H --> R
 F["Future calibrated model adapter / MODFLOW"]:::infra -.->|"Requires data, calibration and independent validation"| R

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** Sensitivity asks what happens when an assumption changes. It does not say how likely that assumption is.

**Technical view.** The implementation varies the recharge coefficient by ±0.05, clips to[0,1] and removes duplicate values. It does not sample a probability distribution or calibrate to real heads. The pure Scenario→result interface is a boundary where a future validated model could be introduced; no MODFLOW call exists today.

**Trace the numbered steps:**

1. Hold every other input fixed.
2. Change only the recharge fraction.
3. Check clipping at 0 and 1.
4. Explain why three deterministic cases are not a confidence interval.

**Actual source boundary:** [backend/app/simulation/__init__.py](../../../backend/app/simulation/__init__.py); [frontend/app/(research)/simulator/page.tsx](../../../frontend/app/%28research%29/simulator/page.tsx); [infrastructure/slurm/simulation.sbatch](../../../infrastructure/slurm/simulation.sbatch).


## Predict before testing

Draw the smallest failing arrow in this chapter. What observable response, row or log would distinguish that failure from a neighboring component failure? Write your prediction before opening the linked lab.
