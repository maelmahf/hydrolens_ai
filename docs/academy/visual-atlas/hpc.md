# HPC and SLURM: an allocation is not a completed computation

Example workload scripts exist; actual scheduler/GPU execution is untested without a cluster.

The atlas teaches execution and boundaries; it does not replace current run evidence in [TEST_REPORT.md](../TEST_REPORT.md). Colors follow the [atlas legend](README.md#visual-language).

## A scheduler grants bounded resources to a job

**Status:** Conceptual HPC cluster topology.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 U["1. Researcher on login node"]:::front -->|"sbatch script and resource request"| S["2. Scheduler / queue"]:::infra
 S -->|"3. Allocation: CPUs, memory, time, optional GPU"| N["Compute node"]:::infra
 N -->|"4. Read permitted input"| D[("Shared or node-local storage")]:::store
 N --> E["5a. Embedding / benchmark service"]:::ai
 N --> M["5b. Deterministic simulation workload"]:::back
 E --> O["6. Logs, outputs and accounting"]:::infra
 M --> O
 X["Do not run heavy inference on an unallocated login node"]:::danger -.-> U

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** The scheduler gives a job a place and a resource budget. Asking for a GPU does not prove the program used it.

**Technical view.** The scripts request CPU, memory and wall time but intentionally do not assume a site-specific partition/account/module/GPU flag. Ollama must be permitted and reachable inside the allocation. Shared storage bandwidth and model-loading behavior can dominate a batch workload. Native Mac results cannot be relabeled as cluster results.

**Trace the numbered steps:**

1. Inspect site policy and script inputs.
2. Validate syntax and scheduler options separately.
3. Submit only with actual authorization/allocation.
4. Record job ID, hardware, logs and completed outcome.

**Actual source boundary:** [infrastructure/slurm/embeddings.sbatch](../../../infrastructure/slurm/embeddings.sbatch); [infrastructure/slurm/benchmark.sbatch](../../../infrastructure/slurm/benchmark.sbatch); [infrastructure/slurm/simulation.sbatch](../../../infrastructure/slurm/simulation.sbatch); [docs/HPC.md](../../../docs/HPC.md).

## SLURM state tells you where to investigate

**Status:** Conceptual scheduler lifecycle, not a recorded HydroLens job.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#f1f5f9","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
stateDiagram-v2
 [*] --> Pending: 1. sbatch accepted
 Pending --> Running: 2. Resources allocated
 Pending --> Cancelled: User or policy cancellation
 Running --> Completed: 3. Successful process exit
 Running --> Failed: Nonzero exit / dependency failure
 Running --> Timeout: Wall time limit
 Running --> OutOfMemory: Memory limit
 Completed --> [*]: 4. Verify output + accounting
 Failed --> [*]: Inspect logs before retry
 Timeout --> [*]: Reassess workload and allocation
 OutOfMemory --> [*]: Measure memory / reduce workload
 Cancelled --> [*]: Record cause
```

**Beginner view.** A queued job has not run. A completed shell process still needs its output checked before it counts as a scientific result.

**Technical view.** Submission validation, scheduler allocation, process exit and scientific acceptance are separate gates. sbatch --test-only does not execute a workload. GPU-memory failure can involve weights, context/KV cache, buffers and concurrency, so simply requesting a larger GPU is not the only possible fix. No artificial job ID or completion time should be invented.

**Trace the numbered steps:**

1. Distinguish pending from running.
2. Find the actual exit/state/accounting evidence.
3. Check output integrity and numerical expectations.
4. Change one resource/workload setting before a justified retry.

**Actual source boundary:** [docs/HPC.md](../../../docs/HPC.md); [scripts/benchmark_ollama.py](../../../scripts/benchmark_ollama.py); [infrastructure/slurm/simulation.sbatch](../../../infrastructure/slurm/simulation.sbatch).

## Primary reference

[SLURM job state codes](https://slurm.schedmd.com/job_state_codes.html) and [sbatch reference](https://slurm.schedmd.com/sbatch.html) define scheduler behavior. The repository examples are not evidence of access to a particular cluster.


## Predict before testing

Draw the smallest failing arrow in this chapter. What observable response, row or log would distinguish that failure from a neighboring component failure? Write your prediction before opening the linked lab.
