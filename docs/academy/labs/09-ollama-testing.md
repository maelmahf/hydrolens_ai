# Lab09 — Inspect local inference without confusing service status with a model run

**Goal:** separate an HTTP daemon, installed weights, loaded model, embedding inference and answer generation.

```mermaid
sequenceDiagram
  autonumber
  box rgb(241,245,249) Gray
  participant C as curl/Python client
  end
  box rgb(243,232,255) Purple
  participant O as Ollama daemon
  end
  box rgb(255,237,213) Orange
  participant W as Local GGUF storage
  end
  box rgb(241,245,249) Gray
  participant R as CPU/Metal runner
  end
  C->>O: HTTP GET /api/tags (metadata only)
  O->>W: Read installed manifests
  O-->>C: Names,digests,quantization
  C->>O: HTTP POST /api/generate
  O->>W: Load weights if cold
  W-->>R: Quantized tensors
  R-->>O: Generated text + measured statistics
  O-->>C: NDJSON stream, final eval_count/eval_duration
  C->>O: keep_alive=0
  O->>R: Unload model
```

**Beginner view:** installed means the file exists; loaded means it occupies inference memory; available means the daemon answered a request. These are different states.

**Technical view:** the native Ollama process is separate from FastAPI. The application's [`model_slot()`](../../../backend/app/rag/ollama.py) serializes its own calls with a15s admission and240s overall deadline, but independent clients can still compete. Final calls request unloading. The current8GB Apple Silicon configuration should not run large models concurrently. `/api/infrastructure` reports service/model/hardware metadata; it does not itself benchmark generation.

## OLL01 — Safe metadata checks

```bash
ollama --version
ollama list
curl --fail http://127.0.0.1:11434/api/tags
curl --fail http://127.0.0.1:11434/api/ps
curl --fail http://127.0.0.1:11434/api/show -H 'Content-Type: application/json' \
  -d '{"model":"qwen2.5:1.5b"}'
```

Do not paste the entire model template/license as if it were a benchmark. Record tag/digest, parameter size, quantization and loaded-model size. `/api/ps` may legitimately be empty after the application unloads a model; that is not evidence the model is missing.

## OLL02 — One small actual direct request

Only execute when the academy is not doing another model experiment. This consumes the already installed small model; no download is needed.

```bash
curl -N --fail http://127.0.0.1:11434/api/generate \
 -H 'Content-Type: application/json' \
 -d '{"model":"qwen2.5:1.5b","prompt":"Explain groundwater recharge in one sentence. Do not invent measurements.","stream":true,"keep_alive":0,"options":{"temperature":0,"seed":42,"num_ctx":2048,"num_predict":48}}'
```

**Expected:**multiple JSON lines with response fragments and a final`done=true` statistics record. This direct prompt is not RAG and has no scientific source citations. Its output must not be presented as an evidence-grounded HydroLens answer. Distinguish request failure, empty text, truncated output and completed inference.

## OLL03 — Read the performance fields

Final `eval_count / (eval_duration/1e9)` gives model-reported generation tokens/s. `prompt_eval_duration` measures prompt processing, not generation. `load_duration` contributes to cold-start latency. Wall time also includes transport, scheduling and client processing. The first NDJSON line may contain no text; time-to-first-token starts at the first nonempty generated fragment. See [benchmark lab](10-model-benchmarking.md).

## OLL04 — Observe resources without forcing exhaustion

Use Activity Monitor on macOS and filter processes for`ollama`/the runner. Record actual CPU/memory snapshots and distinguish systemwide memory pressure from one process's resident set. `curl /api/ps` supplies model/VRAM residency metadata; on Apple Silicon unified memory is not a separate discrete GPU allocation. GPU utilization is not provided by the current application API; do not invent a percentage. Linux NVIDIA operators may use `nvidia-smi` only on a supported host.

## Permission-gated failures: do not execute by default

Stopping shared Ollama, killing a runner, changing global model configuration or allocating enough memory to trigger pressure is disruptive and requires explicit approval. Safer alternatives are the existing protocol tests and an isolated API whose`OLLAMA_URL` points to a deliberately closed local test port, started separately by the lab owner. Never modify the running production API environment. A missing model tag can be tested through a separate direct request and should fail visibly; do not let a script auto-download a substitute.

Expected application behavior for unavailable local inference is503 with no cloud fallback. Restore the original isolated configuration, verify`/api/tags`, then rerun one known supported question. Preserve actual errors/logs and mark unexecuted scenarios as not run.

Primary reference: [Ollama API documentation](https://docs.ollama.com/api) and the installed source adapter above.

## Evidence and safety boundary

Use only the separate academy API at `http://127.0.0.1:8011` and its recorded lab database. The normal application on ports3000/8000 must remain untouched. Read the lab runtime manifest before commands. Never infer a successful run from an example response. Current execution evidence belongs in [the academy report](../TEST_REPORT.md) and `../results/`; "not run" is a valid result.

The original test document is [test-aquifer.pdf](../fixtures/test-aquifer.pdf), dedicated to CC0. Every numerical fact and station identifier in it is **synthetic**. It supplies no geographical positions, temperature, regional population or real field measurements.
