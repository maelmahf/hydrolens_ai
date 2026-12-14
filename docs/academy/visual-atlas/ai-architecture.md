# AI architecture: learned weights, local inference, source evidence

Implemented local embedding/selection adapters with conceptual AI fundamentals; no model training is implemented in this repository.

The atlas teaches execution and boundaries; it does not replace current run evidence in [TEST_REPORT.md](../TEST_REPORT.md). Colors follow the [atlas legend](README.md#visual-language).

## AI, machine learning and deep learning are nested ideas

**Status:** Conceptual taxonomy; HydroLens consumes trained models.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 A["1. AI: systems performing tasks associated with intelligence"]:::ai --> M["2. ML: learn a mapping from examples"]:::ai
 M --> D["3. Deep learning: layered neural representations"]:::ai
 D --> T["4. Transformer models used through Ollama"]:::ai
 R["Rule-based validation and deterministic tools"]:::back -->|"also part of the application, not learned"| A

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** Not every useful part of an AI application is itself a neural network. Validation and water-balance arithmetic are ordinary explicit programs.

**Technical view.** A neuron can be written a=activation(Wx+b); a multilayer network composes these mappings. Training adjusts weights against an objective, while inference evaluates already chosen weights. HydroLens does not train Qwen or EmbeddingGemma and must not claim the published paper models were reproduced.

**Trace the numbered steps:**

1. Separate a programmed rule from a learned mapping.
2. Identify where weights came from.
3. Distinguish training data/model weights from uploaded RAG documents.
4. Trace the adapter rather than looking for a training loop that does not exist.

**Actual source boundary:** [backend/app/rag/ollama.py](../../../backend/app/rag/ollama.py); [backend/app/simulation/__init__.py](../../../backend/app/simulation/__init__.py); [docs/MODEL_FINGERPRINTS.json](../../../docs/MODEL_FINGERPRINTS.json).

## Training changes weights; RAG changes supplied evidence

**Status:** Conceptual comparison with the implemented RAG branch.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 TD["1a. Training examples"]:::sci --> OPT["2a. Loss and gradient optimizer"]:::ai
 OPT --> W["3a. Updated model weights"]:::ai
 W --> INF["4. Inference on current input"]:::ai
 DOC["1b. Permitted uploaded document"]:::sci --> RET["2b. Chunk, embed and retrieve"]:::back
 RET --> CTX["3b. Source passages in prompt"]:::ai
 CTX --> INF
 INF --> SEL["5. Model-selected passage id"]:::ai
 SEL --> VAL["6. Server-owned source answer"]:::back

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** Uploading a paper does not teach new facts into the model weights. It gives the application evidence to retrieve during a later request.

**Technical view.** Fine-tuning can alter task behavior/weights and requires a training/evaluation workflow; RAG indexes external content and supplies runtime context. Neither alone guarantees truth. The current selector emits an identifier under a JSON schema; the backend supplies unchanged chunk text and verified metadata.

**Trace the numbered steps:**

1. Mark the only arrows that modify weights.
2. Follow the actual upload/index route.
3. Inspect the prompt evidence.
4. Check that the output ID is permitted before showing source text.

**Actual source boundary:** [backend/app/rag/ingest.py](../../../backend/app/rag/ingest.py); [backend/app/rag/retrieval.py](../../../backend/app/rag/retrieval.py); [backend/app/rag/answer.py](../../../backend/app/rag/answer.py).

## Native Ollama keeps model execution separate from the application

**Status:** Implemented local default; cloud path is not used.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 A["1. API model admission deadline"]:::back --> L["2. Serialized model lock"]:::ai
 L --> E["3a. POST /api/embed: EmbeddingGemma Q4"]:::ai
 L --> G["3b. POST /api/chat: Qwen Q4_K_M"]:::ai
 E --> M["4. Native Ollama runtime / Metal or CPU"]:::ai
 G --> M
 M -->|"5. Vectors or NDJSON model output"| A
 A --> U["6. Final keep_alive=0 unload"]:::ai
 C["Cloud inference endpoint"]:::danger -.->|"No automatic fallback"| A

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** FastAPI speaks HTTP to a local model server. A missing model is a visible failure, not permission to send a private paper to a cloud service.

**Technical view.** The adapter has a 15-second queue deadline and 240-second operation deadline. Embedding batches keep the same model alive between batches and unload at the end; generation unloads at completion. Native Apple Silicon inference can use Metal. CPU compatibility does not mean equivalent speed; the benchmark must measure the actual host.

**Trace the numbered steps:**

1. Inspect /api/tags without starting generation.
2. Identify the configured exact model tag/digest.
3. Observe one sequential request.
4. Verify final model residency rather than assuming a cloud or GPU execution path.

**Actual source boundary:** [backend/app/rag/ollama.py](../../../backend/app/rag/ollama.py); [backend/app/settings.py](../../../backend/app/settings.py); [scripts/benchmark_ollama.py](../../../scripts/benchmark_ollama.py).

## Primary references

[Ollama embeddings protocol](https://docs.ollama.com/api/embed) and [chat protocol](https://docs.ollama.com/api/chat) define the transport; they do not establish a particular model's scientific accuracy. The [original Transformer paper](https://arxiv.org/abs/1706.03762) explains attention-based model architecture, not a training implementation inside HydroLens.


## Predict before testing

Draw the smallest failing arrow in this chapter. What observable response, row or log would distinguish that failure from a neighboring component failure? Write your prediction before opening the linked lab.
