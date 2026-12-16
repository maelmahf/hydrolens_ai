# Piezometer screenshot regression — December 16, 2026

## Verified answers

The indexed paper is **A Summary Analysis of Groundwater Vulnerability to Climate Variability and Anthropic Activities in the Haouz Region, Morocco**, Sustainability 2022, 14(22), 14865, DOI [10.3390/su142214865](https://www.mdpi.com/2071-1050/14/22/14865), CC BY 4.0. It is distinct from the aquifer-geometry paper used in the previous repair corpus.

1. **Six piezometers** were selected. Publisher section 3.2 and indexed physical PDF **page 4** explicitly state this; Table 1 on page 5 lists P01–P06.
2. **P03**, with an average annual groundwater-level decrease of **2.7 m/year** during **2006–2014**. Publisher section 5.3.3 and indexed physical PDF **page 9** give P03/P01/P06 rates of 2.7/1.4/0.8 m/year respectively. The other three reported rates are smaller.

These are reported study findings, not current field measurements or values calculated by HydroLens. Expected facts live only in the regression dataset/rubric and are never inserted into generation prompts.

## Actual failure

Both questions abstained despite relevant chunks already being retrieved. A generic lexical-overlap score selected a figure/location caption for the count question, and the date/introduction sentences for the decline question. The model then proposed unsupported values, which the existing numerical validator rejected. The source trace is preserved in `before-1.json` and `before-2.json`; this was a context-window failure, not missing indexed evidence.

## Change

- Prefer explicit count evidence near the requested noun over generic study/region/figure words.
- Prefer rate-bearing statements for decline/rate questions, while retaining the requested period in the same exact contiguous source window. The station-to-rate list remains intact.
- Canonicalize elementary number words and Unicode decimal digits for numerical source membership, e.g. source “Six” can support output “6”. This does not authorize arithmetic or novel numerical claims.
- Strip repeated Sustainability running headers at query time and recognize its section headings.
- Preserve stored text, chunk IDs, document records and physical pages; no re-ingestion or hardcoded answer was required. The cosine floor remains 0.35 and default top-k remains 8.

## Executed evidence

- New two-case corpus: **2/2** correct with **All indexed documents**, and **2/2** with the Sustainability document selected. Both answers have exact stored-source citations on pages 4/9. See `all-documents.json`, `document-scope.json` and `fact-review.json`.
- Existing geometry/scientific regression: **20/20** source-verified fact checks still pass. See `original-regression.json` and `original-fact-review.json`.
- Backend suite with actual PostgreSQL integration enabled: **85 passed, 0 failed, 0 skipped**. See `backend-tests.log` and `backend-junit.xml`.
- Strict TypeScript, Python compilation and Git whitespace checks passed.
- Live browser suite: **4 passed, 0 failed, 0 skipped** (the new piezometer journey and prior synthesis journey, each on desktop/mobile). the two screenshot questions use All indexed documents, check generated-answer labels, open the rate's supporting passage and verify responsive layout. Desktop/mobile images are `desktop.png` and `mobile.png`; the combined browser JSON is in `../rag-fix/browser.json`.

All generation and embedding requests used local Ollama with the existing 1.5B model. The regression is small development data, not a general guarantee of semantic entailment. Numerical membership and citation identity alone cannot establish every entity/value relationship; the two exact answers were also checked against the publisher and indexed source text.

## Reproduce

```bash
.venv/bin/python scripts/evaluate_rag_synthesis.py --api http://127.0.0.1:8000 --corpus datasets/rag_piezometer_evaluation.json --skip-exact --all-documents --out docs/evaluation/piezometer-fix/all-documents.json
.venv/bin/python scripts/evaluate_rag_synthesis.py --api http://127.0.0.1:8000 --corpus datasets/rag_piezometer_evaluation.json --skip-exact --out docs/evaluation/piezometer-fix/document-scope.json
.venv/bin/python scripts/review_rag_regression.py docs/evaluation/piezometer-fix/all-documents.json --out docs/evaluation/piezometer-fix/fact-review.json
RAG_LIVE=1 npm --prefix frontend exec -- playwright test --config=frontend/playwright.rag.config.ts
```

The native app, local model and indexed permitted paper must be available. Clear the displayed old messages and submit the questions again to see newly generated replies.
