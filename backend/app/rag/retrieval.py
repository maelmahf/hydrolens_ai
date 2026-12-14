"""Reciprocal rank fusion; PostgreSQL vector and full text, explicit small SQLite fallback."""

import math
import re
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from ..db import Chunk, Document
from ..settings import EMBEDDING_MODEL
from .ollama import embeddings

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
    "about",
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
    session: AsyncSession, question: str, document_id: str | None, top_k: int
):
    query_vector = (await embeddings([question]))[0]
    base = (
        select(Chunk, Document)
        .join(Document, Chunk.document_id == Document.id)
        .where(Document.embedding_model == EMBEDDING_MODEL)
    )
    if document_id:
        base = base.where(Chunk.document_id == document_id)
    if session.bind.dialect.name == "postgresql":
        distance = Chunk.embedding.cosine_distance(query_vector)
        vector_rows = (await session.execute(base.order_by(distance).limit(30))).all()
        ts = func.to_tsvector("simple", Chunk.text)
        tq = func.to_tsquery("simple", " | ".join(sorted(terms(question))))
        lexical_rows = (
            await session.execute(
                base.where(ts.op("@@")(tq))
                .order_by(func.ts_rank(ts, tq).desc())
                .limit(30)
            )
        ).all()
    else:
        rows = (await session.execute(base.limit(2000))).all()
        vector_rows = sorted(
            rows,
            key=lambda row: cosine(row.Chunk.embedding, query_vector),
            reverse=True,
        )[:30]
        qterms = terms(question)
        lexical_rows = sorted(
            [r for r in rows if terms(r.Chunk.text) & qterms],
            key=lambda r: len(terms(r.Chunk.text) & qterms),
            reverse=True,
        )[:30]
    scores = {}
    candidates = {}
    for ranked in (vector_rows, lexical_rows):
        for rank, row in enumerate(ranked):
            scores[row.Chunk.id] = scores.get(row.Chunk.id, 0) + 1 / (60 + rank + 1)
            candidates[row.Chunk.id] = row
    ranked = sorted(candidates.values(), key=lambda r: scores[r.Chunk.id], reverse=True)
    # A conservative multilingual similarity gate. Calibrate on the recorded evaluation corpus.
    return [
        (r.Chunk, r.Document, cosine(r.Chunk.embedding, query_vector))
        for r in ranked[:top_k]
        if cosine(r.Chunk.embedding, query_vector) >= 0.35
    ]
