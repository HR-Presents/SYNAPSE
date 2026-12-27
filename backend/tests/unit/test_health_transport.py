import httpx
import pytest

from app.intelligence.client import OllamaClient


@pytest.mark.parametrize(
    "payload", [[], None, {"models": None}, {"models": [3]}, {"models": [{"name": 3}]}]
)
async def test_malformed_model_catalog(monkeypatch, payload):
    original = httpx.AsyncClient

    def client(**kwargs):
        assert kwargs["trust_env"] is False
        assert kwargs["follow_redirects"] is False
        return original(
            transport=httpx.MockTransport(
                lambda request: httpx.Response(200, json=payload)
            ),
            **kwargs,
        )

    monkeypatch.setattr(httpx, "AsyncClient", client)
    result = await OllamaClient().health()
    assert result.status == "unavailable"


async def test_health_connection_failure(monkeypatch):
    original = httpx.AsyncClient

    def fail(request):
        raise httpx.ConnectError("offline", request=request)

    def client(**kwargs):
        return original(transport=httpx.MockTransport(fail), **kwargs)

    monkeypatch.setattr(httpx, "AsyncClient", client)
    assert (await OllamaClient().health()).status == "unavailable"
