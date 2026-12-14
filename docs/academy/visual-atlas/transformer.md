# Transformer fundamentals: from tokens to a next-token distribution

Conceptual explanation of model internals. HydroLens calls an installed model; it does not implement or train a Transformer.

The atlas teaches execution and boundaries; it does not replace current run evidence in [TEST_REPORT.md](../TEST_REPORT.md). Colors follow the [atlas legend](README.md#visual-language).

## Tokenization, token embeddings and next-token prediction

**Status:** Conceptual decoder-style teaching model.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 T["1. Text prefix"]:::sci --> I["2. Tokenizer: integer token ids"]:::ai
 I --> E["3. Token embeddings + position information"]:::ai
 E --> B["4. Repeated attention and feed-forward blocks"]:::ai
 B --> L["5. Vocabulary logits"]:::ai
 L --> S["6. Softmax / temperature / sampling"]:::ai
 S --> N["7. Next token"]:::ai
 N -->|"Append token and repeat until stop"| T

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** A language model repeatedly predicts a next token from a prefix. Tokens are often word pieces, not complete words, so character counts and token counts are not interchangeable.

**Technical view.** A decoder applies causal attention so a token does not attend to future tokens. A context window bounds token positions available to the computation, including instructions and retrieved content. Softmax converts logits z_i into exp(z_i)/sum_j exp(z_j); a numerically stable implementation subtracts the maximum logit. Temperature rescales logits before sampling; temperature0 is a greedy/deterministic-style runtime setting, not the literal division z/0. Model selection JSON is constrained by a schema, but semantic correctness still needs evaluation.

**Trace the numbered steps:**

1. Count tokenizer IDs using a model-aware tool, not whitespace.
2. Distinguish token embeddings from the final text embedding used for retrieval.
3. Identify the finite context budget.
4. Observe actual output-token counts and stop conditions in Ollama statistics.

**Actual source boundary:** [backend/app/rag/ollama.py](../../../backend/app/rag/ollama.py); [backend/app/rag/answer.py](../../../backend/app/rag/answer.py); [scripts/benchmark_ollama.py](../../../scripts/benchmark_ollama.py).

## Q, K and V make attention a weighted information lookup

**Status:** Conceptual mathematics; values are not HydroLens model weights.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 X["1. Input hidden-state matrix X"]:::ai --> Q["2a. Q = XWq"]:::ai
 X --> K["2b. K = XWk"]:::ai
 X --> V["2c. V = XWv"]:::ai
 Q --> S["3. Scores QKᵀ / sqrt(dk) + causal mask"]:::ai
 K --> S
 S --> A["4. Row-wise softmax attention weights"]:::ai
 A --> O["5. Weighted sum: attention × V"]:::ai
 V --> O
 O --> H["6. Parallel heads concatenate, then project"]:::ai

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** A query asks what information is useful now. Keys describe what each location offers. Values are the information mixed together using the attention weights.

**Technical view.** Attention(Q,K,V)=softmax(QKᵀ/sqrt(d_k)+mask)V. Softmax runs over candidate key positions for each query row. Multiple heads use different projections, not simply duplicate copies of one score matrix. Residual connections, normalization and the feed-forward network are important parts of a complete block but are omitted from this focused lookup diagram. Attention weights are not causal proof that the model understood or scientifically verified a passage.

**Trace the numbered steps:**

1. Write the dimensions of X, Q, K and V.
2. Form a query-key score matrix.
3. Apply the mask before normalization.
4. Check each softmax row sums to1.
5. Multiply weights by V and identify what information moved.

**Actual source boundary:** [backend/app/rag/ollama.py](../../../backend/app/rag/ollama.py); [docs/MODEL_FINGERPRINTS.json](../../../docs/MODEL_FINGERPRINTS.json).

## KV cache trades recomputation for memory

**Status:** Conceptual runtime behavior; cache layout belongs to Ollama/model backend.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 P["1. Prompt tokens"]:::ai --> F["2. Prefill: compute layer keys/values"]:::ai
 F --> C[("3. KV cache by layer/token")]:::store
 N["4. Next token"]:::ai --> D["5. Decode with cached past keys/values"]:::ai
 C --> D
 D -->|"6. Append this token's keys/values"| C
 C --> M["Longer context uses more cache memory"]:::danger

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** The runtime can reuse information from earlier tokens instead of recomputing the whole prefix on every step. That saved work consumes memory.

**Technical view.** KV memory depends on layer count, sequence length, KV head count, head dimension, cache precision and batch/concurrency. Grouped-query attention can have fewer KV heads than query heads. Weight quantization does not by itself specify KV-cache precision. The repository sets num_ctx 4096 for selection and the benchmark can choose a different context; it does not expose or measure every internal allocation.

**Trace the numbered steps:**

1. Separate prefill from decode timing.
2. Hold the model and prompt fixed.
3. Increase context in a small controlled experiment.
4. Observe residency and latency without claiming sampled residency equals total host peak.

**Actual source boundary:** [backend/app/rag/ollama.py](../../../backend/app/rag/ollama.py); [scripts/benchmark_ollama.py](../../../scripts/benchmark_ollama.py).

The [Transformers KV-cache explanation](https://huggingface.co/docs/transformers/main/en/cache_explanation) provides the reuse mechanism; this is a conceptual reference, not a HydroLens dependency.

## Primary reference

[Vaswani et al., Attention Is All You Need](https://arxiv.org/abs/1706.03762) is the source of the attention formulation and original architecture. It is not a claim that the installed Qwen variant has every detail of the original encoder-decoder model. [Ollama chat statistics](https://docs.ollama.com/api/chat) distinguish prompt and generation processing times.


## Predict before testing

Draw the smallest failing arrow in this chapter. What observable response, row or log would distinguish that failure from a neighboring component failure? Write your prediction before opening the linked lab.
