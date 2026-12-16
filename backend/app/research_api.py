from datetime import date
import hashlib
import json
import platform
from typing import Annotated
import httpx
import psutil
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field, ConfigDict
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from .db import get_session, Document, Chunk, Conversation, ClimateDataset
from .settings import EMBEDDING_MODEL, OLLAMA_MODEL, OLLAMA_URL, MAX_UPLOAD_BYTES
from .rag import ingest, ollama
from .rag.answer import answer
from . import environment
from .simulation import Scenario, simulate

from .research_schemas import DocumentOut, ChunkOut, AnswerOut, EnvironmentalOut

router = APIRouter(prefix="/api")
Session = Annotated[AsyncSession, Depends(get_session)]


class Question(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    question: str = Field(min_length=3, max_length=2000)
    document_id: str | None = Field(default=None, pattern=r"^[a-f0-9-]{36}$")
    top_k: int = Field(default=8, ge=1, le=8)


def document_json(d):
    return {
        key: getattr(d, key)
        for key in (
            "id",
            "title",
            "filename",
            "status",
            "pages",
            "chunk_count",
            "doi",
            "source_url",
            "license",
            "embedding_model",
            "source_metadata",
        )
    }


@router.get("/documents", response_model=list[DocumentOut])
async def documents(session: Session):
    return [
        document_json(d)
        for d in (
            await session.scalars(
                select(Document).order_by(Document.created_at.desc()).limit(100)
            )
        ).all()
    ]


@router.post("/documents", status_code=201, response_model=DocumentOut)
async def upload(
    session: Session,
    file: UploadFile = File(...),
    title: str = Form(default="", max_length=300),
    doi: str | None = Form(default=None, max_length=200, pattern=r"^10\.\d{4,9}/\S+$"),
    source_url: str | None = Form(
        default=None, max_length=1000, pattern=r"^https?://[^\s]+$"
    ),
    license: str = Form(
        default="User-provided; rights not independently verified", max_length=300
    ),
):
    data = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, "Maximum upload is 8 MiB")
    try:
        name, chunks, metadata = await ingest.extract_async(data, file.filename or "")
    except ingest.ParserBusy as exc:
        raise HTTPException(503, str(exc)) from exc
    except (ingest.InvalidDocument, TimeoutError) as exc:
        raise HTTPException(422, str(exc) or "Extraction timed out") from exc
    digest = hashlib.sha256(data).hexdigest()
    existing = await session.scalar(select(Document).where(Document.sha256 == digest))
    if existing:
        return document_json(existing)
    try:
        vectors = await ollama.embeddings([part for _, part in chunks])
    except (httpx.HTTPError, ValueError, KeyError) as exc:
        raise HTTPException(
            503,
            "Local embedding model unavailable or invalid; start Ollama and pull the configured embedding model. No document was indexed.",
        ) from exc
    d = Document(
        sha256=digest,
        title=title.strip()
        or (
            metadata.get("title")
            if metadata.get("title", "") not in ("", "untitled")
            else name
        ),
        filename=name,
        status="indexed",
        pages=metadata.get("page_count", 1),
        source_metadata=metadata,
        chunk_count=len(chunks),
        doi=doi,
        source_url=source_url,
        license=license.strip() or "User-provided; rights not independently verified",
        embedding_model=EMBEDDING_MODEL,
    )
    try:
        session.add(d)
        await session.flush()
        session.add_all(
            [
                Chunk(
                    document_id=d.id,
                    position=i,
                    page=page,
                    text=part,
                    embedding=vectors[i],
                )
                for i, (page, part) in enumerate(chunks)
            ]
        )
        await session.commit()
    except IntegrityError as exc:
        await session.rollback()
        raise HTTPException(
            409, "Document already indexed by a concurrent request; refresh library."
        ) from exc
    return document_json(d)


@router.get("/documents/{document_id}/chunks", response_model=list[ChunkOut])
async def chunks(document_id: str, session: Session):
    if not await session.get(Document, document_id):
        raise HTTPException(404, "Document not found")
    return [
        {"id": c.id, "document_id": c.document_id, "page": c.page, "text": c.text}
        for c in (
            await session.scalars(
                select(Chunk)
                .where(Chunk.document_id == document_id)
                .order_by(Chunk.position)
            )
        ).all()
    ]


