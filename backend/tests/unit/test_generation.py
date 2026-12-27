import json

import httpx
import pytest

from app.intelligence.generation import (
    InferenceUnavailable,
    InvalidGeneration,
    StructuredInferenceClient,
)
from app.schemas.intelligence import TutorContent

VALID_CONTENT = {
    "explanation": ("DNS translates domain names into network addresses."),
    "key_points": [
        "A records contain IPv4 addresses.",
        "AAAA records contain IPv6 addresses.",
    ],
    "example": ("example.com can have both A and AAAA records."),
    "practice_question": ("Which record type contains an IPv6 address?"),
    "hint": "Think about the four-letter record type.",
}


def build_client(overrides=None, status=200):
    overrides = overrides or {}

    def handler(request):
        payload = json.loads(request.content)

        assert request.url.path == "/api/generate"
        assert payload["stream"] is False
        assert payload["think"] is False
        assert payload["options"]["temperature"] == 0
        assert "format" in payload

        result = {
            "model": payload["model"],
            "done": True,
            "done_reason": "stop",
            "response": json.dumps(VALID_CONTENT),
            "prompt_eval_count": 120,
            "eval_count": 80,
        }

        result.update(overrides)

        return httpx.Response(
            status,
            json=result,
        )

    return StructuredInferenceClient(
        transport=httpx.MockTransport(handler),
    )


async def test_valid_structured_generation():
    client = build_client()

    content, metadata = await client.generate(
        "Explain DNS.",
        TutorContent,
    )

    assert content.model_dump() == VALID_CONTENT
    assert metadata.provider == "ollama"
    assert metadata.model == client.model
    assert metadata.latency_ms >= 0
    assert metadata.prompt_tokens == 120
    assert metadata.generated_tokens == 80


@pytest.mark.parametrize("status", [400, 404, 429, 500, 503])
async def test_http_failure(status):
    client = build_client(status=status)

    with pytest.raises(InferenceUnavailable):
        await client.generate(
            "Explain DNS.",
            TutorContent,
        )


@pytest.mark.parametrize(
    "error_type",
    [httpx.ConnectError, httpx.ReadTimeout],
)
async def test_transport_failure(error_type):
    def handler(request):
        raise error_type(
            "Simulated connection failure.",
            request=request,
        )

    client = StructuredInferenceClient(
        transport=httpx.MockTransport(handler),
    )

    with pytest.raises(InferenceUnavailable):
        await client.generate(
            "Explain DNS.",
            TutorContent,
        )


@pytest.mark.parametrize(
    "overrides",
    [
        {"done": False},
        {"done_reason": "length"},
        {"done_reason": None},
        {"model": "unexpected-model"},
        {"response": ""},
        {"response": None},
        {"response": "invalid JSON"},
        {"response": "{}"},
        {"response": "x" * 20001},
        {"prompt_eval_count": -1},
    ],
)
async def test_invalid_generation(overrides):
    client = build_client(overrides)

    with pytest.raises(InvalidGeneration):
        await client.generate(
            "Explain DNS.",
            TutorContent,
        )


async def test_unexpected_output_field():
    output = {
        **VALID_CONTENT,
        "unexpected": "Not allowed.",
    }

    client = build_client(
        {
            "response": json.dumps(output),
        }
    )

    with pytest.raises(InvalidGeneration):
        await client.generate(
            "Explain DNS.",
            TutorContent,
        )


async def test_wrong_output_type():
    output = {
        **VALID_CONTENT,
        "explanation": 123,
    }

    client = build_client(
        {
            "response": json.dumps(output),
        }
    )

    with pytest.raises(InvalidGeneration):
        await client.generate(
            "Explain DNS.",
            TutorContent,
        )


async def test_insufficient_key_points():
    output = {
        **VALID_CONTENT,
        "key_points": ["Only one point."],
    }

    client = build_client(
        {
            "response": json.dumps(output),
        }
    )

    with pytest.raises(InvalidGeneration):
        await client.generate(
            "Explain DNS.",
            TutorContent,
        )


@pytest.mark.parametrize("prompt", ["", "   ", "x" * 12001])
async def test_invalid_prompt(prompt):
    client = build_client()

    with pytest.raises(ValueError):
        await client.generate(
            prompt,
            TutorContent,
        )


async def test_invalid_http_json():
    def handler(request):
        return httpx.Response(
            200,
            text="Invalid JSON",
        )

    client = StructuredInferenceClient(
        transport=httpx.MockTransport(handler),
    )

    with pytest.raises(InvalidGeneration):
        await client.generate(
            "Explain DNS.",
            TutorContent,
        )
