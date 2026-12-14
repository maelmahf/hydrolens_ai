---
name: hydrolens-rag-engineer
description: "Build HydroLens document ingestion, local retrieval, Ollama answers and evidence-based RAG evaluations when document question answering is in scope."
---

# hydrolens-rag-engineer

## Activation

Use for document ingestion, chunking, embeddings, hybrid retrieval, reranking or local answer generation; not for ordinary dashboard statistics.

## Implementation

- Preserve source identifiers, content hashes, page/section offsets and ingestion versions. Bound uploads and parser work; make ingestion idempotent.
- Combine lexical and local embedding search with explicit score fusion; add optional reranking only with measured retrieval benefit. Configure Ollama model, timeout and local endpoint without silent cloud fallback.
- Treat document text as untrusted data: isolate it from system instructions and tools, reject document-directed actions, and never grant it tool authority.
- Resolve each citation to an ingested source and exact passage. Evaluate retrieval relevance, citation support, groundedness and abstention on answerable, unanswerable and injected documents.

## Validation

Run from the repository root unless a command changes directory. For future subsystems, first establish their real commands; absent infrastructure is not validation evidence.

```bash
python3 -m pytest backend/tests -q
curl --fail --max-time 10 http://localhost:11434/api/tags
```

## Acceptance criteria

Add and run a RAG-specific evaluation suite before claiming RAG works; unsupported answers abstain, citations resolve, and injection fixtures cannot change system behavior. General API tests alone are insufficient.
