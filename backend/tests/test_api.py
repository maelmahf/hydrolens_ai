import asyncio
import httpx
import pytest
from backend.app.main import app


async def request(path):
    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        return await client.get(path)


def get(path):
    return asyncio.run(request(path))


def test_health():
    assert get("/health").json()["status"] == "ok"


def test_all_observations_and_independent_means():
    response = get("/api/observations")
    assert response.status_code == 200
    data = response.json()
    assert len(data["observations"]) == 8
    # Independently calculated sums, not calls into implementation.
    assert data["summary"]["mean_ph"] == pytest.approx(60 / 8)
    assert data["summary"]["mean_nitrate_mg_l"] == pytest.approx(52 / 8)
    assert data["summary"]["mean_temperature_c"] == pytest.approx(146.3 / 8, abs=0.0005)
    assert all(
        o["data_kind"] == "synthetic" and o["provenance"] for o in data["observations"]
    )
    assert all(
        "latitude" not in o and "longitude" not in o for o in data["observations"]
    )


def test_basin_filter():
    data = get("/api/observations?basin=Demo%20basin%20North").json()
    assert data["summary"]["count"] == 4
    assert data["summary"]["mean_nitrate_mg_l"] == 5
    assert {o["basin"] for o in data["observations"]} == {"Demo basin North"}


def test_inclusive_date_filter():
    data = get("/api/observations?start=2026-11-08&end=2026-11-15").json()
    assert data["summary"]["count"] == 4
    assert {o["sampled_on"] for o in data["observations"]} == {
        "2026-11-08",
        "2026-11-15",
    }


@pytest.mark.parametrize("query", ["basin=missing", "start=2027-01-01"])
def test_empty_has_no_misleading_zeros(query):
    data = get("/api/observations?" + query).json()
    assert data["observations"] == []
    assert data["summary"]["count"] == 0
    assert data["summary"]["mean_ph"] is None


@pytest.mark.parametrize(
    "query",
    ["start=not-a-date", "start=2026-12-01&end=2026-11-01", "basin=" + "a" * 101],
)
def test_invalid_inputs(query):
    assert get("/api/observations?" + query).status_code == 422


def test_openapi_contract():
    spec = get("/openapi.json").json()
    assert "ObservationResult" in spec["components"]["schemas"]
    assert "/api/observations" in spec["paths"]
