from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from app.main import create_app
from app.schemas.health import IntelligenceHealthResponse

client = TestClient(create_app())


def test_health_endpoint():
    response = client.get("/api/v1/health")

    assert response.status_code == 200

    data = response.json()

    assert data["status"] == "healthy"
    assert data["service"] == "SYNAPSE"
    assert data["developer"] == "HR-Presents"
    assert data["version"] == "0.1.0"


def test_openapi_available():
    response = client.get("/openapi.json")

    assert response.status_code == 200
    assert "/api/v1/health" in response.json()["paths"]


def test_unknown_endpoint_error_format():
    response = client.get("/api/v1/nonexistent")

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "HTTP_404"


def test_intelligence_available():
    result = IntelligenceHealthResponse(
        status="available",
        provider="ollama",
        model="qwen3.5:4b",
        model_available=True,
        available_models=["qwen3.5:4b"],
    )

    with patch(
        "app.api.v1.health.OllamaClient.health",
        new=AsyncMock(return_value=result),
    ):
        response = client.get("/api/v1/health/intelligence")

    assert response.status_code == 200
    assert response.json()["model_available"] is True


def test_intelligence_unavailable():
    result = IntelligenceHealthResponse(
        status="unavailable",
        provider="ollama",
        model="qwen3.5:4b",
        model_available=False,
        available_models=[],
    )

    with patch(
        "app.api.v1.health.OllamaClient.health",
        new=AsyncMock(return_value=result),
    ):
        response = client.get("/api/v1/health/intelligence")

    assert response.status_code == 200
    assert response.json()["status"] == "unavailable"


def test_frontend_cors():
    response = client.options(
        "/api/v1/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"
