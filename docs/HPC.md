# Local inference benchmarking and HPC examples

## Status and resource choice

The development machine was detected as Apple Silicon arm64 with 8 GB RAM. Use native macOS Ollama for Metal acceleration, one loaded model at a time, and a small quantized instruction model (`qwen2.5:1.5b`) with local `embeddinggemma:300m-qat-q4_0` embeddings. The embedding tag explicitly selects the 300M QAT Q4 variant. A 2048-token context and sequential workloads are conservative starting settings, not optimality claims. Set `OLLAMA_NO_CLOUD=1` on the inference server process; setting it only on the batch HTTP client does not reconfigure a running server. No SLURM cluster or NVIDIA GPU was available for validation of these examples. Native PostgreSQL 15 with pgvector 1.0.0 was separately migrated and tested by the main implementation; that native result does not establish container execution.

## Benchmark

The standard-library `scripts/benchmark_ollama.py` invokes real streamed `/api/generate` calls. It records model digest and quantization from Ollama, settings/seed/prompt, a cold run after unload, configured warmups, warm runs, wall latency, time to first generated text, final Ollama token counts/durations and tokens per second. It samples `/api/ps` for resident model/VRAM size. Unavailable measurements remain null rather than becoming invented zeros.

```bash
python3 scripts/benchmark_ollama.py --models qwen2.5:1.5b \
  --context 2048 --tokens 128 --warmup 1 --runs 3 \
  --out .hydrolens/benchmark.json
```

To compare quantizations, pull the exact supported tags explicitly, then pass several `--models` tags; they run sequentially and unload after use. Preserve digests because tags can change. Different context lengths, output lengths, prompts, caches and hardware invalidate naive throughput comparisons. Compare quality/groundedness separately using the evaluation suite before choosing solely on speed.

Model residency sampled every 250 ms is not total host/server RSS or a guaranteed continuous peak. Client hardware metadata may differ from a remote Ollama server. An actual maximum-memory study needs OS/device profiling tools on the inference host. This script deliberately does not claim those measurements from client-process memory.

## Portable SLURM examples

All files under `infrastructure/slurm/` are examples, not records of completed jobs:

| Job | Default allocation | Behavior |
|---|---|---|
| `embeddings.sbatch` | 4 CPUs, 8 GB, 30 min | Embeds JSONL records (`id`, `text`) through a permitted Ollama service and writes a new JSONL output. |
| `benchmark.sbatch` | 4 CPUs, 8 GB, 30 min | Runs the same measured local benchmark with the chosen service/model. |
| `simulation.sbatch` | 1 CPU, 1 GB, 5 min | Runs the implemented deterministic conceptual simulator for four recharge coefficients. |

Activate the project Python environment and configure Ollama inside an allocated node according to site policy. The examples do not assume a module name, account, partition, GPU model or permission to start daemons. For GPU inference, request resources at submission using the site's accepted form (for example `--gres=gpu:1` only where supported), then verify actual accelerator utilization; allocation alone does not prove acceleration.

```bash
bash -n infrastructure/slurm/embeddings.sbatch
bash -n infrastructure/slurm/benchmark.sbatch
bash -n infrastructure/slurm/simulation.sbatch
# Only on the target cluster, with a valid account and partition:
sbatch --test-only --account=YOUR_ACCOUNT --partition=YOUR_PARTITION infrastructure/slurm/benchmark.sbatch
sbatch --account=YOUR_ACCOUNT --partition=YOUR_PARTITION infrastructure/slurm/benchmark.sbatch
```

`sbatch --test-only` validates scheduling constraints but does not execute a workload. Record the completed job ID, allocation, logs and `sacct` outcome before labeling a configuration cluster-tested. Syntax checks alone do not establish cluster execution, GPU acceleration or scientific calibration.

## Validation evidence

- All shell scripts and `.sbatch` files: `bash -n`/`sh -n` passed.
- Benchmark `--help` and Python compilation: passed.
- A local mock HTTP integration check verified streamed response handling, model metadata, token-throughput calculation and cold/warm output structure. This is a protocol test, not measured model performance.
- The simulation workload was executed directly in a local shell and independently checked for expected annual balances (−250,000, −100,000, 50,000 and 200,000 m³/year). This establishes local calculation behavior, not scheduler execution.
- Actual model runs, if executed later, are recorded in the project evaluation/progress records and generated benchmark JSON, not invented here.
- SLURM submission and GPU execution: not run (no cluster access).

Official sources: [Ollama streaming generation statistics](https://docs.ollama.com/api/generate), [running-model memory metadata](https://docs.ollama.com/api/ps), [Docker NVIDIA prerequisites](https://docs.ollama.com/docker).
