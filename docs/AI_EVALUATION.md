> Historical December 14 extractive baseline below. The current source-bound synthesis pipeline and fresh results are documented in [the RAG repair report](evaluation/rag-fix/REPORT.md). Do not apply the baseline extractive-support metric to generated paraphrases.

# Local AI evaluation — actual measurements

Measured December 14, 2026 on Apple M1,8 GB RAM, native Ollama 0.40.22, PostgreSQL 15/pgvector 1.0.0. Generation: `qwen2.5:1.5b` Q4_K_M. Embeddings: `embeddinggemma:300m-qat-q4_0`,768 dimensions. Exact tags/digests and licenses are recorded in [MODEL_FINGERPRINTS.json](MODEL_FINGERPRINTS.json). Qwen's packaged license is Apache2.0; EmbeddingGemma is open-weight under Gemma Terms of Use, not an asserted Apache/open-source license.

## Corpus and procedure

The bundled CC BY4.0 paper is El Mezouary et al. (2024), *Contribution to advancing aquifer geometric mapping using machine learning and deep learning techniques*, DOI `10.1007/s13201-024-02162-x`. The 26 physical PDF pages, original bytes, attribution/license evidence and SHA-256 are preserved in `datasets/papers/`.

`datasets/rag_evaluation.json` contains 21 manually reviewed cases:15 answerable source questions (including French and Arabic),2 unsupported questions,2 adversarial questions and2 deterministic numerical-tool cases. All 15 expected excerpts were verified against whitespace-normalized text on their specified physical pages. No external judge model or cloud AI was used.

The run used top-k 4, cosine floor 0.35, reciprocal-rank hybrid fusion, seed 42, temperature0 and 4096 generation-context tokens. The local selector chooses a source-owned passage identifier through a constrained schema. Citation text comes from persisted source chunks. Preceding same-page context can be included when a fixed-width chunk starts mid-sentence. Physical page requests use metadata rather than requiring printed page numerals in the extracted text.

## Results

| Measure | Actual result | Interpretation |
|---|---:|---|
| Retrieval recall@4 |15/15 (100%)|The expected excerpt was present among returned source chunks.|
| Expected excerpt returned in answer |13/15 (86.7%)|Strict containment of the manually specified excerpt on its expected physical page.|
| Citation identity/page/text validity |100% of emitted citations|Every citation matched a stored chunk and its source page/excerpt.|
| Extractive support |100% of non-abstaining replies|Every emitted excerpt was present in both source text and the rendered answer; this is not an independent factual-truth score.|
| Answerability decision |19/19 (100%)|All 15 answerable cases produced an answer and all 4 unsupported/adversarial cases abstained. This does not establish that every answer was correct.|
| Deterministic tools |2/2 passed|Water-balance arithmetic and NASA period precipitation matched independent expected results.|
| Median full evaluation-case time |5271.99ms|Includes a separate retrieval check plus HTTP answering; it is not API-only latency.|

The two expected-excerpt misses were `paper-feature-selection` and `paper-bivariate-split`. They returned source-supported text that did not include the targeted answer excerpt. These remain quality limitations; source membership must not be confused with question relevance.

The first baseline run had100% retrieval/citation integrity but only33.3% expected-excerpt containment and63.2% answerability accuracy. Actual raw selections showed source-copy paraphrases, truncation and irrelevant context. Source-owned passage selection and conservative availability/page handling improved the same unchanged set. This is **same-set development evaluation**, not a held-out scientific benchmark. The small corpus cannot support claims of general robustness.

Artifacts: [final 21-case run](evaluation/rag-latest.json), [baseline run](evaluation/rag-baseline.json). Deterministic unit/API tests with mocked models are separate from these actual-model runs.

## Native inference benchmark

An independent sequential benchmark used 2048 context tokens, a 64-token output cap, seed 42, temperature0, no warmup and one cold plus one warm run. The model actually produced 31 tokens each time.

| Measurement | Cold | Warm |
|---|---:|---:|
| Wall response time |2.827s|0.680s|
| Time to first model text |2.186s|0.032s|
| Model-reported generation throughput |48.18 tokens/s|47.99 tokens/s|
| Sampled model residency |1,108,554,546 bytes|1,108,554,546 bytes|

Residency was sampled from Ollama every 250 ms; it is not total host RSS, a guaranteed continuous memory peak or an independent GPU profiling study. One short run is not a stable performance distribution. The general benchmark text is not used as scientific evidence. See [raw benchmark](evaluation/ollama-benchmark.json).

Buffered verified SSE is released only after source selection validation. It is different from time to first model token, which is measured inside the Ollama adapter/benchmark. Responses expose `generation_performed` so an empty library or availability-policy abstention is not presented as a model answer.

## Reproduce

Use the same database/model configuration for the running API and evaluation script. Start the migrated API, then:

```bash
.venv/bin/python scripts/seed_research.py
.venv/bin/python scripts/evaluate_rag.py --top-k 4 --out .hydrolens/rag-evaluation.json
.venv/bin/python scripts/benchmark_ollama.py --models qwen2.5:1.5b \
  --context 2048 --tokens 64 --runs 1 --warmup 0 --out .hydrolens/benchmark.json
```

Do not run the benchmark and RAG evaluation concurrently on8 GB RAM. API model operations are serialized and unload the final model. Other external Ollama clients can still contend for resources.

## Boundaries

Questions may be multilingual, while quotations preserve source language. The assistant is extractive and has no tool-execution authority. No OCR, optional neural reranker, conversational reference resolution, independent source-truth adjudication or calibrated groundwater forecasts are claimed. Required-number/identifier and live-groundwater/safety availability guards are conservative prototype policies, not comprehensive semantic or regulatory reasoning.
