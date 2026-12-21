import pytest
from fastapi.testclient import TestClient

from app.engines.diagnostics.scoring import DiagnosticEngine
from app.main import create_app

BASE = "/api/v1"
LINUX = "linux-fundamentals"
NETWORK = "networking-fundamentals"


@pytest.fixture
def database_url(tmp_path):
    return f"sqlite+aiosqlite:///{tmp_path / 'adaptive.db'}"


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


def start(client, session_id):
    response = client.post(
        f"{BASE}/diagnostics/start",
        json={"session_id": session_id},
    )

    assert response.status_code == 200

    return response.json()


def submit(client, session_id, question_id, index):
    response = client.post(
        f"{BASE}/diagnostics/answer",
        json={
            "session_id": session_id,
            "question_id": question_id,
            "selected_index": displayed_index(client, session_id, question_id, index),
            "confidence": 0.95,
        },
    )

    assert response.status_code == 200

    return response.json()


def complete(
    client,
    session_id,
    topic=LINUX,
    overrides=None,
):
    overrides = overrides or {}

    start(client, session_id)

    engine = DiagnosticEngine(topic)

    for question in engine.questions.values():
        receipt = submit(
            client,
            session_id,
            question.id,
            overrides.get(
                question.id,
                question.correct_index,
            ),
        )

    assert receipt["completed"] is True


def get_path(client, session_id):
    return client.get(f"{BASE}/learning-path/{session_id}")


def test_unknown_session(client):
    assert get_path(client, "unknown").status_code == 404


def test_unstarted_assessment(client):
    session_id = create_session(client)

    assert get_path(client, session_id).status_code == 409


def test_started_assessment(client):
    session_id = create_session(client)

    start(client, session_id)

    assert get_path(client, session_id).status_code == 409


def test_partial_assessment(client):
    session_id = create_session(client)

    assessment = start(client, session_id)

    submit(
        client,
        session_id,
        assessment["questions"][0]["id"],
        0,
    )

    response = get_path(client, session_id)

    assert response.status_code == 409
    assert "objectives" not in response.json()


@pytest.mark.parametrize("topic", [LINUX, NETWORK])
def test_perfect_learning_path(client, topic):
    session_id = create_session(client, topic)

    complete(client, session_id, topic)

    response = get_path(client, session_id)

    assert response.status_code == 200

    path = response.json()

    assert path["session_id"] == session_id
    assert path["topic_id"] == topic
    assert path["total_concepts"] == 8
    assert path["diagnostic_score"] == 1.0
    assert path["remediation_concepts"] == 0
    assert path["verification_concepts"] == 8

    assert all(step["verification_required"] for step in path["steps"])


def test_linux_personalization(client):
    session_id = create_session(client)

    complete(
        client,
        session_id,
        overrides={
            "linux.permissions.q2": 2,
            "linux.permissions.q3": 0,
        },
    )

    response = get_path(client, session_id)

    assert response.status_code == 200

    path = response.json()

    step = next(
        item for item in path["steps"] if item["concept_id"] == "linux.permissions"
    )

    assert step["action"] == "relearn"

    assert "permission_bit_confusion" in (step["misconception_codes"])


def test_networking_personalization(client):
    session_id = create_session(client, NETWORK)

    complete(
        client,
        session_id,
        NETWORK,
        overrides={
            "net.ip.q1": 2,
            "net.ip.q2": 1,
        },
    )

    response = get_path(client, session_id)

    assert response.status_code == 200

    step = next(
        item for item in response.json()["steps"] if item["concept_id"] == "net.ip"
    )

    assert step["action"] == "relearn"
    assert "ip_version_confusion" in step["misconception_codes"]


@pytest.mark.parametrize("topic", [LINUX, NETWORK])
def test_prerequisite_order(client, topic):
    session_id = create_session(client, topic)

    engine = DiagnosticEngine(topic)

    overrides = {
        question.id: (question.correct_index + 1) % 4
        for question in engine.questions.values()
    }

    complete(client, session_id, topic, overrides)

    response = get_path(client, session_id)

    assert response.status_code == 200

    scheduled = set()

    for step in response.json()["steps"]:
        assert set(step["depends_on"]).issubset(scheduled)

        scheduled.add(step["concept_id"])

    assert len(scheduled) == 8


def test_repeatable_learning_path(client):
    session_id = create_session(client)

    complete(client, session_id)

    first = get_path(client, session_id)
    second = get_path(client, session_id)

    assert first.status_code == 200
    assert second.status_code == 200
    assert first.json() == second.json()


def test_session_isolation(client):
    first = create_session(client)
    second = create_session(client)

    complete(
        client,
        first,
        overrides={"linux.permissions.q2": 2},
    )

    complete(client, second)

    first_response = get_path(client, first)
    second_response = get_path(client, second)

    assert first_response.status_code == 200
    assert second_response.status_code == 200

    assert first_response.json()["remediation_concepts"] == 1
    assert second_response.json()["remediation_concepts"] == 0


def test_learning_path_survives_restart(database_url):
    with TestClient(create_app(database_url)) as client:
        session_id = create_session(client)

        complete(
            client,
            session_id,
            overrides={"linux.permissions.q2": 2},
        )

        original = get_path(client, session_id)

        assert original.status_code == 200

    with TestClient(create_app(database_url)) as client:
        restored = get_path(client, session_id)

        assert restored.status_code == 200
        assert restored.json() == original.json()


def test_openapi_contract(client):
    response = client.get("/openapi.json")

    assert response.status_code == 200

    specification = response.json()

    endpoint = specification["paths"][f"{BASE}/learning-path/{{session_id}}"]["get"]

    assert "200" in endpoint["responses"]
    assert "404" in endpoint["responses"]
    assert "409" in endpoint["responses"]

    assert "LearningPath" in (specification["components"]["schemas"])


def displayed_index(client, session_id, question_id, canonical_index):
    from app.curriculum.questions import get_questions

    session = client.get(f"{BASE}/sessions/{session_id}")
    assert session.status_code == 200

    topic = session.json()["topic_id"]

    original = next(
        question for question in get_questions(topic)
        if question.id == question_id
    )

    response = client.post(
        f"{BASE}/diagnostics/start",
        json={"session_id": session_id},
    )
    assert response.status_code == 200

    displayed = next(
        question for question in response.json()["questions"]
        if question["id"] == question_id
    )

    return displayed["options"].index(
        original.options[canonical_index]
    )
