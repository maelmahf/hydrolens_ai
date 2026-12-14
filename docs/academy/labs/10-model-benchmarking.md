# Lab10 — Measure cold/warm inference and understand what was measured

**Goal:** collect reproducible local timings without mistaking a single short run for a universal performance claim.

```mermaid
flowchart LR
  S["1. Fixed tag/digest,prompt,seed,context"]:::ai --> U["2. Unload existing runner"]:::infra
  U --> C["3. Cold request: load + prompt + generation"]:::ai
  C --> W["4. Warm request: same loaded model"]:::ai
  W --> J["5. Store actual NDJSON statistics + wall clocks"]:::db
  J --> A["6. Compare timings; state sampling limits"]:::science
  W -->|"keep_alive=0"| U
  classDef ai fill:#f3e8ff,stroke:#9333ea,color:#581c87
  classDef infra fill:#f3f4f6,stroke:#6b7280,color:#111827
  classDef db fill:#ffedd5,stroke:#ea580c,color:#7c2d12
  classDef science fill:#cffafe,stroke:#0891b2,color:#164e63
```

**Beginner view:** the first request can include reading weights and preparing a runner. A second request may reuse that work. Neither speed alone nor a successful response proves scientific answer quality.

**Technical view:** [`benchmark_ollama.py`](../../../scripts/benchmark_ollama.py) checks installed tags, records the digest/quantization, unloads before a cold run, performs configured warmups/runs and unloads afterward. It uses a monotonic wall clock and the first nonempty generated fragment for first-token time. A background sampler queries`/api/ps` every250ms. Those samples are model residency, not full host RSS, continuous peak memory or a GPU utilization percentage.

## BENCH01 — Write your prediction before measuring

Which should differ more between cold and warm requests: first-token latency or generation tokens/s? Why? Keep your answer hidden from the result table until you have committed to a prediction.

```bash
.venv/bin/python scripts/benchmark_ollama.py --models qwen2.5:1.5b \
  --context 2048 --tokens 64 --runs 1 --warmup 0 \
  --out docs/academy/results/ollama-benchmark.json
```

This executes one cold and one warm request, using an already installed1.5B model and a small output cap. Do not run alongside RAG ingestion/evaluation. It does not download models. Larger models, many repetitions, long contexts or memory stress require the operator's explicit resource approval.

## BENCH02 — Verify the arithmetic yourself

```bash
.venv/bin/python - <<'PYCODE'
import json
from pathlib import Path
p=Path('docs/academy/results/ollama-benchmark.json')
x=json.loads(p.read_text())
print(x['created_at'],x['client_hardware'],x['settings'])
for model in x['models']:
    print(model['model'],model.get('digest'),model.get('details'))
    for name,run in [('cold',model.get('cold'))]+[(f'warm-{i+1}',r) for i,r in enumerate(model['runs'])]:
        if run: print(name,run['wall_latency_seconds'],run['time_to_first_token_seconds'],run['tokens_per_second'],run['output_tokens'],run['sampled_peak_model_size_bytes'])
PYCODE
```

The output cap64 is a maximum; the model may stop earlier. Preserve actual token count. A32-token run and a512-token run are not comparable simply because both expose tokens/s. Changing context from2048 to4096 is one controlled configuration experiment; keep the same model/prompt/seed and run it sequentially only if resources remain safe. Changing the model requires explicit installation/approval if not already present.

## Historical baseline versus new academy measurements

The prior native project run in [the project evaluation](../../AI_EVALUATION.md) observed a cold2.827s/warm0.680s wall latency, first text2.186s/0.032s and about48 generated tokens/s. That is **historical evidence from a specific short run**, not a prediction for the current academy environment. Use the current timestamped academy result file before making a present-tense claim. The static site's charts must label whether they display current academy output, historical measured data or an illustrative calculation.

## Missing measurements and honest interpretation

`load_duration` and `server_total_duration` are available. The current benchmark retains prompt token count but does not retain the raw`prompt_eval_duration` or`eval_duration` fields in its output; obtain them from a separate small raw `/api/generate` capture if you need prompt/generation seconds independently. CPU utilization and OS-wide memory pressure require external sampling; neither is implied by `/api/ps`. GPU utilization is unavailable on this API unless a supported host tool measures it. Do not manufacture missing values as zero.

**Interview question:** if a model has faster tokens/s but worse source-selection accuracy, which configuration is preferable for this research prototype? Justify the answer using both quality and resource evidence.

## Evidence and safety boundary

Use only the separate academy API at `http://127.0.0.1:8011` and its recorded lab database. The normal application on ports3000/8000 must remain untouched. Read the lab runtime manifest before commands. Never infer a successful run from an example response. Current execution evidence belongs in [the academy report](../TEST_REPORT.md) and `../results/`; "not run" is a valid result.

The original test document is [test-aquifer.pdf](../fixtures/test-aquifer.pdf), dedicated to CC0. Every numerical fact and station identifier in it is **synthetic**. It supplies no geographical positions, temperature, regional population or real field measurements.
