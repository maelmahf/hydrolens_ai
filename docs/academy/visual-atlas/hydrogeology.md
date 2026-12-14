# Hydrogeology: storage, flow and the limits of a dashboard

Conceptual hydrological explanations; no newly observed field measurements or invented monitoring sites.

The atlas teaches execution and boundaries; it does not replace current run evidence in [TEST_REPORT.md](../TEST_REPORT.md). Colors follow the [atlas legend](README.md#visual-language).

## Recharge is one pathway in the water cycle

**Status:** Conceptual; arrows show water fluxes, not measured magnitudes.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 C["1. Atmosphere / precipitation"]:::sci --> S["2. Land surface"]:::sci
 S -->|"Runoff"| R["River / lake"]:::sci
 S -->|"Infiltration"| U["3. Unsaturated zone"]:::sci
 U -->|"Percolation reaching saturated storage"| A["4. Aquifer recharge"]:::sci
 A -->|"Groundwater discharge"| R
 R -->|"Evaporation"| C
 U -->|"Plant uptake and evapotranspiration"| C
 A -->|"Pumping"| P["5. Human extraction"]:::sci

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** Rainfall is not the same as recharge. Some water runs off, returns to the air or remains in shallow soil before any reaches the aquifer.

**Technical view.** An aquifer is permeable saturated material capable of transmitting usable water. Storage and hydraulic head are different quantities. Recharge/discharge and flow paths depend on geology, time and boundaries. NASA precipitation is an estimated atmospheric forcing at a grid query, not a direct observation of recharge or groundwater level.

**Trace the numbered steps:**

1. Identify the water input.
2. Separate runoff and shallow-zone processes.
3. Define the saturated-zone control volume.
4. Identify discharge and pumping pathways.
5. Ask which fluxes were actually measured versus assumed.

**Actual source boundary:** [backend/app/simulation/__init__.py](../../../backend/app/simulation/__init__.py); [datasets/nasa_power_sample.provenance.json](../../../datasets/nasa_power_sample.provenance.json); [docs/DATA_SOURCES.md](../../../docs/DATA_SOURCES.md).

## Confined and unconfined aquifers need different interpretation

**Status:** Conceptual cross-section logic, not an Al-Haouz geological map.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart TB
 R["1. Recharge area at permeable outcrop"]:::sci --> U["2a. Unconfined aquifer: water table upper boundary"]:::sci
 R --> C["2b. Confined aquifer below lower-permeability layer"]:::sci
 U --> W["3a. Water-table monitoring well"]:::sci
 C --> H["3b. Piezometric head in confined well"]:::sci
 P["4. Sustained pumping"]:::sci --> D["5. Head decline / changing storage and discharge"]:::sci
 W --> D
 H --> D
 X["One well level is not whole-aquifer storage"]:::danger -.-> D

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** A well records conditions where it is screened. In a confined aquifer, the water level in the well represents pressure head and need not be the top of the saturated material.

**Technical view.** A confining layer restricts flow rather than being universally impermeable. Long-term pumping can change heads, storage and natural discharge; depletion cannot be diagnosed from one uncontextualized value. Screen depth, datum, measurement method/time and uncertainty belong in monitoring provenance. No actual station coordinates/depth time series are installed in the current app.

**Trace the numbered steps:**

1. Identify the aquifer type and well screen.
2. Specify elevation/depth datum and units.
3. Separate a local head observation from stored water volume.
4. Compare a time series with uncertainty and boundary conditions before claiming depletion.

**Actual source boundary:** [backend/app/tools.py](../../../backend/app/tools.py); [backend/app/service.py](../../../backend/app/service.py); [docs/LIMITATIONS.md](../../../docs/LIMITATIONS.md).

## Scientific uncertainty belongs beside the plotted number

**Status:** Implemented data-kind distinction; uncertainty propagation is conceptual.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 O["1a. Observation + method / calibration"]:::sci --> V["2. Provenance and quality review"]:::back
 E["1b. Gridded estimate + model assumptions"]:::sci --> V
 M["1c. Conceptual model + chosen parameters"]:::sci --> V
 S["1d. Synthetic fixture + explicit label"]:::sci --> V
 V --> C["3. Chart/table with units and limits"]:::front
 C --> I["4. Interpretation constrained by evidence"]:::back
 U["Measurement, parameter and structural uncertainty"]:::danger --> I

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** Four identical-looking numbers can mean very different things if one was measured, one estimated, one simulated and one invented for testing.

**Technical view.** Measurement uncertainty, input/parameter uncertainty and model-structure uncertainty are distinct. The current simulator provides sensitivity to recharge coefficient, not a calibrated probabilistic confidence interval. Source quotation integrity also differs from the truth or reproducibility of a published result. Do not turn a narrow source or point estimate into an aquifer-wide safety/forecast claim.

**Trace the numbered steps:**

1. Read data_kind before reading a trend.
2. Check units, date, source and missingness.
3. Identify assumptions and unmeasured terms.
4. State what conclusion the evidence cannot support.

**Actual source boundary:** [backend/app/environment.py](../../../backend/app/environment.py); [backend/app/models.py](../../../backend/app/models.py); [backend/app/simulation/__init__.py](../../../backend/app/simulation/__init__.py); [docs/RESEARCH.md](../../../docs/RESEARCH.md).

## Primary references

USGS explanations of [aquifers](https://www.usgs.gov/water-science-school/science/aquifers-and-groundwater), [groundwater flow](https://www.usgs.gov/water-science-school/science/groundwater-flow-and-water-cycle) and [depletion](https://www.usgs.gov/water-science-school/science/groundwater-decline-and-depletion) support these conceptual distinctions. They are not new measurements of the study aquifer.


## Predict before testing

Draw the smallest failing arrow in this chapter. What observable response, row or log would distinguish that failure from a neighboring component failure? Write your prediction before opening the linked lab.
