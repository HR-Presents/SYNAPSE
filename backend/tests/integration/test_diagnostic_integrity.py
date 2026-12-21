from concurrent.futures import ThreadPoolExecutor

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.curriculum.questions import get_questions
from app.database.connection import Database
from app.main import create_app
from app.models.diagnostic import DiagnosticResponse

BASE = "/api/v1"


@pytest.mark.asyncio
async def test_sqlite_foreign_keys_enabled(tmp_path):
    url = f"sqlite+aiosqlite:///{tmp_path / 'fk.db'}"
    database = Database(url)

    try:
        await database.initialize()

        async with database.engine.connect() as connection:
            result = await connection.execute(text("PRAGMA foreign_keys"))

            assert result.scalar_one() == 1

        async with database.sessions() as session:
            session.add(
                DiagnosticResponse(
                    session_id="nonexistent-session",
                    question_id="linux.os.q1",
                    selected_index=0,
                    confidence=0.8,
                )
            )

            with pytest.raises(IntegrityError):
                await session.commit()

            await session.rollback()
    finally:
        await database.close()


@pytest.fixture
def client(tmp_path):
    url = f"sqlite+aiosqlite:///{tmp_path / 'concurrent.db'}"

    with TestClient(create_app(url)) as test_client:
        yield test_client


def prepare(client):
    response = client.post(
        f"{BASE}/sessions",
        json={"topic_id": "linux-fundamentals"},
    )

    assert response.status_code == 201

    session_id = response.json()["id"]

    response = client.post(
        f"{BASE}/diagnostics/start",
        json={"session_id": session_id},
    )

    assert response.status_code == 200

    return session_id


def submit(client, session_id, question):
    return client.post(
        f"{BASE}/diagnostics/answer",
        json={
            "session_id": session_id,
            "question_id": question.id,
            "selected_index": displayed_index(
                client, session_id, question.id, question.correct_index
            ),
            "confidence": 0.8,
        },
    )


def test_concurrent_duplicate_submission(client):
    session_id = prepare(client)
    question = get_questions("linux-fundamentals")[0]

    with ThreadPoolExecutor(max_workers=4) as executor:
        futures = [
            executor.submit(submit, client, session_id, question) for _ in range(4)
        ]

        responses = [future.result(timeout=15) for future in futures]

    assert sorted(response.status_code for response in responses) == [
        200,
        409,
        409,
        409,
    ]


def test_concurrent_distinct_submissions(client):
    session_id = prepare(client)
    questions = get_questions("linux-fundamentals")

    with ThreadPoolExecutor(max_workers=4) as executor:
        futures = [
            executor.submit(submit, client, session_id, question)
            for question in questions
        ]

        responses = [future.result(timeout=30) for future in futures]

    assert all(response.status_code == 200 for response in responses)

    receipts = [response.json() for response in responses]

    assert sorted(receipt["answered"] for receipt in receipts) == list(range(1, 25))

    assert sum(receipt["completed"] for receipt in receipts) == 1

    result = client.get(f"{BASE}/diagnostics/{session_id}/results")

    assert result.status_code == 200
    assert result.json()["correct"] == 24
    assert result.json()["completed"]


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
