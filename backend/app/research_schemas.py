"""Public response contracts; uploaded metadata remains explicitly unverified."""

from typing import Literal
from pydantic import BaseModel, Field, ConfigDict


class DocumentOut(BaseModel):
    id: str
    title: str
    filename: str
    status: Literal["indexed"]
    pages: int = Field(ge=1)
    chunk_count: int = Field(ge=1)
    doi: str | None = None
    source_url: str | None = None
    license: str
    embedding_model: str
    source_metadata: dict = Field(default_factory=dict)


class ChunkOut(BaseModel):
    id: str
    document_id: str
    page: int = Field(ge=1)
    text: str


class CitationOut(BaseModel):
    id: str
    document_id: str
    title: str
    page: int = Field(ge=1)
    excerpt: str
    doi: str | None = None
    source_url: str | None = None


class AnswerOut(BaseModel):
    answer_mode: Literal["generated", "fallback_excerpt", "abstained"] = "abstained"
    retrieval: dict | None = None
    generation_performed: bool = False
    answer: str
    abstained: bool
    citations: list[CitationOut]
    model: str
    latency_ms: float = Field(ge=0)
    reason: str
    conversation_id: str | None = None
    metrics: dict | None = None


class EnvironmentalRecord(BaseModel):
    date: str
    precipitation_mm: float | None
    temperature_c: float | None


class Provenance(BaseModel):
    model_config = ConfigDict(extra="allow")
    title: str
    url: str
    license: str
    data_kind: Literal["observed", "estimated", "modeled", "synthetic"]
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)


class EnvironmentalOut(BaseModel):
    records: list[EnvironmentalRecord]
    provenance: Provenance
    dataset_id: str | None = None
