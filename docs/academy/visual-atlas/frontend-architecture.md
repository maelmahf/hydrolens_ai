# Frontend architecture: state becomes a scientific view

Implemented Next.js App Router client views; no separate component-test runner is inferred.

The atlas teaches execution and boundaries; it does not replace current run evidence in [TEST_REPORT.md](../TEST_REPORT.md). Colors follow the [atlas legend](README.md#visual-language).

## An environmental filter produces a new chart and table

**Status:** Implemented.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 R["1. App Router research page"]:::front --> P["2. Providers: language, RTL, theme, token"]:::front
 P --> Q["3. TanStack Query request state"]:::front
 Q -->|"HTTP GET /api/environment"| A["API"]:::back
 A -->|"4. JSON records and provenance"| Z["Zod response validation"]:::front
 Z -->|"5a. Selected records"| C["Recharts and accessible table"]:::front
 Z -->|"5b. WGS84 query point"| M["MapLibre and layer controls"]:::front
 Q -->|"pending / empty / error"| E["Visible loading and recovery states"]:::danger

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** A filter changes which data are displayed. Data are checked before the graph receives them, and the graph has a table so the numbers remain inspectable.

**Technical view.** The research pages use TanStack Query and Zod contracts. Theme/language/token state is distinct from scientific data. Date selection, dataset selection and import can change records; coordinates describe a dataset query point, never an invented monitoring station. JSX escapes source text rather than rendering uploaded HTML.

**Trace the numbered steps:**

1. Load the route and its JavaScript.
2. Read the provider state.
3. Observe the actual /api request and its response.
4. Check records and source metadata in the same response.
5. Compare table values and chart units before interpreting a visual pattern.

**Actual source boundary:** [frontend/app/(research)/observatory/page.tsx](../../../frontend/app/%28research%29/observatory/page.tsx); [frontend/components/providers.tsx](../../../frontend/components/providers.tsx); [frontend/lib/contracts.ts](../../../frontend/lib/contracts.ts); [frontend/components/study-map.tsx](../../../frontend/components/study-map.tsx).

## A citation dialog has its own focus lifecycle

**Status:** Implemented.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, sans-serif","primaryColor":"#eef2ff","primaryTextColor":"#172033","lineColor":"#64748b"}}}%%
flowchart LR
 C["1. Citation card: stored chunk id"]:::front -->|"Click View source"| D["2. Native dialog opens"]:::front
 D -->|"GET /api/documents/id/chunks"| A["3. Authorized stored text"]:::back
 A -->|"JSON physical pages and chunk ids"| F["4. Filter cited page"]:::front
 F --> H["5. Highlight and focus exact chunk"]:::front
 H -->|"Escape or Close"| C

classDef front fill:#dbeafe,stroke:#2563eb,color:#172554
classDef back fill:#dcfce7,stroke:#15803d,color:#14532d
classDef store fill:#ffedd5,stroke:#d97706,color:#7c2d12
classDef ai fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
classDef sci fill:#cffafe,stroke:#0891b2,color:#164e63
classDef infra fill:#f1f5f9,stroke:#64748b,color:#334155
classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

```

**Beginner view.** The source button takes you to stored evidence, not a model-written link. Keyboard focus should move into the actual cited passage.

**Technical view.** The viewer queries by document ID, filters to the physical PDF page and uses the citation chunk ID for aria-current/focus. Native dialog semantics support keyboard dismissal. Clearing the chat view clears browser state, not backend Conversation rows.

**Trace the numbered steps:**

1. Select a source card.
2. Wait for actual chunk records.
3. Match chunk ID and physical page.
4. Use Escape and verify focus/visibility recovery.

**Actual source boundary:** [frontend/components/passage-viewer.tsx](../../../frontend/components/passage-viewer.tsx); [frontend/app/(research)/assistant/page.tsx](../../../frontend/app/%28research%29/assistant/page.tsx); [frontend/lib/contracts.ts](../../../frontend/lib/contracts.ts).


## Predict before testing

Draw the smallest failing arrow in this chapter. What observable response, row or log would distinguish that failure from a neighboring component failure? Write your prediction before opening the linked lab.
