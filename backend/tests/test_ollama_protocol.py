"""Protocol contracts only; these tests do not measure real model performance."""

import asyncio
import json
import httpx
import pytest
from backend.app.rag import ollama


def client_factory(monkeypatch, handler):
    original = httpx.AsyncClient
    monkeypatch.setattr(
        ollama.httpx,
        "AsyncClient",
        lambda **kw: original(transport=httpx.MockTransport(handler), **kw),
    )


def test_stream_buffer_and_real_statistics_fields(monkeypatch):
    def handler(request):
        body = json.loads(request.content)
        assert body["stream"] is True and body["keep_alive"] == 0
        pieces = [
            {"message": {"content": '{"selections":'}},
            {
                "message": {"content": "[]}"},
                "done": True,
                "eval_count": 5,
                "eval_duration": 1000000000,
            },
        ]
        return httpx.Response(200, text="\n".join(json.dumps(x) for x in pieces))

    client_factory(monkeypatch, handler)
    result = asyncio.run(ollama.generate([{"role": "user", "content": "test"}]))
    assert result["message"]["content"] == '{"selections":[]}'
    assert result["eval_count"] == 5 and result["time_to_first_token_ms"] is not None


def test_incomplete_model_stream_fails_closed(monkeypatch):
    client_factory(
        monkeypatch,
        lambda _: httpx.Response(
            200, text=json.dumps({"message": {"content": "unverified output"}})
        ),
    )
    with pytest.raises(ValueError, match="Incomplete"):
        asyncio.run(ollama.generate([{"role": "user", "content": "test"}]))


@pytest.mark.parametrize("vector", [[0.1] * 767, [float("nan")] * 768])
def test_invalid_embedding_dimensions_and_finiteness(monkeypatch, vector):
    # NaN is serialized by json.dumps to exercise a nonconforming local endpoint.
    client_factory(
        monkeypatch,
        lambda _: httpx.Response(200, text=json.dumps({"embeddings": [vector]})),
    )
    with pytest.raises(ValueError, match="Embedding dimensions or values invalid"):
        asyncio.run(ollama.embeddings(["test"]))
