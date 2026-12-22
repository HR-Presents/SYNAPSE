from unittest.mock import AsyncMock

import pytest
from fastapi.testclient import TestClient

from app.engines.diagnostics.scoring import DiagnosticEngine
from app.intelligence.generation import (
    InferenceUnavailable,
    StructuredInferenceClient,
)
from app.main import create_app
from app.schemas.intelligence import GenerationMetadata
from app.schemas.teaching import TeachingPlan

BASE = "/api/v1"
LINUX = "linux-fundamentals"
NETWORK = "networking-fundamentals"


@pytest.fixture
def database_url(tmp_path):
    return f"sqlite+aiosqlite:///{tmp_path / 'tutor.db'}"


@pytest.fixture
def client(database_url):
    with TestClient(create_app(database_url)) as instance:
        yield instance


def create_session(client, topic=LINUX):
    response = client.post(
        f"{BASE}/sessions",
        json={"topic_id": topic},
    )

    assert response.status_code == 201

    return response.json()["id"]


def start_diagnostics(client, session_id):
    response = client.post(
        f"{BASE}/diagnostics/start",
        json={"session_id": session_id},
    )

    assert response.status_code == 200


def complete_diagnostics(
    client,
    session_id,
    topic=LINUX,
    overrides=None,
    confidence=0.95,
):
    overrides = overrides or {}

    start_diagnostics(client, session_id)

    engine = DiagnosticEngine(topic)

    for question in engine.questions.values():
        response = client.post(
            f"{BASE}/diagnostics/answer",
            json={
                "session_id": session_id,
                "question_id": question.id,
                "selected_index": displayed_index(
                    client,
                    session_id,
                    question.id,
                    overrides.get(question.id, question.correct_index),
                ),
                "confidence": confidence,
            },
        )

        assert response.status_code == 200

    assert response.json()["completed"] is True


def explain(
    client,
    session_id,
    concept_id="linux.permissions",
    use_ai=False,
):
    return client.post(
        f"{BASE}/tutor/explain",
        json={
            "session_id": session_id,
            "concept_id": concept_id,
            "use_ai": use_ai,
        },
    )


def test_unknown_session(client):
    response = explain(client, "unknown-session")

    assert response.status_code == 404


def test_unstarted_diagnostics(client):
    session_id = create_session(client)

    response = explain(client, session_id)

    assert response.status_code == 409


def test_incomplete_diagnostics(client):
    session_id = create_session(client)

    start_diagnostics(client, session_id)

    response = explain(client, session_id)

    assert response.status_code == 409


def test_unknown_concept(client):
    session_id = create_session(client)

    response = explain(
        client,
        session_id,
        "unknown.concept",
    )

    assert response.status_code == 404


def test_cross_curriculum_concept(client):
    session_id = create_session(client)

    response = explain(
        client,
        session_id,
        "net.dns",
    )

    assert response.status_code == 404


@pytest.mark.parametrize(
    "payload",
    [
        {},
        {"session_id": "example"},
        {
            "session_id": "",
            "concept_id": "linux.os",
        },
        {
            "session_id": "example",
            "concept_id": "",
        },
        {
            "session_id": "example",
            "concept_id": "linux.os",
            "diagnostic_score": 1.0,
        },
        {
            "session_id": "example",
            "concept_id": "linux.os",
            "mastery_verified": True,
        },
    ],
)
def test_invalid_request(client, payload):
    response = client.post(
        f"{BASE}/tutor/explain",
        json=payload,
    )

    assert response.status_code == 422


@pytest.mark.parametrize(
    ("topic", "concept"),
    [
        (LINUX, "linux.permissions"),
        (NETWORK, "net.dns"),
    ],
)
def test_offline_tutor(client, topic, concept):
    session_id = create_session(client, topic)

    complete_diagnostics(
        client,
        session_id,
        topic,
    )

    response = explain(
        client,
        session_id,
        concept,
    )

    assert response.status_code == 200

    result = response.json()

    assert result["session_id"] == session_id
    assert result["topic_id"] == topic
    assert result["concept_id"] == concept
    assert result["source"] == "curated"
    assert result["approach"] == "independent_practice"
    assert result["diagnostic_score"] == 1.0
    assert result["mastery_verified"] is False
    assert result["verification_required"] is True
    assert result["generation"] is None
    assert result["fallback_reason"] == "ai_disabled"
    assert len(result["content"]["key_points"]) == 3


def test_personalized_remediation(client):
    session_id = create_session(client)

    complete_diagnostics(
        client,
        session_id,
        overrides={
            "linux.permissions.q2": 2,
            "linux.permissions.q3": 0,
        },
    )

    response = explain(client, session_id)

    assert response.status_code == 200

    result = response.json()

    assert result["action"] == "relearn"
    assert result["approach"] == "foundation_first"
    assert result["diagnostic_score"] == pytest.approx(1 / 3)
    assert len(result["corrections"]) == 2


def test_low_confidence_personalization(client):
    session_id = create_session(client)

    complete_diagnostics(
        client,
        session_id,
        confidence=0.25,
    )

    response = explain(client, session_id)

    assert response.status_code == 200

    result = response.json()

    assert result["diagnostic_score"] == 1.0
    assert result["action"] == "reinforce"
    assert result["approach"] == "guided_reinforcement"


