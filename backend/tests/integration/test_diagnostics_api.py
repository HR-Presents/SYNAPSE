import pytest
from fastapi.testclient import TestClient

from app.curriculum.questions import get_questions
from app.main import create_app

BASE = "/api/v1"
TOPIC = "linux-fundamentals"


@pytest.fixture
def database_url(tmp_path):
    return f"sqlite+aiosqlite:///{tmp_path / 'diagnostics.db'}"


@pytest.fixture
def client(database_url):
    with TestClient(create_app(database_url)) as test_client:
        yield test_client


def create_session(client, topic=TOPIC):
    response = client.post(
        f"{BASE}/sessions",
        json={"topic_id": topic},
    )

    assert response.status_code == 201

    return response.json()["id"]


def start(client, session_id):
    return client.post(
        f"{BASE}/diagnostics/start",
        json={"session_id": session_id},
    )


def submit(client, session_id, question, correct=True):
    canonical = (
        question.correct_index
        if correct
        else (question.correct_index + 1) % 4
    )

    selected = canonical

    session = client.get(f"{BASE}/sessions/{session_id}")

    if (
        session.status_code == 200
        and session.json()["status"] == "diagnosing"
    ):
        assessment = start(client, session_id)
        assert assessment.status_code == 200

        displayed = next(
            (
                item
                for item in assessment.json()["questions"]
                if item["id"] == question.id
            ),
            None,
        )

        if displayed is not None:
            selected = displayed["options"].index(
                question.options[canonical]
            )

    return client.post(
        f"{BASE}/diagnostics/answer",
        json={
            "session_id": session_id,
            "question_id": question.id,
            "selected_index": selected,
            "confidence": 0.8,
        },
    )


def results(client, session_id):
    return client.get(f"{BASE}/diagnostics/{session_id}/results")


def test_start_diagnostics(client):
    session_id = create_session(client)

    response = start(client, session_id)

    assert response.status_code == 200
    assert response.json()["total_questions"] == 24

    session = client.get(f"{BASE}/sessions/{session_id}").json()

    assert session["status"] == "diagnosing"


def test_start_is_repeatable(client):
    session_id = create_session(client)

    first = start(client, session_id)
    second = start(client, session_id)

    assert first.status_code == 200
    assert second.status_code == 200
    assert first.json() == second.json()


def test_unknown_session(client):
    assert start(client, "missing").status_code == 404


def test_public_questions_do_not_leak_answers(client):
    session_id = create_session(client)

    assessment = start(client, session_id).json()

    for question in assessment["questions"]:
        assert "correct_index" not in question
        assert "explanation" not in question


def test_submit_before_start_rejected(client):
    session_id = create_session(client)

    response = submit(
        client,
        session_id,
        get_questions(TOPIC)[0],
    )

    assert response.status_code == 409


def test_submit_answer(client):
    session_id = create_session(client)

    start(client, session_id)

    response = submit(
        client,
        session_id,
        get_questions(TOPIC)[0],
    )

    assert response.status_code == 200

    receipt = response.json()

    assert receipt["accepted"]
    assert receipt["answered"] == 1
    assert not receipt["completed"]
    assert "correct" not in receipt
    assert "score" not in receipt


def test_duplicate_submission_rejected(client):
    session_id = create_session(client)

    start(client, session_id)

    question = get_questions(TOPIC)[0]

    assert submit(client, session_id, question).status_code == 200

    assert submit(client, session_id, question).status_code == 409


def test_cross_curriculum_rejected(client):
    session_id = create_session(client)

    start(client, session_id)

    question = get_questions("networking-fundamentals")[0]

    assert submit(client, session_id, question).status_code == 400


def test_results_before_completion_rejected(client):
    session_id = create_session(client)

    start(client, session_id)

    assert results(client, session_id).status_code == 409


def test_complete_assessment(client):
    session_id = create_session(client)

    start(client, session_id)

    for question in get_questions(TOPIC):
        response = submit(
            client,
            session_id,
            question,
        )

        assert response.status_code == 200

    assert response.json()["completed"]

    result = results(client, session_id)

    assert result.status_code == 200
    assert result.json()["correct"] == 24
    assert result.json()["score"] == 1.0

    session = client.get(f"{BASE}/sessions/{session_id}").json()

    assert session["status"] == "learning"


def test_mixed_assessment(client):
    session_id = create_session(client)

    start(client, session_id)

    for index, question in enumerate(get_questions(TOPIC)):
        response = submit(
            client,
            session_id,
            question,
            correct=index % 3 != 0,
        )

        assert response.status_code == 200

    result = results(client, session_id).json()

    assert result["completed"]
    assert result["correct"] == 16
    assert result["score"] == pytest.approx(2 / 3)


def test_completed_assessment_cannot_restart(client):
    session_id = create_session(client)

    start(client, session_id)

    for question in get_questions(TOPIC):
        assert submit(client, session_id, question).status_code == 200

    assert start(client, session_id).status_code == 409

    assert (
        submit(
            client,
            session_id,
            get_questions(TOPIC)[0],
        ).status_code
        == 409
    )


def test_answer_persistence_after_restart(database_url):
    questions = get_questions(TOPIC)

    with TestClient(create_app(database_url)) as client:
        session_id = create_session(client)

        start(client, session_id)

        assert (
            submit(
                client,
                session_id,
                questions[0],
            ).status_code
            == 200
        )

    with TestClient(create_app(database_url)) as client:
        assert (
            submit(
                client,
                session_id,
                questions[0],
            ).status_code
            == 409
        )

        response = submit(
            client,
            session_id,
            questions[1],
        )

        assert response.status_code == 200
        assert response.json()["answered"] == 2


def test_session_isolation(client):
    first = create_session(client)
    second = create_session(client)

    start(client, first)
    start(client, second)

    question = get_questions(TOPIC)[0]

    for session_id in (first, second):
        response = submit(
            client,
            session_id,
            question,
        )

        assert response.status_code == 200
        assert response.json()["answered"] == 1


def test_invalid_answer_validation(client):
    session_id = create_session(client)

    start(client, session_id)

    response = client.post(
        f"{BASE}/diagnostics/answer",
        json={
            "session_id": session_id,
            "question_id": get_questions(TOPIC)[0].id,
            "selected_index": 9,
            "confidence": 0.8,
        },
    )

    assert response.status_code == 422



def test_randomized_options_preserve_content(client):
    bank = {
        question.id: question
        for question in get_questions(TOPIC)
    }

    orders = []

    for _ in range(4):
        session_id = create_session(client)
        response = start(client, session_id)

        assert response.status_code == 200

        questions = response.json()["questions"]

        for question in questions:
            original = bank[question["id"]]

            assert sorted(question["options"]) == sorted(
                original.options
            )

        orders.append(
            tuple(
                tuple(question["options"])
                for question in questions
            )
        )

    assert len(set(orders)) > 1


def test_randomized_options_survive_restart(database_url):
    with TestClient(create_app(database_url)) as client:
        session_id = create_session(client)
        original = start(client, session_id).json()

        assert submit(
            client,
            session_id,
            get_questions(TOPIC)[0],
        ).status_code == 200

    with TestClient(create_app(database_url)) as client:
        restored = start(client, session_id)

        assert restored.status_code == 200
        assert restored.json() == original

        for question in get_questions(TOPIC)[1:]:
            assert submit(
                client,
                session_id,
                question,
            ).status_code == 200

        result = results(client, session_id)

        assert result.status_code == 200
        assert result.json()["correct"] == 24
        assert result.json()["score"] == 1.0
