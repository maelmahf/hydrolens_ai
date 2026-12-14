#!/usr/bin/env bash
#SBATCH --job-name=hydrolens-bench
#SBATCH --cpus-per-task=4
#SBATCH --mem=8G
#SBATCH --time=00:30:00
#SBATCH --output=slurm-%x-%j.out
# EXAMPLE ONLY: not submitted to a cluster; GPU allocation flags are site-specific.
set -euo pipefail
: "${SLURM_SUBMIT_DIR:=$PWD}"
: "${OLLAMA_MODEL:=qwen2.5:1.5b}"
: "${OLLAMA_URL:=http://127.0.0.1:11434}"
export OLLAMA_URL
python3 "$SLURM_SUBMIT_DIR/scripts/benchmark_ollama.py" \
    --models "$OLLAMA_MODEL" --context 2048 --tokens 128 --warmup 1 --runs 3 \
    --out "benchmark-${SLURM_JOB_ID:-local}.json"