def test_ai_tutor(client, monkeypatch):
    session_id = create_session(client)

    complete_diagnostics(client, session_id)

    plan = TeachingPlan(
        approach="independent_practice",
        fact_order=[2, 0, 1],
        correction_order=[],
    )

    metadata = GenerationMetadata(
        model="qwen3.5:4b",
        latency_ms=100,
        done_reason="stop",
    )

    generate = AsyncMock(return_value=(plan, metadata))

    monkeypatch.setattr(
        StructuredInferenceClient,
        "generate",
        generate,
    )

    response = explain(
        client,
        session_id,
        use_ai=True,
    )

    assert response.status_code == 200

    result = response.json()

    assert result["source"] == "local_ai"
    assert result["fallback_reason"] is None
    assert result["generation"]["model"] == "qwen3.5:4b"

    generate.assert_awaited_once()


def test_unavailable_ai_fallback(client, monkeypatch):
    session_id = create_session(client)

    complete_diagnostics(client, session_id)

    monkeypatch.setattr(
        StructuredInferenceClient,
        "generate",
        AsyncMock(side_effect=InferenceUnavailable("Offline")),
    )

    response = explain(
        client,
        session_id,
        use_ai=True,
    )

    assert response.status_code == 200

    result = response.json()

    assert result["source"] == "curated"
    assert result["fallback_reason"] == "inference_unavailable"
    assert result["generation"] is None


def test_invalid_ai_plan_fallback(client, monkeypatch):
    session_id = create_session(client)

    complete_diagnostics(client, session_id)

    plan = TeachingPlan(
        approach="independent_practice",
        fact_order=[0, 0, 1],
        correction_order=[],
    )

    metadata = GenerationMetadata(
        model="qwen3.5:4b",
        latency_ms=100,
        done_reason="stop",
    )

    monkeypatch.setattr(
        StructuredInferenceClient,
        "generate",
        AsyncMock(return_value=(plan, metadata)),
    )

    response = explain(
        client,
        session_id,
        use_ai=True,
    )

    assert response.status_code == 200
    assert response.json()["source"] == "curated"
    assert response.json()["fallback_reason"] == "invalid_plan"


def test_offline_never_calls_model(client, monkeypatch):
    session_id = create_session(client)

    complete_diagnostics(client, session_id)

    generate = AsyncMock()

    monkeypatch.setattr(
        StructuredInferenceClient,
        "generate",
        generate,
    )

    response = explain(client, session_id)

    assert response.status_code == 200

    generate.assert_not_awaited()


def test_session_isolation(client):
    first = create_session(client)
    second = create_session(client)

    complete_diagnostics(
        client,
        first,
        overrides={
            "linux.permissions.q2": 2,
        },
    )

    complete_diagnostics(client, second)

    first_result = explain(client, first).json()
    second_result = explain(client, second).json()

    assert first_result["diagnostic_score"] < 1.0
    assert second_result["diagnostic_score"] == 1.0
    assert first_result["corrections"]
    assert second_result["corrections"] == []


def test_tutor_does_not_change_session_status(client):
    session_id = create_session(client)

    complete_diagnostics(client, session_id)

    before = client.get(f"{BASE}/sessions/{session_id}").json()

    response = explain(client, session_id)

    assert response.status_code == 200

    after = client.get(f"{BASE}/sessions/{session_id}").json()

    assert before == after
    assert after["status"] == "learning"


def test_deterministic_offline_response(client):
    session_id = create_session(client)

    complete_diagnostics(client, session_id)

    first = explain(client, session_id)
    second = explain(client, session_id)

    assert first.status_code == 200
    assert second.status_code == 200
    assert first.json() == second.json()


def test_persistence_after_restart(database_url):
    with TestClient(create_app(database_url)) as client:
        session_id = create_session(client)

        complete_diagnostics(client, session_id)

        first = explain(client, session_id)

        assert first.status_code == 200

    with TestClient(create_app(database_url)) as client:
        second = explain(client, session_id)

        assert second.status_code == 200
        assert first.json() == second.json()


def test_openapi_contract(client):
    schema = client.get("/openapi.json").json()

    endpoint = schema["paths"][f"{BASE}/tutor/explain"]["post"]

    assert "200" in endpoint["responses"]
    assert "404" in endpoint["responses"]
    assert "409" in endpoint["responses"]
    assert "422" in endpoint["responses"]

    assert "TutorRequest" in schema["components"]["schemas"]
    assert "TutorResponse" in schema["components"]["schemas"]


def test_tutor_releases_transaction_before_inference(client, monkeypatch):
    from app.intelligence.tutor import GroundedTutor
    from app.services.tutor import TutorService

    original_init = TutorService.__init__
    original_teach = GroundedTutor.teach
    sessions = []

    def capture(self, database, tutor=None):
        original_init(self, database, tutor)
        sessions.append(database)

    async def teach(self, *args, **kwargs):
        assert not sessions[-1].in_transaction()
        return await original_teach(self, *args, **kwargs)

    monkeypatch.setattr(TutorService, "__init__", capture)
    monkeypatch.setattr(GroundedTutor, "teach", teach)
    sid = create_session(client)
    complete_diagnostics(client, sid)
    assert explain(client, sid).status_code == 200


def displayed_index(client, session_id, question_id, canonical_index):
    from app.curriculum.questions import get_questions

    session = client.get(f"{BASE}/sessions/{session_id}")
    assert session.status_code == 200

    topic = session.json()["topic_id"]

    original = next(
        question for question in get_questions(topic) if question.id == question_id
    )

    response = client.post(
        f"{BASE}/diagnostics/start",
        json={"session_id": session_id},
    )
    assert response.status_code == 200

    displayed = next(
        question
        for question in response.json()["questions"]
        if question["id"] == question_id
    )

    return displayed["options"].index(original.options[canonical_index])
