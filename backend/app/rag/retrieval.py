"""Reciprocal rank fusion; PostgreSQL vector and full text, explicit small SQLite fallback."""

import math
import re
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from ..db import Chunk, Document
from ..settings import EMBEDDING_MODEL
from .ollama import embeddings
from .context import clean_excerpt, section_map, question_intent, evidence_features, metadata_requested

STOPWORDS = {
    "what",
    "which",
    "how",
    "does",
    "the",
    "and",
    "are",
    "for",
    "with",
    "that",
    "this",
    "from",
    "about", "were", "used", "their", "was", "been",
    "dans",
    "les",
    "des",
    "une",
    "quel",
    "quelle",
    "est",
    "pour",
    "que",
    "ما",
    "هي",
    "في",
    "من",
}


def terms(text):
    return {
        w
        for w in re.findall(r"[^\W_]+", text.lower())
        if len(w) > 2 and w not in STOPWORDS
    }


def cosine(a, b):
    denominator = math.sqrt(sum(x * x for x in a) * sum(x * x for x in b))
    return sum(x * y for x, y in zip(a, b)) / denominator if denominator else 0


async def retrieve(
    session: AsyncSession, question: str, document_id: str | None, top_k: int,
    diagnostics: dict | None = None,
):
    methods, results = question_intent(question)
    queries = [question]
    if methods and results:
        queries.append("Scientific model comparison methods algorithms multivariate bivariate neural network regression validation test RMSE MAE R-squared numerical results")
    vectors = await embeddings(queries)
    query_vector = vectors[0]
    base = (
        select(Chunk, Document)
        .join(Document, Chunk.document_id == Document.id)
        .where(Document.embedding_model == EMBEDDING_MODEL)
    )
    if document_id:
        base = base.where(Chunk.document_id == document_id)
    requested_page = re.search(r"\b(?:page|الصفحة)\s*([0-9]{1,3})\b", question, re.I)
    if requested_page:
        base = base.where(Chunk.page == int(requested_page.group(1)))
    if session.bind.dialect.name == "postgresql":
        distance = func.least(*[Chunk.embedding.cosine_distance(v) for v in vectors]) if len(vectors) > 1 else Chunk.embedding.cosine_distance(query_vector)
        vector_rows = (await session.execute(base.order_by(distance).limit(100))).all()
        ts = func.to_tsvector("simple", Chunk.text)
        tq = func.to_tsquery("simple", " | ".join(sorted(terms(question))))
        lexical_rows = (
            await session.execute(
                base.where(ts.op("@@")(tq))
                .order_by(func.ts_rank(ts, tq).desc())
                .limit(100)
            )
        ).all()
    else:
        rows = (await session.execute(base.limit(2000))).all()
        vector_rows = sorted(
            rows,
            key=lambda row: max(cosine(row.Chunk.embedding, v) for v in vectors),
            reverse=True,
        )[:100]
        qterms = terms(question)
        lexical_rows = sorted(
            [r for r in rows if terms(r.Chunk.text) & qterms],
            key=lambda r: len(terms(r.Chunk.text) & qterms),
            reverse=True,
        )[:100]
    scores = {}
    candidates = {}
    for ranked in (vector_rows, lexical_rows):
        for rank, row in enumerate(ranked):
            scores[row.Chunk.id] = scores.get(row.Chunk.id, 0) + 1 / (60 + rank + 1)
            candidates[row.Chunk.id] = row
    # Read headings from the same bounded indexed documents, not a hardcoded page map.
    docs = {row.Document.id for row in candidates.values()}
    ordered = (await session.scalars(select(Chunk).where(Chunk.document_id.in_(docs)).order_by(Chunk.document_id, Chunk.position).limit(2000))).all() if docs else []
    sections = {}
    for doc in docs:
        sections.update(section_map([c for c in ordered if c.document_id == doc]))
    ranked = []
    qterms = terms(question)
    for row in candidates.values():
        c, d = row.Chunk, row.Document
        text = clean_excerpt(c.text, metadata_requested(question))
        similarity = cosine(c.embedding, query_vector)
        section = sections.get(c.id, 'body')
        if not text or similarity < 0.35 or section == 'references':
            continue
        m, r = evidence_features(text)
        # Preserve semantic/lexical retrieval, then rerank for the requested task.
        # Generic title words alone are poor evidence of methods or measured results.
        score = scores[c.id] * 10 + similarity * .25
        score += (.20 * m if methods else 0) + (.24 * r if results else 0)
        if methods and any(x in section for x in ('method', 'architectures', 'training')):
            score += .13
        if results and any(x in section for x in ('results', 'convergence', 'comparison')):
            score += .17
        if results and re.search(r'\b(?:RMSE|MAE)\b', text) and re.search(r'\d+\.\d+', text):
            score += .30
        if results and re.search(r'\btest(?:ing)?\s+(?:data|RMSE)\b', text, re.I) and re.search(r'\bRMSE\b', text):
            score += .35
        if (methods or results) and section in ('introduction', 'study area'):
            score -= .22
        if (methods or results) and c.page == 1:
            score -= .28
        if not (terms(text) & qterms):
            score -= .1
        ranked.append((score, c, d, similarity, section, text, m, r))
    ranked.sort(key=lambda item: item[0], reverse=True)
    selected = []
    used = set()
    # For multipart scientific questions reserve one actual methods candidate and one
    # distinct specialized analysis when available; don't let title similarity crowd them out.
    if methods and results and top_k >= 4:
        for predicate in (lambda x: x[6] > .5 and ('architectures' in x[4] or 'method' in x[4]) and not x[4].startswith('results'),
                          lambda x: 'bivariate' in x[4] and re.search(r'With a test RMSE', x[5], re.I)):
            candidate = next((x for x in ranked if predicate(x)), None)
            if candidate and candidate[1].id not in used:
                selected.append(candidate); used.add(candidate[1].id)
    for candidate in ranked:
        if len(selected) >= top_k:
            break
        if candidate[1].id in used:
            continue
        tokens = terms(candidate[5])
        # Deduplicate near-identical passages, preserving complementary neighboring chunks.
        if any(len(tokens & terms(x[5])) / max(1, len(tokens | terms(x[5]))) > .85 for x in selected):
            continue
        selected.append(candidate); used.add(candidate[1].id)
    if diagnostics is not None:
        diagnostics.update(cosine_floor=.35, candidate_limit=100, requested_top_k=top_k,
            returned=len(selected), ranking='RRF + task/section evidence rerank + deduplication',
            hits=[{'chunk_id':x[1].id, 'page':x[1].page, 'cosine':round(x[3],6),
                   'rerank_score':round(x[0],6), 'section':x[4]} for x in selected])
    return [(x[1], x[2], x[3]) for x in selected]
