import pytest
from fastapi.testclient import TestClient

from app.curriculum.questions import get_questions
from app.main import create_app

BASE = "/api/v1"


@pytest.fixture
def client(tmp_path):
    url = f"sqlite+aiosqlite:///{tmp_path / 'evidence.db'}"

    with TestClient(create_app(url)) as test_client:
        yield test_client


def create_session(client, topic):
    response = client.post(
        f"{BASE}/sessions",
        json={"topic_id": topic},
    )

    assert response.status_code == 201

    return response.json()["id"]


def get_graph(client, session_id):
    response = client.get(f"{BASE}/knowledge-graph/{session_id}")

    assert response.status_code == 200

    return response.json()


def start(client, session_id):
    response = client.post(
        f"{BASE}/diagnostics/start",
        json={"session_id": session_id},
    )

    assert response.status_code == 200


def submit(client, session_id, question, correct):
    response = client.post(
        f"{BASE}/diagnostics/answer",
        json={
            "session_id": session_id,
            "question_id": question.id,
            "selected_index": displayed_index(
                client,
                session_id,
                question.id,
                question.correct_index if correct else (question.correct_index + 1) % 4,
            ),
            "confidence": 0.8,
        },
    )

    assert response.status_code == 200

    return response.json()


def test_unassessed_graph_is_unknown(client):
    session_id = create_session(client, "linux-fundamentals")

    graph = get_graph(client, session_id)

    assert len(graph["nodes"]) == 8

    assert all(node["status"] == "unknown" for node in graph["nodes"])


def test_partial_assessment_does_not_leak_scores(client):
    topic = "linux-fundamentals"
    session_id = create_session(client, topic)

    start(client, session_id)

    submit(
        client,
        session_id,
        get_questions(topic)[0],
        True,
    )

    graph = get_graph(client, session_id)

    assert all(node["status"] == "unknown" for node in graph["nodes"])


@pytest.mark.parametrize(
    "topic",
    [
        "linux-fundamentals",
        "networking-fundamentals",
    ],
)
def test_perfect_diagnostic_updates_graph(client, topic):
    session_id = create_session(client, topic)

    start(client, session_id)

    before = get_graph(client, session_id)

    for question in get_questions(topic):
        receipt = submit(client, session_id, question, True)

    assert receipt["completed"]

    after = get_graph(client, session_id)

    assert after["edges"] == before["edges"]

    assert all(
        node["mastery"] == 1.0 and node["status"] == "learning"
        for node in after["nodes"]
    )


def test_failed_diagnostic_identifies_gaps(client):
    topic = "linux-fundamentals"
    session_id = create_session(client, topic)

    start(client, session_id)

    for question in get_questions(topic):
        submit(client, session_id, question, False)

    graph = get_graph(client, session_id)

    assert all(
        node["mastery"] == 0.0 and node["status"] == "gap" for node in graph["nodes"]
    )


def test_mixed_evidence_updates_concepts(client):
    topic = "linux-fundamentals"
    session_id = create_session(client, topic)

    start(client, session_id)

    for index, question in enumerate(get_questions(topic)):
        submit(
            client,
            session_id,
            question,
            index % 3 == 0,
        )

    graph = get_graph(client, session_id)

    for node in graph["nodes"]:
        assert node["mastery"] == pytest.approx(1 / 3)
        assert node["status"] == "gap"


def test_evidence_isolated_between_sessions(client):
    topic = "linux-fundamentals"

    first = create_session(client, topic)
    second = create_session(client, topic)

    start(client, first)

    for question in get_questions(topic):
        submit(client, first, question, True)

    first_graph = get_graph(client, first)
    second_graph = get_graph(client, second)

    assert all(node["mastery"] == 1.0 for node in first_graph["nodes"])

    assert all(node["status"] == "unknown" for node in second_graph["nodes"])


def test_graph_evidence_survives_restart(tmp_path):
    topic = "linux-fundamentals"
    url = f"sqlite+aiosqlite:///{tmp_path / 'restart.db'}"

    with TestClient(create_app(url)) as client:
        session_id = create_session(client, topic)

        start(client, session_id)

        for question in get_questions(topic):
            submit(client, session_id, question, True)

        before = get_graph(client, session_id)

    with TestClient(create_app(url)) as client:
        after = get_graph(client, session_id)

    assert before == after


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
