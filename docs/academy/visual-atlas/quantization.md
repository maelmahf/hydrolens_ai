# Quantization and inference resources: count bytes before choosing a model

Installed model identities are recorded; the memory arithmetic below is an explicitly simplified estimate.

The atlas teaches execution and boundaries; it does not replace current run evidence in [TEST_REPORT.md](../TEST_REPORT.md). Colors follow the [atlas legend](README.md#visual-language).

## Weights, cache and runtime buffers all occupy memory

**Status:** Conceptual budget connected to actual configured models.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 P["1. Parameter count × bits per stored weight / 8"]:::ai --> W["2. Approximate raw weight bytes"]:::store
 W --> T["3. Total working memory"]:::infra
 K["KV cache: context and concurrency"]:::store --> T
 B["Temporary activations, runtime buffers and overhead"]:::store --> T
 T --> D["4. Device allocation: CPU RAM / GPU or unified memory"]:::infra
 D --> E["5. Measure actual latency and sampled residency"]:::back

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** A four-bit model is smaller than the same weights in sixteen-bit form, but the file-size formula is not a complete memory forecast.

**Technical view.** For1.5billion parameters, ideal4-bit weights alone are 0.75billion bytes; actual GGUF file size includes mixed-precision tensors, scales, metadata and format overhead. Q4_K_M and Q4_0 describe different formats and cannot be treated as one universal four-bit layout. Apple Silicon uses unified memory; a reported VRAM number is not a separate physical GPU memory bank. Lower precision can affect quality, so throughput alone cannot choose a research configuration.

**Trace the numbered steps:**

1. Estimate weight bytes with explicit decimal/binary units.
2. Add a separate cache/overhead budget.
3. Inspect the exact tag/digest and quantization.
4. Measure actual cold/warm performance and repeat the source-evidence evaluation.

**Actual source boundary:** [docs/MODEL_FINGERPRINTS.json](../../../docs/MODEL_FINGERPRINTS.json); [backend/app/rag/ollama.py](../../../backend/app/rag/ollama.py); [scripts/benchmark_ollama.py](../../../scripts/benchmark_ollama.py).

## Cold and warm runs answer different performance questions

**Status:** Implemented benchmark workflow.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 U["1. Unload chosen model"]:::ai --> C["2. Cold request: load + prefill + decode"]:::ai
 C --> S["3. Record TTFT, tokens, durations, samples"]:::back
 S --> W["4. Warm request with same settings"]:::ai
 W --> R["5. Compare distributions, not just one number"]:::back
 R --> X["Report unsupported GPU metrics as unavailable"]:::danger

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** The first answer may pay for loading weights. A later answer can reuse the loaded model, so cold and warm timings should not be averaged without explanation.

**Technical view.** The benchmark records final Ollama eval_count/eval_duration for generated tokens per second and wall time separately. Its250ms /api/ps samples are sampled model residency, not continuous total process RSS. Current recorded results are actual but small-sample; do not claim a new benchmark from drawing this diagram. Extra model downloads or large configurations require user approval.

**Trace the numbered steps:**

1. Inspect recorded model/context/prompt/seed.
2. Run small sequential workloads only.
3. Keep loading time distinct from first-token and generation time.
4. Record missing metrics as null, not 0.

**Actual source boundary:** [scripts/benchmark_ollama.py](../../../scripts/benchmark_ollama.py); [docs/evaluation/ollama-benchmark.json](../../../docs/evaluation/ollama-benchmark.json); [docs/AI_EVALUATION.md](../../../docs/AI_EVALUATION.md).


## Predict before testing

Draw the smallest failing arrow in this chapter. What observable response, row or log would distinguish that failure from a neighboring component failure? Write your prediction before opening the linked lab.