async def respond(q: Question, session: AsyncSession):
    if q.document_id and not await session.get(Document, q.document_id):
        raise HTTPException(404, "Document not found")
    if not await session.scalar(select(Document.id).limit(1)):
        result = {
            "answer": "No indexed documents are available. Upload a permitted PDF or TXT first.",
            "abstained": True,
            "citations": [],
            "model": OLLAMA_MODEL,
            "latency_ms": 0,
            "reason": "empty_library",
        }
    else:
        try:
            result = await answer(session, q.question, q.document_id, q.top_k)
        except (httpx.HTTPError, KeyError, ValueError) as exc:
            raise HTTPException(
                503, "Local inference unavailable. No cloud fallback was used."
            ) from exc
    record = Conversation(question=q.question, response=result)
    session.add(record)
    await session.commit()
    result["conversation_id"] = record.id
    return result


@router.post("/chat", response_model=AnswerOut)
async def chat(q: Question, session: Session):
    return await respond(q, session)


@router.post("/chat/stream")
async def chat_stream(q: Question, session: Session):
    # Validate the complete synthesis and source support before releasing buffered SSE.
    result = await respond(q, session)

    async def events():
        yield (
            "event: metadata\ndata: "
            + json.dumps({k: v for k, v in result.items() if k != "answer"})
            + "\n\n"
        )
        for part in result["answer"].splitlines(keepends=True):
            yield "event: text\ndata: " + json.dumps({"text": part}) + "\n\n"
        yield "event: done\ndata: {}\n\n"

    return StreamingResponse(
        events(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@router.get("/conversations")
async def conversations(session: Session):
    return [
        {
            "id": c.id,
            "question": c.question,
            "response": c.response,
            "created_at": c.created_at.isoformat(),
        }
        for c in (
            await session.scalars(
                select(Conversation).order_by(Conversation.created_at.desc()).limit(50)
            )
        ).all()
    ]


@router.get("/environment", response_model=EnvironmentalOut)
async def environmental_data(
    session: Session,
    start: date | None = None,
    end: date | None = None,
    dataset_id: str | None = None,
):
    if start and end and start > end:
        raise HTTPException(422, "Reversed dates")
    if dataset_id:
        dataset = await session.get(ClimateDataset, dataset_id)
        if not dataset:
            raise HTTPException(404, "Dataset not found")
        result = dict(dataset.payload)
    else:
        try:
            result = environment.cached_power()
        except (ValueError, OSError) as exc:
            raise HTTPException(
                503, "Cached environmental source unavailable or hash invalid"
            ) from exc
    result["records"] = [
        r
        for r in result["records"]
        if (not start or r["date"] >= start.isoformat())
        and (not end or r["date"] <= end.isoformat())
    ]
    return result


@router.post("/environment/import", status_code=201, response_model=EnvironmentalOut)
async def import_environment(
    session: Session,
    file: UploadFile = File(...),
    data_kind: str = Form(default="synthetic"),
    title: str = Form(default="User CSV import", max_length=200),
    latitude: float = Form(default=31.63, ge=-90, le=90),
    longitude: float = Form(default=-7.98, ge=-180, le=180),
):
    data = await file.read(1024 * 1024 + 1)
    try:
        payload = environment.from_csv(data, data_kind, title, latitude, longitude)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    d = ClimateDataset(name=title, payload=payload)
    session.add(d)
    await session.commit()
    return {**payload, "dataset_id": d.id}


@router.get("/environment/geojson")
async def geojson():
    p = environment.cached_power()["provenance"]
    return {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "geometry": {
                    "type": "Point",
                    "coordinates": [p["longitude"], p["latitude"]],
                },
                "properties": {
                    **p,
                    "role": "gridded_query_point",
                    "not_a_monitoring_station": True,
                },
            }
        ],
    }


@router.post("/simulate")
async def scenario(s: Scenario):
    return simulate(s)


@router.get("/infrastructure")
async def infrastructure(session: Session):
    available = False
    models = []
    try:
        async with httpx.AsyncClient(timeout=3) as client:
            response = await client.get(f"{OLLAMA_URL}/api/tags")
            response.raise_for_status()
            models = response.json().get("models", [])
            available = True
    except (httpx.HTTPError, ValueError):
        pass
    return {
        "ollama_available": available,
        "model": OLLAMA_MODEL,
        "embedding_model": EMBEDDING_MODEL,
        "models": models,
        "database": session.bind.dialect.name,
        "hardware": {
            "architecture": platform.machine(),
            "memory_total_bytes": psutil.virtual_memory().total,
            "memory_available_bytes": psutil.virtual_memory().available,
            "cpu_count": psutil.cpu_count(),
        },
        "generation_mode": "local scientific synthesis with exact source support; fail-closed abstention",
        "hpc_status": "not executed; examples only",
    }
