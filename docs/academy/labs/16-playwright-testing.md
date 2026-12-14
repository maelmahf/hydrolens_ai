# Lab16 — Inspect the real interface and separate browser contracts from inference

**Goal:** observe requests, forms, state transitions and source passages on the running isolated application, with screenshots and actual console/network evidence.

```mermaid
sequenceDiagram
  autonumber
  box rgb(241,245,249) Gray
  participant T as Playwright browser
  end
  box rgb(219,234,254) Blue
  participant W as Lab Next.js UI
  end
  box rgb(220,252,231) Green
  participant A as Lab FastAPI
  end
  box rgb(255,237,213) Orange
  participant D as Lab PostgreSQL
  end
  T->>W: HTTP GET page, keyboard/navigation/forms
  W->>A: HTTP /api/* validated requests
  A->>D: Isolated lab rows only
  D-->>A: Persisted results
  A-->>W: JSON / verified SSE
  W-->>T: Rendered labels,charts,source cards
  T->>T: Assert displayed values, capture screenshots/errors
```

**Beginner view:** a component file can look correct while its button fails in a browser. A screenshot can look correct while its source data is fake. You need both observed interactions and source/backend comparison.

**Technical view:** production UI calls are in [`frontend/lib/contracts.ts`](../../../frontend/lib/contracts.ts), [`chat.ts`](../../../frontend/lib/chat.ts), research route components and [`PassageViewer`](../../../frontend/components/passage-viewer.tsx). The original test suite uses actual local servers, but its citation fixture deliberately intercepts responses with synthetic UI data. That contract test is not model evidence. The academy's browser script must use the isolated API and preserve actual responses for upload/chat/citation proof.

## PW01 — CLI-first manual inspection

The installed Playwright skill uses the bundled wrapper. From the repository root:

```bash
command -v npx
bash /Users/user/.codex/skills/playwright/scripts/playwright_cli.sh --help
bash /Users/user/.codex/skills/playwright/scripts/playwright_cli.sh open http://127.0.0.1:3011/observatory
bash /Users/user/.codex/skills/playwright/scripts/playwright_cli.sh snapshot
```

Read the fresh snapshot before using its element references. After navigation or a major state change, snapshot again. Use actual discovered references for`click`,`fill`,`select` and screenshot commands; do not copy an old`e12` into a new page and assume it is still the same control. The reference IDs are session-specific. No production service should be stopped to make this lab convenient.

## PW02 — Actual journey checklist

| ID | Actions | Backend/source verification | Failure condition |
|---|---|---|---|
|PW-NAV|Visit`/`,`/observatory`,`/library`,`/assistant`,`/simulator`,`/infrastructure`.|Each page loads; no uncaught JS error.|404, broken navigation or placeholder presented as implemented.|
|PW-ENV|Filter real NASA dates; export CSV/GeoJSON; restore default selection.|Compare row count/units/data kind with`GET /api/environment`; point is not a station.|Displayed totals disagree, synthetic data mislabeled real, coordinates wrong.|
|PW-PDF|Upload the3-page synthetic fixture in Library; confirm indexing; repeat upload.|Actual201 response, stored hash/ID/pages/chunks in lab DB.|Model503 treated as success, duplicate rows, changed page attribution.|
|PW-CHAT|Ask a supported self-contained question; inspect model/latency; open citation.|Actual SSE response; UUID/page/excerpt membership check.|Fabricated citation, source dialog points elsewhere, no model call falsely presented as inference.|
|PW-NONE|Ask temperature/population questions.|Record actual`abstained` and citations, not assumed correctness.|Irrelevant quotation presented as an answer.|
|PW-SIM|Set the fixture-equivalent balance inputs and compare independent arithmetic.|`POST /api/simulate` JSON; units and conceptual-model notice.|Silent unit mismatch or treating scenario as calibrated forecast.|
|PW-MOBILE|Use a narrow viewport and keyboard navigation; test RTL/dark mode.|Table can scroll inside its region; form controls remain usable.|Page-level overflow, obscured controls or keyboard trap.|
|PW-ERROR|Use invalid form inputs/unsupported file only in lab.|Actual422/error message; normal valid input still works afterward.|Error hidden, stale success state or broken recovery.|

Screenshots belong in `docs/academy/screenshots/`; raw PNGs are actual captures. An annotated SVG wrapper can add numbered callouts and API/source references while preserving the captured image underneath. It is an annotation, not a fabricated UI. A synthetic fixture visible in an actual screenshot remains synthetic data.

## PW03 — Network and console classification

Record`pageerror`, browser console errors and failed requests. Distinguish application API failures from optional external OpenStreetMap tile/network failures. A basemap failure is relevant but does not mean the local RAG model is down. Record response statuses and endpoint paths without private headers/tokens. Never save credentials in screenshots or browser traces.

The script `docs/academy/scripts/browser_lab.mjs` is a reproducible academy artifact; inspect its CLI help before running. Its output must include test counts, URLs, actual response validation and failures. Do not rerun a model-heavy sequence while another inference experiment is active.

## PW04 — Explain a screenshot

For each numbered annotation, answer: which component rendered it, which API supplied its data, which backend function processed it and which database/source provided the value? Use [`visual-atlas/frontend-architecture`](../visual-atlas/frontend-architecture.md) and [`rag-workflows`](../visual-atlas/rag-workflows.md) to trace the answer.

**Executed evidence:** the first model-enabled run recorded 23 passed/3 failed. One failure was a strict locator selecting two identical empty-state messages; the harness now targets `p.hl-state`, and a separate nonmodel run observed the empty state successfully (15 passed/0 failed/1 model-phase skipped). Keeping one result per original check gives **24 passed/2 genuine semantic failures**. The original model responses remain unchanged in [browser-lab.json](../results/browser-lab.json); the independent recheck is [browser-navigation.json](../results/browser-navigation.json). No additional inference was used for that recheck.

**Evidence note:** current run counts, screenshot list and failures are in [TEST_REPORT.md](../TEST_REPORT.md). This guide deliberately does not assert a new pass count merely because the commands exist.

## Evidence and safety boundary

Use only the separate academy API at `http://127.0.0.1:8011` and its recorded lab database. The normal application on ports3000/8000 must remain untouched. Read the lab runtime manifest before commands. Never infer a successful run from an example response. Current execution evidence belongs in [the academy report](../TEST_REPORT.md) and `../results/`; "not run" is a valid result.

The original test document is [test-aquifer.pdf](../fixtures/test-aquifer.pdf), dedicated to CC0. Every numerical fact and station identifier in it is **synthetic**. It supplies no geographical positions, temperature, regional population or real field measurements.
