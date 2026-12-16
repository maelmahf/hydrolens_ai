# RAG repair and verification — December 16, 2026

## Outcome and root causes

The exact question now produces a generated scientific answer with distinct model families, phase-specific GPR metrics, multivariate ANN comparison and separate bivariate ANN results. All inference ran against native local Ollama, not an external AI API. The 1.5B model remains the default; 3B was downloaded and actually tested under the user's authorization.

**Ollama was working before the fix.** The previous system explicitly asked it to choose one source ID, with a schema limiting selection to one passage and an 80-token output budget. The server then substituted the entire raw chunk as the answer. `generation_performed=true` meant that the selector ran, not that a scientific answer was generated. This was the primary extractive design, not a runtime fallback.

The question closely resembles the publication title, so its author/title/abstract chunk ranked first (cosine **0.814**). The top five omitted the key performance passages. Fixed-width chunks also flattened tables, separated antecedents from results and contained running headers. A long-context synthesis prototype then mixed multivariate and bivariate metrics, and a nested quote-copying prototype produced repetitive/invalid output. Those attempts were rejected or corrected; final correctness is established by the saved final responses, not the prototypes.

## Original publication and expected answer

The unmodified, CC BY 4.0 original PDF was read locally and checked against the [publisher](https://link.springer.com/article/10.1007/s13201-024-02162-x). Its SHA-256 still matches the committed provenance. Tables 1 and 4 were rendered and visually inspected on physical pages 10 and 18. The full [source-grounded target](EXPECTED_ANSWER.md) records methodology, exact table values and contradictions. That target and the fact rubric are evaluation inputs only; they are never inserted into the RAG prompt or used to fabricate an answer.

- Applied families include linear regression, decision/regression trees, tree ensembles, support vector machines, Gaussian process regression and artificial neural networks (pp. 7–11).
- GPR: validation RMSE **64.37 m**, MAE **49.77 m**, R² **0.84**; independent test RMSE **61.15 m**, MAE **43.59 m**, R² **0.89** (Table 1/p. 10 and explicit prose/p. 11).
- The multivariate neural-network comparison reports **54.1 m** test RMSE on p. 19. Table 1 gives **54.14 m** and test R² **0.91** for the narrow ANN. The answer cites the p. 19 value; it does not claim every neural architecture has that result or that GPR has the lowest test RMSE.
- The distinct bivariate DEM/substrate ANN has test RMSE **72 m**. Prose pp. 18–19 reports R² **0.85**, whereas Table 4 gives **0.8586**. The answer cites the prose faithfully; this discrepancy and the source's inconsistent training-epoch descriptions are retained in the target notes. Published claims were not independently reproduced.

## Implementation

1. Keep the original 135 stored chunks, document hash, page numbers and IDs unchanged. No re-ingestion or citation-breaking migration is required.
2. Retain PostgreSQL vector/full-text RRF, broaden the bounded candidate pool from 30 to **100** per channel, and add generic methods/results intent, section and numerical-evidence reranking. Title/background text no longer dominates methods/results requests. Apply the **0.35 cosine floor before final selection**; default top-k is now **8** in API and browser. The floor alone does not establish relevance.
3. Apply explicit page restrictions before retrieval cutoffs. Remove publication/header/back-matter boilerplate from scientific context; retain metadata when explicitly requested. Use exact contiguous sentence/clause windows for factual questions. Remove near-duplicate passages.
4. For compound scientific questions, generate separate source-bound summaries instead of letting a small model combine an unordered flattened table context. Every summary has a deterministic source owner. Acronyms are expanded only from definitions literally present in that cited source.
5. Validate output shape, source identity/page/exact excerpt, numerical source membership and duplicate statements before releasing buffered SSE. Arithmetic requests abstain and point to deterministic tools; document content has no tool authority. Unknown/malformed/truncated output never silently becomes a raw excerpt.
6. Expose `answer_mode=generated|abstained` and retrieval diagnostics. `fallback_excerpt` is reserved for explicitly identified excerpts; old browser turns without the new field display as source excerpts. Current inference failure returns HTTP 503 or abstention, not a hidden extractive/cloud fallback.

Generation uses temperature 0, seed 42, context 8192 and at most 2048 output tokens per call. Local embedding and generation use are serialized within the single API process and unloaded between stages. These are measured development-corpus choices, not universal relevance or factuality guarantees.

## Before / after: exact requested question

> What machine learning and deep learning techniques were used to map the Al-Haouz-Mejjate aquifer geometry, and what were their results?

| Check | Before | After |
|---|---|---|
| Actual model activity | Local selector, 8 output tokens | Local scientific synthesis, 4 source-bound calls |
| Answer | Title, author names, dates and introductory abstract text | Six model families, correctly separated model/phase results |
| GPR independent test | Not answered | RMSE 61.15 m; MAE 43.59 m; R² 0.89 |
| Multivariate ANN comparison | Not answered | Test RMSE 54.1 m, as reported in cited prose |
| Bivariate ANN | Not answered | Test RMSE 72 m; reported prose R² 0.85 |
| Citations | 1, physical p. 1 | 4 unique chunks, physical pp. 11 and 19 |
| API wall latency in this recorded run | 7.41 s | 11.73 s |

The latency trade-off is explicit: producing and validating an answer takes more work than selecting an ID. These single requests are not a statistically controlled speed comparison. Full responses: [before.json](before.json), [after.json](after.json). The exact generated answer is:

```text
Methods: The distinct model families actually compared in this study are linear regression (LR), decision tree, support vector machine (SVM), Gaussian process regression (GPR), artificial neural network (ANN), and ensemble. [1]

Multivariate results: Model: Customized Rational Quadratic Gaussian Process Regression
Validation RMSE: 64.37 m
Validation MAE: 49.77 m
Validation R-squared: 0.84
Test RMSE: 61.15 m
Test MAE: 43.59 m
Test R-squared: 0.89 [2]

Multivariate neural network test RMSE: 54.1 m [3]

Bivariate results: The bivariate neural-network model had a test RMSE of 72 m and an R2 of 0.85. [4]
```

## Executed regression evidence

| Check | Result | Evidence |
|---|---|---|
| Backend pytest, with real PostgreSQL integration enabled | 81 passed, 0 failed, 0 skipped | [JUnit](backend-junit.xml), [log](backend-tests.log) |
| Real local RAG corpus | 20/20 answerability and source-integrity checks | [regression.json](regression.json) |
| Source-verified fact rubric | 20/20 passed, 0 failed | [fact-review.json](fact-review.json) |
| Emitted citation ID/page/excerpt matching | 19/19 valid; no duplicates within an answer | Same corpus; abstentions emit no citations |
| Synthetic missing temperature, missing population and cross-page arithmetic | 3/3 abstained | [synthetic-regression.json](synthetic-regression.json) |
| Actual browser, desktop and mobile | 2 passed; actual local inference, generated label, four source buttons, GPR passage, responsive layout, no uncaught page errors | [browser.json](browser.json), screenshots below |
| TypeScript strict typecheck / production build | Passed | Commands below; local execution logs retained in ignored runtime directory |

The 20 cases comprise the exact requested question plus 15 existing answerable questions and four unsupported/adversarial questions. Two deterministic-tool cases in the older evaluation corpus are not included in this RAG-only total. Backend tests include mocked inference paths and one real PostgreSQL integration; the real-model corpus and browser runs are separate evidence. Counts overlap and must not be added into a single test total.

The original two Academy defects are now covered: missing temperature abstains, and document-based arithmetic cannot be mistaken for an answer. The deterministic simulator remains the route for calculations. Earlier browser harness failures were corrected (awaiting the asynchronously loaded library and using the combobox's accessible role/name); those were not counted as successful app tests. A production server was also restarted after a rebuild to avoid stale client chunks.

## 3B test on the actual 8 GB Mac

| Model | Actual local outcome | Sampled model residency |
|---|---|---:|
| qwen2.5:1.5b Q4_K_M | Correct four-part answer; retained default | 1.27 GiB |
| qwen2.5:3b Q4_K_M | Correct four-part answer | 2.16 GiB |

[1.5B record](probe-1.5b.json), [3B record](probe-3b.json), actual prompts/raw outputs in `raw-1.5b.json` and `raw-3b.json`, [model fingerprints](../../MODEL_FINGERPRINTS.json). Sampling is one-second Ollama API residency, not continuous peak process RSS or GPU utilization. A production build overlapped part of the final 3B measurement, so its latency/free-memory samples are not a controlled comparison. No out-of-memory failure occurred, but 3B left less memory headroom. There is no demonstrated factual-coverage advantage on this small test. The 3B weights use the Qwen Research License, not the 1.5B model's Apache 2.0 license; see [official model information](https://ollama.com/library/qwen2.5:3b).

## Reproduce

Run from the repository root with native Ollama, PostgreSQL, the seeded permitted paper, and the API/web running locally. Evaluator authentication reads the local `.env`/`API_TOKEN` without printing it.

```bash
.venv/bin/python -m pytest backend/tests -q
# To include the isolated PostgreSQL integration, privately set TEST_POSTGRES_URL.
.venv/bin/python scripts/evaluate_rag_synthesis.py --api http://127.0.0.1:8000
.venv/bin/python scripts/review_rag_regression.py docs/evaluation/rag-fix/regression.json --out docs/evaluation/rag-fix/fact-review.json
npm --prefix frontend run typecheck
npm --prefix frontend run build
RAG_LIVE=1 npm --prefix frontend exec -- playwright test --config=frontend/playwright.rag.config.ts
```

The evaluator writes source excerpts and model answers, so use a permitted public/synthetic corpus for shareable artifacts. The live browser config targets the running native app and never starts, clears or drops a production database. The baseline `scripts/evaluate_rag.py` measures extractive excerpt containment and remains historical; use the new synthesis evaluator for the new answer mode.

## Evidence images and limits

[Desktop answer](desktop-answer.png), [desktop citation](desktop-citation.png), [mobile answer](mobile-answer.png), [mobile citation](mobile-citation.png).

Exact source membership and numerical membership do not prove semantic entailment, correct units, model/value binding or source truth in every case. The development corpus was used during debugging and is not a held-out benchmark. Sparse source data, contradictory publication passages, fragmented PDF tables, multilingual phrasing and multi-document scope remain relevant limitations. Select the intended publication in Document scope when reproducing this case. The resulting answer is a concise summary, not a reproduction of every Table 1 row or an independent groundwater model validation.
