import asyncio
import hmac
import json
import logging
import os
import time
from collections import OrderedDict, deque
from datetime import date
from uuid import uuid4

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, PlainTextResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from starlette.middleware.trustedhost import TrustedHostMiddleware

from .db import SessionLocal
from .environment import SourceUnavailable
from .models import ObservationResult
from .research_api import router as research_router
from .service import OBSERVATIONS, summarize
from .settings import API_TOKEN, DATABASE_URL, MAX_UPLOAD_BYTES
from .tools import router as tools_router

app = FastAPI(
    title="HydroLens AI",
    version="0.1.0",
    description="Synthetic water monitoring demo. No field measurements or safety assessments.",
)


@app.get("/health")
async def health() -> dict[str, str]:
    return {
        "status": "ok",
        "storage": "async research persistence; immutable synthetic observation fixtures",
    }


@app.get("/api/observations", response_model=ObservationResult)
async def observations(
    basin: str | None = Query(default=None, max_length=100),
    start: date | None = None,
    end: date | None = None,
) -> ObservationResult:
    if start is not None and end is not None and start > end:
        raise HTTPException(status_code=422, detail="start must be on or before end")
    rows = [
        o
        for o in OBSERVATIONS
        if (basin is None or o.basin == basin)
        and (start is None or o.sampled_on >= start)
        and (end is None or o.sampled_on <= end)
    ]
    return ObservationResult(observations=rows, summary=summarize(rows))


# Research routes preserve the original synthetic observation API above.

app.description = "Independent groundwater research prototype; not an official IWRI or UM6P product. Observations and synthetic fixtures are explicitly distinguished."
app.version = "0.2.0"
app.include_router(research_router)
app.include_router(tools_router)
ALLOWED_ORIGINS = os.getenv(
    "CORS_ORIGINS",
    "http://127.0.0.1:3000,http://localhost:3000,http://127.0.0.1:8000,http://localhost:8000,http://127.0.0.1:8080,http://localhost:8080",
).split(",")
app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=os.getenv(
        "ALLOWED_HOSTS", "localhost,127.0.0.1,testserver,backend"
    ).split(","),
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "X-API-Key"],
    allow_credentials=False,
)

logger = logging.getLogger("hydrolens")
logger.setLevel(logging.INFO)
if not logger.handlers:
    handler = logging.StreamHandler()
    handler.setFormatter(logging.Formatter("%(message)s"))
    logger.addHandler(handler)
logger.propagate = False
_requests = 0
_duration = 0.0
_limits = OrderedDict()


@app.middleware("http")
async def boundary(request: Request, call_next):
    global _requests, _duration
    start = time.perf_counter()
    request_id = str(uuid4())
    if (
        request.method != "OPTIONS"
        and request.url.path.startswith("/api/")
        and API_TOKEN
    ):
        if not hmac.compare_digest(
            request.headers.get("x-api-key", "").encode("utf-8"),
            API_TOKEN.encode("utf-8"),
        ):
            return JSONResponse({"detail": "API key required"}, status_code=401)
    if (
        request.method == "POST"
        and request.headers.get("origin")
        and request.headers["origin"] not in ALLOWED_ORIGINS
    ):
        return JSONResponse({"detail": "Request origin not allowed"}, status_code=403)
    if request.method == "POST":
        key = request.client.host if request.client else "unknown"
        now = time.monotonic()
        queue = _limits.setdefault(key, deque())
        _limits.move_to_end(key)
        if len(_limits) > 256:
            _limits.popitem(last=False)
        while queue and queue[0] < now - 60:
            queue.popleft()
        if len(queue) >= 60:
            return JSONResponse(
                {"detail": "Request rate exceeded; retry later"},
                status_code=429,
                headers={"Retry-After": "60"},
            )
        queue.append(now)
        limit = (
            MAX_UPLOAD_BYTES + 65536
            if request.headers.get("content-type", "").startswith("multipart/")
            else 32000
        )
        body = bytearray()
        async for part in request.stream():
            body.extend(part)
            if len(body) > limit:
                return JSONResponse(
                    {"detail": "Request body exceeds allowed size"}, status_code=413
                )
        request._body = bytes(body)
    try:
        response = await call_next(request)
    except SQLAlchemyError:
        logger.error(
            json.dumps({"event": "database_unavailable", "request_id": request_id})
        )
        response = JSONResponse(
            {
                "detail": "Database unavailable or migrations missing",
                "request_id": request_id,
            },
            status_code=503,
        )
    _requests += 1
    _duration += time.perf_counter() - start
    response.headers["X-Request-ID"] = request_id
    response.headers["X-Content-Type-Options"] = "nosniff"
    logger.info(
        json.dumps(
            {
                "event": "request",
                "request_id": request_id,
                "method": request.method,
                "status": response.status_code,
                "duration_ms": round((time.perf_counter() - start) * 1000, 2),
            }
        )
    )
    return response


@app.get("/ready")
async def ready():
    try:
        async with SessionLocal() as session:
            await session.execute(text("SELECT id FROM documents LIMIT 1"))
        return {"status": "ready", "database": DATABASE_URL.split(":")[0]}
    except SQLAlchemyError:
        return JSONResponse(
            {"status": "not_ready", "reason": "database_or_migrations_unavailable"},
            status_code=503,
        )


@app.get("/metrics", response_class=PlainTextResponse)
async def metrics():
    return f"# TYPE hydrolens_http_requests_total counter\nhydrolens_http_requests_total {_requests}\n# TYPE hydrolens_http_duration_seconds_total counter\nhydrolens_http_duration_seconds_total {_duration:.6f}\n"


@app.exception_handler(SourceUnavailable)
async def source_error(request: Request, exc: SourceUnavailable):
    return JSONResponse(
        {"detail": "Environmental source unavailable or integrity check failed"},
        status_code=503,
    )


# Bound active expensive requests before buffering uploads or queueing inference.

_POST_SLOTS = asyncio.Semaphore(4)


@app.middleware("http")
async def admission(request: Request, call_next):
    if request.method != "POST":
        return await call_next(request)
    try:
        await asyncio.wait_for(_POST_SLOTS.acquire(), timeout=2)
    except TimeoutError:
        return JSONResponse(
            {"detail": "Local service busy; retry shortly"},
            status_code=503,
            headers={"Retry-After": "3"},
        )
    try:
        return await call_next(request)
    finally:
        _POST_SLOTS.release()
