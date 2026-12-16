import asyncio
import math
import json
import time
from contextlib import asynccontextmanager
import httpx
from ..settings import OLLAMA_URL, OLLAMA_MODEL, EMBEDDING_MODEL, EMBEDDING_DIM

# Serialize model use so an 8 GB machine never loads embedding and generation together.
MODEL_LOCK = asyncio.Lock()


@asynccontextmanager
async def model_slot():
    try:
        await asyncio.wait_for(MODEL_LOCK.acquire(), timeout=15)
    except TimeoutError as exc:
        raise ValueError("Local model busy; retry after current request") from exc
    try:
        async with asyncio.timeout(240):
            yield
    except TimeoutError as exc:
        raise ValueError("Local inference exceeded the overall deadline") from exc
    finally:
        MODEL_LOCK.release()


async def embeddings(texts: list[str]) -> list[list[float]]:
    if not texts:
        return []
    vectors = []
    async with model_slot():
        async with httpx.AsyncClient(timeout=180) as client:
            for offset in range(0, len(texts), 8):
                response = await client.post(
                    f"{OLLAMA_URL}/api/embed",
                    json={
                        "model": EMBEDDING_MODEL,
                        "input": texts[offset : offset + 8],
                        "keep_alive": 0 if offset + 8 >= len(texts) else "1m",
                        "truncate": False,
                    },
                )
                response.raise_for_status()
                batch = response.json()["embeddings"]
                if len(batch) != len(texts[offset : offset + 8]):
                    raise ValueError("Embedding response count mismatch")
                for vector in batch:
                    if len(vector) != EMBEDDING_DIM or not all(
                        math.isfinite(x) for x in vector
                    ):
                        raise ValueError("Embedding dimensions or values invalid")
                vectors.extend(batch)
    return vectors


async def generate(messages: list[dict], schema: dict | None = None) -> dict:
    async with model_slot():
        start = time.perf_counter()
        first_token_ms = None
        content = ""
        final = None
        async with httpx.AsyncClient(timeout=180) as client:
            async with client.stream(
                "POST",
                f"{OLLAMA_URL}/api/chat",
                json={
                    "model": OLLAMA_MODEL,
                    "messages": messages,
                    "stream": True,
                    "format": schema or "json",
                    "keep_alive": 0,
                    "options": {
                        "temperature": 0,
                        "seed": 42,
                        "num_ctx": 8192,
                        "num_predict": 2048,
                    },
                },
            ) as response:
                response.raise_for_status()
                async for line in response.aiter_lines():
                    if not line:
                        continue
                    part = json.loads(line)
                    if part.get("error"):
                        raise ValueError("Local model stream reported an error")
                    token = part.get("message", {}).get("content", "")
                    if token and first_token_ms is None:
                        first_token_ms = round((time.perf_counter() - start) * 1000, 2)
                    content += token
                    if len(content) > 32000:
                        raise ValueError("Model output exceeded its bound")
                    if part.get("done"):
                        final = part
        if final is None:
            raise ValueError("Incomplete local inference stream")
        final["message"] = {"role": "assistant", "content": content}
        final["time_to_first_token_ms"] = first_token_ms
        return final
