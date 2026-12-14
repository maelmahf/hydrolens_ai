---
name: hydrolens-hpc
description: "Create HydroLens portable SLURM jobs and local LLM performance benchmarks when cluster execution or model resource evaluation is requested."
---

# hydrolens-hpc

## Activation

Use for SLURM, CPU/GPU allocation, quantization or LLM benchmarks; not for general local development.

## Implementation

- Parameterize partition, account, time, memory, CPU and GPU resources; avoid assuming a site-specific GPU flag or module name. Align launcher concurrency with allocated resources.
- Record model digest, quantization, hardware, context size, batch size, warmup, seed, throughput, latency and peak host/device memory; distinguish cold from warm runs.
- Compare quality and groundedness alongside quantization speed and memory. Label generated cluster configurations untested until submitted and completed on the target cluster.

## Validation

Run from the repository root unless a command changes directory. For future subsystems, first establish their real commands; absent infrastructure is not validation evidence.

```bash
bash -n path/to/changed-job.sh
sbatch --test-only path/to/changed-job.sh
```

## Acceptance criteria

Replace example paths with actual changed jobs. Syntax validation is separate from scheduler validation and completed-job evidence; local benchmarks report reproducible settings and measured memory.
