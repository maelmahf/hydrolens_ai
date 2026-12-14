#!/usr/bin/env bash
#SBATCH --job-name=hydrolens-sim
#SBATCH --cpus-per-task=1
#SBATCH --mem=1G
#SBATCH --time=00:05:00
#SBATCH --output=slurm-%x-%j.out
# EXAMPLE ONLY: not submitted to a cluster. This conceptual calculation does not need a GPU.
set -euo pipefail
: "${SLURM_SUBMIT_DIR:=$PWD}"
cd "$SLURM_SUBMIT_DIR"
# Activate the project's Python environment before submission, or select the site's supported Python.
python3 - <<'PY'
import json
from backend.app.simulation import Scenario, simulate
results = []
for coefficient in [0.05, 0.10, 0.15, 0.20]:
    scenario = Scenario(precipitation_mm=300, recharge_coefficient=coefficient,
                        area_km2=10, pumping_m3=400000, inflow_m3=0,
                        other_discharge_m3=0, outflow_m3=0, years=10)
    results.append({'recharge_coefficient': coefficient, 'result': simulate(scenario)})
print(json.dumps({'data_kind': 'modeled', 'calibration': 'none; educational conceptual model',
                  'sensitivity': results}, indent=2, default=lambda value: value.model_dump()))
PY
