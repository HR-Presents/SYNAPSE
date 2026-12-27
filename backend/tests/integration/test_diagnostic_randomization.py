from concurrent.futures import ThreadPoolExecutor
from sqlite3 import connect

import pytest
from fastapi.testclient import TestClient

from app.curriculum.questions import get_questions
from app.main import create_app

BASE = "/api/v1"
TOPIC = "linux-fundamentals"


@pytest.fixture
def client(tmp_path):
    url = f"sqlite+aiosqlite:///{tmp_path / 'randomization.db'}"

    with TestClient(create_app(url)) as instance:
        yield instance


def create_session(client, topic=TOPIC):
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
    assert response.status_code == 200, response.text
    return response.json()


def complete(client, session_id, topic, assessment):
    bank = {question.id: question for question in get_questions(topic)}

    for question in assessment["questions"]:
        original = bank[question["id"]]

        selected = question["options"].index(original.options[original.correct_index])

        response = client.post(
            f"{BASE}/diagnostics/answer",
            json={
                "session_id": session_id,
                "question_id": question["id"],
                "selected_index": selected,
                "confidence": 0.95,
            },
        )
        assert response.status_code == 200, response.text

    response = client.get(f"{BASE}/diagnostics/{session_id}/results")

    assert response.status_code == 200
    assert response.json()["score"] == 1.0
    assert response.json()["correct"] == len(bank)


def test_concurrent_starts_preserve_order(client):
    session_id = create_session(client)

    with ThreadPoolExecutor(max_workers=4) as executor:
        futures = [executor.submit(start, client, session_id) for _ in range(4)]

        assessments = [future.result(timeout=20) for future in futures]

    assert all(assessment == assessments[0] for assessment in assessments)

    complete(client, session_id, TOPIC, assessments[0])


def test_legacy_session_preserves_order(tmp_path):
    path = tmp_path / "legacy.db"
    url = f"sqlite+aiosqlite:///{path}"

    with TestClient(create_app(url)) as client:
        session_id = create_session(client)

    with connect(path) as database:
        database.execute(
            "UPDATE learning_sessions SET status = ? WHERE id = ?",
            ("diagnosing", session_id),
        )
        database.commit()

    with TestClient(create_app(url)) as client:
        assessment = start(client, session_id)

        bank = {question.id: question for question in get_questions(TOPIC)}

        for question in assessment["questions"]:
            assert question["options"] == list(bank[question["id"]].options)

        complete(client, session_id, TOPIC, assessment)


def test_all_curricula_randomized_scoring(client):
    response = client.get(f"{BASE}/topics")
    assert response.status_code == 200

    topics = response.json()

    if isinstance(topics, dict):
        topics = topics["topics"]

    assert len(topics) == 20

    for topic in topics:
        topic_id = topic["id"]
        session_id = create_session(client, topic_id)
        assessment = start(client, session_id)

        assert assessment == start(client, session_id)

        complete(
            client,
            session_id,
            topic_id,
            assessment,
        )
