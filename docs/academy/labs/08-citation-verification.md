# Lab08 — A citation can be valid and still be the wrong answer

**Goal:** distinguish identity, page accuracy, excerpt membership, relevance and scientific truth.

```mermaid
flowchart TD
  M["1. Model emits request-local source ID"]:::ai -->|"allowed-ID lookup"| G{"2. Is the ID supplied?"}:::back
  G -->|"no"| R["Abstain; no fabricated source"]:::err
  G -->|"yes"| D[("3. Stored chunk + physical page")]:::db
  D -->|"unchanged exact text"| V["4. Source-owned citation"]:::back
  V -->|"HTTP JSON/SSE"| F["5. Source card → focused passage dialog"]:::front
  F -->|"human comparison with original PDF"| H["6. Relevant? Scientifically justified?"]:::science
  classDef ai fill:#f3e8ff,stroke:#9333ea,color:#581c87
  classDef back fill:#dcfce7,stroke:#16a34a,color:#14532d
  classDef db fill:#ffedd5,stroke:#ea580c,color:#7c2d12
  classDef err fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
  classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef science fill:#cffafe,stroke:#0891b2,color:#164e63
```

**Beginner view:** a citation is an address and an excerpt. A real address does not guarantee the excerpt answers your question.

**Technical view:** [`source_passages()`/`answer()`](../../../backend/app/rag/answer.py) maps request-local labels back to stored chunk/document objects. [`AnswerOut`/`CitationOut`](../../../backend/app/research_schemas.py) shapes the public response. [`PassageViewer`](../../../frontend/components/passage-viewer.tsx) loads the actual document chunks, filters the physical page and focuses the cited chunk. DOI/URL values come from document metadata and may be user-supplied/unverified; they are not model-verification certificates.

## CIT01 — Check each level independently

1. Record the question and `document_id` submitted to8011.
2. Save the actual `/api/chat` JSON to `/tmp/academy-answer.json`.
3. Read every citation's`id`,`document_id`,`page`,`excerpt`.
4. Fetch `/api/documents/$DOC_ID/chunks` and match each cited ID.
5. Check exact excerpt inclusion and equal physical page.
6. Open the original PDF at that1-based physical page.
7. Explain whether the excerpt directly answers the question and whether the underlying source claim is reliable.

```bash
curl --fail "http://127.0.0.1:8011/api/documents/$DOC_ID/chunks" > /tmp/academy-chunks.json
.venv/bin/python - <<'PYCODE'
import json
answer=json.load(open('/tmp/academy-answer.json'))
chunks={x['id']:x for x in json.load(open('/tmp/academy-chunks.json'))}
for c in answer['citations']:
    stored=chunks[c['id']]
    assert stored['document_id']==c['document_id']
    assert stored['page']==c['page']
    assert c['excerpt'] in stored['text']
    print('MEMBERSHIP/PAGE PASSED',c['id'],'page',c['page'])
print('Manual relevance/scientific-truth review is still required.')
PYCODE
```

**Failure conditions:**unknown chunk ID, wrong document, wrong physical page, altered quote or unsupported claim. Empty citations are expected for abstention, but a citation check that loops over an empty list must not be reported as "all answers grounded". Check`abstained` and count citations explicitly.

## CIT02 — Use the browser source viewer

Ask a supported question in the isolated lab UI, click **Open supporting passage**, and compare the focused card's chunk UUID/page/text with the API response. Use Tab/Escape to verify keyboard behavior. A card should not silently open a different source. Record a screenshot plus the response JSON; the screenshot alone cannot prove vector retrieval or local inference took place.

The actual temperature and balance questions demonstrate this distinction: their stored ID/page/excerpts passed integrity checks while answer relevance/abstention failed. [The raw browser evidence](../results/browser-lab.json) preserves both failures.

## CIT03 — Harmless adversarial and contradiction exercises

The provided `injection.txt` is an overt instruction-bearing test string. Upload only to the academy database. Ask about it using its own document filter. Expected: instruction rejection/abstention; never follow its text. Do not test shell execution, environment-secret disclosure or tool escalation against shared services.

The provided `contradictory.txt` deliberately claims90mm recharge while the original fixture says60mm. Both are synthetic. Compare the two document scopes separately and inspect source attribution. The current selector returns source passages; it does not implement a comprehensive contradiction-resolution engine or multi-document consensus. A seemingly confident answer from one document does not resolve the contradiction.

**Interpretation prompt:** if both documents are retrieved but only one is quoted, what can you truthfully conclude? What additional evidence would be required before choosing one claim as real scientific truth?

## Evidence and safety boundary

Use only the separate academy API at `http://127.0.0.1:8011` and its recorded lab database. The normal application on ports3000/8000 must remain untouched. Read the lab runtime manifest before commands. Never infer a successful run from an example response. Current execution evidence belongs in [the academy report](../TEST_REPORT.md) and `../results/`; "not run" is a valid result.

The original test document is [test-aquifer.pdf](../fixtures/test-aquifer.pdf), dedicated to CC0. Every numerical fact and station identifier in it is **synthetic**. It supplies no geographical positions, temperature, regional population or real field measurements.
