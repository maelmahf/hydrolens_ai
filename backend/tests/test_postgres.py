"""Optional real PostgreSQL vector/FTS integration; isolated disposable schema."""

import asyncio
import os
from uuid import uuid4
import pytest
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
from backend.app.db import Base, Document, Chunk
from backend.app.rag import retrieval
from backend.app.settings import EMBEDDING_MODEL


@pytest.mark.skipif(
    not os.getenv("TEST_POSTGRES_URL"),
    reason="Set TEST_POSTGRES_URL for a real PostgreSQL/pgvector integration run",
)
def test_postgres_vector_fulltext_and_persistence(monkeypatch):
    async def embed(_):
        return [[1.0] + [0.0] * 767]

    monkeypatch.setattr(retrieval, "embeddings", embed)

    async def run():
        engine = create_async_engine(os.environ["TEST_POSTGRES_URL"])
        schema = "hydrolens_test_" + uuid4().hex
        scoped = engine.execution_options(schema_translate_map={None: schema})
        try:
            async with engine.begin() as connection:
                await connection.execute(text(f'CREATE SCHEMA "{schema}"'))
            async with scoped.begin() as connection:
                await connection.run_sync(Base.metadata.create_all)
            sessions = async_sessionmaker(scoped, expire_on_commit=False)
            async with sessions() as session:
                doc = Document(
                    sha256=uuid4().hex * 2,
                    title="Disposable PostgreSQL fixture",
                    filename="fixture.txt",
                    pages=1,
                    chunk_count=1,
                    license="synthetic test",
                    embedding_model=EMBEDDING_MODEL,
                )
                session.add(doc)
                await session.flush()
                session.add(
                    Chunk(
                        document_id=doc.id,
                        position=0,
                        page=1,
                        text="Groundwater recharge adds water to aquifer storage.",
                        embedding=[1.0] + [0.0] * 767,
                    )
                )
                await session.commit()
                docid = doc.id
            # A new session demonstrates committed persistence; uses actual vector + FTS SQL branches.
            async with sessions() as session:
                hits = await retrieval.retrieve(
                    session, "groundwater recharge", docid, 4
                )
                assert hits and hits[0][1].id == docid
                assert hits[0][2] == pytest.approx(1.0)
                assert hits[0][0].page == 1
        finally:
            async with engine.begin() as connection:
                await connection.execute(
                    text(f'DROP SCHEMA IF EXISTS "{schema}" CASCADE')
                )
            await engine.dispose()

    asyncio.run(run())
