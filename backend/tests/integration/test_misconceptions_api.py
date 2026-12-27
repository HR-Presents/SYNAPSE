import pytest
from fastapi.testclient import TestClient

from app.engines.diagnostics.scoring import DiagnosticEngine
from app.main import create_app

PREFIX = "/api/v1"
LINUX = "linux-fundamentals"
NETWORK = "networking-fundamentals"


@pytest.fixture
def database_url(tmp_path):
    return f"sqlite+aiosqlite:///{tmp_path / 'misconceptions.db'}"


@pytest.fixture
def client(database_url):
    with TestClient(create_app(database_url)) as instance:
        yield instance


def create_session(client, topic=LINUX):
    response = client.post(
        f"{PREFIX}/sessions",
        json={"topic_id": topic},
    )

    assert response.status_code == 201

    return response.json()["id"]


def start_assessment(client, session_id):
    response = client.post(
        f"{PREFIX}/diagnostics/start",
        json={"session_id": session_id},
    )

    assert response.status_code == 200

    return response.json()


def complete_assessment(
    client,
    session_id,
    topic=LINUX,
    overrides=None,
    confidence_overrides=None,
):
    overrides = overrides or {}
    confidence_overrides = confidence_overrides or {}

    start_assessment(client, session_id)

    engine = DiagnosticEngine(topic)

    for question in engine.questions.values():
        response = client.post(
            f"{PREFIX}/diagnostics/answer",
            json={
                "session_id": session_id,
                "question_id": question.id,
                "selected_index": displayed_index(
                    client,
                    session_id,
                    question.id,
                    overrides.get(question.id, question.correct_index),
                ),
                "confidence": confidence_overrides.get(question.id, 0.95),
            },
        )

        assert response.status_code == 200

    assert response.json()["completed"] is True


def get_report(client, session_id):
    return client.get(f"{PREFIX}/misconceptions/{session_id}")


def test_unknown_session(client):
    response = get_report(client, "unknown-session")

    assert response.status_code == 404


def test_unstarted_assessment(client):
    session_id = create_session(client)

    response = get_report(client, session_id)

    assert response.status_code == 409


def test_started_assessment_without_answers(client):
    session_id = create_session(client)

    start_assessment(client, session_id)

    response = get_report(client, session_id)

    assert response.status_code == 409


def test_partial_assessment_does_not_leak_answers(client):
    session_id = create_session(client)

    assessment = start_assessment(client, session_id)

    question = assessment["questions"][0]

    response = client.post(
        f"{PREFIX}/diagnostics/answer",
        json={
            "session_id": session_id,
            "question_id": question["id"],
            "selected_index": 0,
            "confidence": 0.9,
        },
    )

    assert response.status_code == 200

    response = get_report(client, session_id)

    assert response.status_code == 409
    assert "correct_answer" not in response.text
    assert "findings" not in response.json()


@pytest.mark.parametrize("topic", [LINUX, NETWORK])
def test_perfect_assessment(client, topic):
    session_id = create_session(client, topic)

    complete_assessment(client, session_id, topic)

    response = get_report(client, session_id)

    assert response.status_code == 200

    report = response.json()

    assert report["session_id"] == session_id
    assert report["topic_id"] == topic
    assert report["total_answers"] == 24
    assert report["findings"] == []
    assert len(report["concepts"]) == 8
    assert len(report["evidence"]) == 24


def test_linux_misconception_report(client):
    session_id = create_session(client)

    complete_assessment(
        client,
        session_id,
        overrides={
            "linux.permissions.q2": 2,
            "linux.permissions.q3": 0,
        },
    )

    response = get_report(client, session_id)

    assert response.status_code == 200

    report = response.json()

    finding = report["findings"][0]

    assert finding["code"] == "permission_bit_confusion"
    assert finding["strength"] == "strong"
    assert finding["evidence_count"] == 2


def test_networking_misconception_report(client):
    session_id = create_session(client, NETWORK)

    complete_assessment(
        client,
        session_id,
        NETWORK,
        overrides={
            "net.ip.q1": 2,
            "net.ip.q2": 1,
        },
    )

    response = get_report(client, session_id)

    assert response.status_code == 200

    finding = response.json()["findings"][0]

    assert finding["code"] == "ip_version_confusion"
    assert finding["strength"] == "strong"


def test_fragile_understanding(client):
    session_id = create_session(client)

    complete_assessment(
        client,
        session_id,
        confidence_overrides={
            "linux.os.q1": 0.1,
        },
    )

    report = get_report(client, session_id).json()

    evidence = next(
        item for item in report["evidence"] if item["question_id"] == "linux.os.q1"
    )

    assert evidence["correct"] is True

    assert evidence["classification"] == ("fragile_understanding")


def test_repeatable_report(client):
    session_id = create_session(client)

    complete_assessment(
        client,
        session_id,
        overrides={"linux.permissions.q2": 2},
    )

    first = get_report(client, session_id)
    second = get_report(client, session_id)

    assert first.status_code == 200
    assert second.status_code == 200
    assert first.json() == second.json()


def test_session_evidence_isolation(client):
    first = create_session(client)
    second = create_session(client)

    complete_assessment(
        client,
        first,
        overrides={"linux.permissions.q2": 2},
    )

    complete_assessment(client, second)

    first_report = get_report(client, first).json()
    second_report = get_report(client, second).json()

    assert len(first_report["findings"]) == 1
    assert second_report["findings"] == []


def test_report_survives_restart(database_url):
    with TestClient(create_app(database_url)) as client:
        session_id = create_session(client)

        complete_assessment(
            client,
            session_id,
            overrides={
                "linux.permissions.q2": 2,
                "linux.permissions.q3": 0,
            },
        )

        original = get_report(client, session_id)

        assert original.status_code == 200

    with TestClient(create_app(database_url)) as client:
        restored = get_report(client, session_id)

        assert restored.status_code == 200
        assert restored.json() == original.json()


def test_openapi_contract(client):
    response = client.get("/openapi.json")

    assert response.status_code == 200

    specification = response.json()

    endpoint = specification["paths"][f"{PREFIX}/misconceptions/{{session_id}}"]["get"]

    assert "200" in endpoint["responses"]
    assert "404" in endpoint["responses"]
    assert "409" in endpoint["responses"]

    assert "MisconceptionReport" in (specification["components"]["schemas"])


def displayed_index(client, session_id, question_id, canonical_index):
    from app.curriculum.questions import get_questions

    session = client.get(f"{PREFIX}/sessions/{session_id}")
    assert session.status_code == 200

    topic = session.json()["topic_id"]

    original = next(
        question for question in get_questions(topic) if question.id == question_id
    )

    response = client.post(
        f"{PREFIX}/diagnostics/start",
        json={"session_id": session_id},
    )
    assert response.status_code == 200

    displayed = next(
        question
        for question in response.json()["questions"]
        if question["id"] == question_id
    )

    return displayed["options"].index(original.options[canonical_index])
