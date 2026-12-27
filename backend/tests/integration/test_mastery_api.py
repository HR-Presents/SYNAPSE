import pytest
from fastapi.testclient import TestClient

from app.curriculum.mastery import get_mastery_questions
from app.engines.diagnostics.scoring import DiagnosticEngine
from app.engines.mastery.engine import MasteryEngine
from app.main import create_app

BASE = "/api/v1"
LINUX = "linux-fundamentals"
NETWORKING = "networking-fundamentals"


@pytest.fixture
def client(tmp_path):
    url = f"sqlite+aiosqlite:///{tmp_path / 'mastery-api.db'}"

    with TestClient(create_app(database_url=url)) as test:
        yield test


def create_session(client, topic=LINUX, complete=True):
    response = client.post(
        f"{BASE}/sessions",
        json={"topic_id": topic},
    )

    assert response.status_code == 201

    session_id = response.json()["id"]

    if complete:
        response = client.post(
            f"{BASE}/diagnostics/start",
            json={"session_id": session_id},
        )

        assert response.status_code == 200

        engine = DiagnosticEngine(topic)

        for question in engine.questions.values():
            response = client.post(
                f"{BASE}/diagnostics/answer",
                json={
                    "session_id": session_id,
                    "question_id": question.id,
                    "selected_index": displayed_index(
                        client, session_id, question.id, question.correct_index
                    ),
                    "confidence": 0.95,
                },
            )

            assert response.status_code == 200

        assert response.json()["completed"]

    return session_id


def start(client, session_id, concept="linux.os"):
    return client.post(
        f"{BASE}/mastery/start",
        json={
            "session_id": session_id,
            "concept_id": concept,
        },
    )


def assessment(client, session_id, concept="linux.os"):
    response = start(client, session_id, concept)

    assert response.status_code == 200, response.text

    return response.json()


def submission(attempt, topic=LINUX, correct_count=5):
    bank = {
        question.id: question
        for question in get_mastery_questions(
            topic,
            attempt["concept_id"],
        )
    }

    answers = []

    for index, question in enumerate(attempt["questions"]):
        original = bank[question["id"]]

        correct = question["options"].index(original.options[original.correct_index])

        selected = correct if index < correct_count else (correct + 1) % 4

        answers.append(
            {
                "question_id": question["id"],
                "selected_index": selected,
            }
        )

    return {
        "session_id": attempt["session_id"],
        "attempt_id": attempt["attempt_id"],
        "answers": answers,
    }


def submit(client, attempt, topic=LINUX, correct_count=5):
    return client.post(
        f"{BASE}/mastery/submit",
        json=submission(
            attempt,
            topic,
            correct_count,
        ),
    )


def result_url(session_id, attempt_id):
    return f"{BASE}/mastery/{session_id}/attempts/{attempt_id}"


def test_start_unknown_session(client):
    response = start(client, "unknown")

    assert response.status_code == 404
    assert "error" in response.json()


def test_start_requires_diagnostics(client):
    session = create_session(client, complete=False)

    assert start(client, session).status_code == 409


def test_start_unknown_concept(client):
    session = create_session(client)

    assert (
        start(
            client,
            session,
            "unknown",
        ).status_code
        == 404
    )


def test_cross_curriculum_concept(client):
    session = create_session(client)

    assert (
        start(
            client,
            session,
            "net.dns",
        ).status_code
        == 404
    )


def test_prerequisite_enforcement(client):
    session = create_session(client)

    assert (
        start(
            client,
            session,
            "linux.permissions",
        ).status_code
        == 409
    )


def test_public_assessment_contract(client):
    session = create_session(client)
    attempt = assessment(client, session)

    assert attempt["session_id"] == session
    assert attempt["concept_id"] == "linux.os"
    assert attempt["total_questions"] == 5
    assert attempt["passing_score"] == 0.8

    for question in attempt["questions"]:
        assert set(question) == {
            "id",
            "concept_id",
            "prompt",
            "options",
        }

        assert len(question["options"]) == 4


def test_resume_preserves_public_assessment(client):
    session = create_session(client)

    first = assessment(client, session)
    second = assessment(client, session)

    assert first == second


@pytest.mark.parametrize("correct_count", range(6))
def test_scoring_boundaries(client, correct_count):
    session = create_session(client)
    attempt = assessment(client, session)

    response = submit(
        client,
        attempt,
        correct_count=correct_count,
    )

    assert response.status_code == 200

    result = response.json()

    assert result["correct"] == correct_count
    assert result["score"] == correct_count / 5
    assert result["passed"] == (correct_count >= 4)
    assert result["mastery_verified"] == result["passed"]


def test_completed_result_retrieval(client):
    session = create_session(client)
    attempt = assessment(client, session)

    response = submit(client, attempt)

    assert response.status_code == 200

    stored = client.get(result_url(session, attempt["attempt_id"]))

    assert stored.status_code == 200
    assert stored.json() == response.json()


def test_incomplete_result_rejected(client):
    session = create_session(client)
    attempt = assessment(client, session)

    response = client.get(result_url(session, attempt["attempt_id"]))

    assert response.status_code == 409


def test_unknown_attempt(client):
    session = create_session(client)

    response = client.get(result_url(session, "unknown"))

    assert response.status_code == 404


def test_replay_rejected(client):
    session = create_session(client)
    attempt = assessment(client, session)

    assert submit(client, attempt).status_code == 200
    assert submit(client, attempt).status_code == 409


def test_duplicate_answer_rejected(client):
    session = create_session(client)
    attempt = assessment(client, session)

    payload = submission(attempt)
    payload["answers"][1] = payload["answers"][0]

    response = client.post(
        f"{BASE}/mastery/submit",
        json=payload,
    )

    assert response.status_code == 400
    assert assessment(client, session) == attempt


def test_partial_submission_rejected(client):
    session = create_session(client)
    attempt = assessment(client, session)

    payload = submission(attempt)
    payload["answers"].pop()

    response = client.post(
        f"{BASE}/mastery/submit",
        json=payload,
    )

    assert response.status_code == 422


@pytest.mark.parametrize(
    "selected_index",
    [-1, 4, True, "1", 1.5],
)
def test_invalid_selected_index(client, selected_index):
    session = create_session(client)
    attempt = assessment(client, session)

    payload = submission(attempt)
    payload["answers"][0]["selected_index"] = selected_index

    response = client.post(
        f"{BASE}/mastery/submit",
        json=payload,
    )

    assert response.status_code == 422


def test_client_cannot_supply_mastery(client):
    session = create_session(client)
    attempt = assessment(client, session)

    payload = submission(attempt)
    payload["mastery_verified"] = True

    response = client.post(
        f"{BASE}/mastery/submit",
        json=payload,
    )

    assert response.status_code == 422


def test_cross_session_submission_rejected(client):
    first = create_session(client)
    second = create_session(client)

    attempt = assessment(client, first)

    payload = submission(attempt)
    payload["session_id"] = second

    response = client.post(
        f"{BASE}/mastery/submit",
        json=payload,
    )

    assert response.status_code == 404


def test_cross_session_result_rejected(client):
    first = create_session(client)
    second = create_session(client)

    attempt = assessment(client, first)

    assert submit(client, attempt).status_code == 200

    response = client.get(result_url(second, attempt["attempt_id"]))

    assert response.status_code == 404


def test_failure_and_retry(client):
    session = create_session(client)
    first = assessment(client, session)

    failed = submit(
        client,
        first,
        correct_count=2,
    )

    assert failed.status_code == 200
    assert not failed.json()["mastery_verified"]

    assert (
        start(
            client,
            session,
            "linux.shell",
        ).status_code
        == 409
    )

    second = assessment(client, session)

    assert second["attempt_id"] != first["attempt_id"]

    passed = submit(client, second)

    assert passed.status_code == 200
    assert passed.json()["mastery_verified"]


def test_verified_mastery_unlocks_concept(client):
    session = create_session(client)
    attempt = assessment(client, session)

    assert submit(client, attempt).status_code == 200

    unlocked = assessment(
        client,
        session,
        "linux.shell",
    )

    assert unlocked["concept_id"] == "linux.shell"


def test_mastered_concept_cannot_restart(client):
    session = create_session(client)
    attempt = assessment(client, session)

    assert submit(client, attempt).status_code == 200
    assert start(client, session).status_code == 409


@pytest.mark.parametrize("topic", [LINUX, NETWORKING])
def test_full_curriculum_journey(client, topic):
    session = create_session(client, topic)

    diagnostics_path = f"{BASE}/diagnostics/{session}/results"

    original = client.get(diagnostics_path).json()

    engine = MasteryEngine(topic)

    for concept in engine.knowledge.learning_order():
        attempt = assessment(
            client,
            session,
            concept,
        )

        response = submit(
            client,
            attempt,
            topic,
        )

        assert response.status_code == 200
        assert response.json()["mastery_verified"]

    response = client.get(f"{BASE}/sessions/{session}")

    assert response.status_code == 200
    assert response.json()["status"] == "completed"

    assert client.get(diagnostics_path).json() == original


def test_openapi_contract(client):
    schema = client.get("/openapi.json").json()

    expected = {
        f"{BASE}/mastery/start": "post",
        f"{BASE}/mastery/retention/start": "post",
        f"{BASE}/mastery/submit": "post",
        (f"{BASE}/mastery/{{session_id}}/attempts/{{attempt_id}}"): "get",
    }

    for path, method in expected.items():
        assert path in schema["paths"]

        operation = schema["paths"][path][method]

        assert "200" in operation["responses"]
        assert "404" in operation["responses"]
        assert "409" in operation["responses"]

    components = schema["components"]["schemas"]

    for name in (
        "MasteryStart",
        "MasterySubmit",
        "MasteryAssessment",
        "MasteryResult",
    ):
        assert name in components

    assert "/api/v1/studio/ask" in schema["paths"]
    assert "/api/v1/studio/evaluation" in schema["paths"]
    assert len(schema["paths"]) == 21


def test_verified_mastery_appears_in_knowledge_graph(client):
    session = create_session(client)

    attempt = assessment(client, session)
    result = submit(client, attempt)

    assert result.status_code == 200
    assert result.json()["mastery_verified"] is True

    response = client.get(f"{BASE}/knowledge-graph/{session}")

    assert response.status_code == 200, response.text

    graph = response.json()
    node = next(item for item in graph["nodes"] if item["id"] == "linux.os")

    assert node["status"] == "mastered"
    assert node["mastery"] == 1.0


def test_failed_mastery_does_not_mark_graph_node_mastered(client):
    session = create_session(client)

    attempt = assessment(client, session)
    result = submit(
        client,
        attempt,
        correct_count=3,
    )

    assert result.status_code == 200
    assert result.json()["mastery_verified"] is False

    response = client.get(f"{BASE}/knowledge-graph/{session}")

    assert response.status_code == 200, response.text

    graph = response.json()
    node = next(item for item in graph["nodes"] if item["id"] == "linux.os")

    assert node["status"] != "mastered"


def read_learning_path(client, session_id):
    response = client.get(f"{BASE}/learning-path/{session_id}")

    assert response.status_code == 200, response.text
    return response.json()


def test_adaptive_path_initial_state(client):
    session = create_session(client)
    path = read_learning_path(client, session)

    assert path["total_concepts"] == 8
    assert len(path["steps"]) == 8
    assert path["next_concept_id"] == "linux.os"


def test_adaptive_path_removes_mastered_concept(client):
    session = create_session(client)

    before = read_learning_path(client, session)

    attempt = assessment(client, session)
    response = submit(client, attempt)

    assert response.status_code == 200
    assert response.json()["mastery_verified"]

    after = read_learning_path(client, session)

    assert after["total_concepts"] == 7
    assert len(after["steps"]) == 7

    assert "linux.os" not in {step["concept_id"] for step in after["steps"]}

    assert after["estimated_minutes"] < before["estimated_minutes"]

    assert after["diagnostic_score"] == before["diagnostic_score"]

    assert [step["position"] for step in after["steps"]] == list(range(1, 8))


def test_adaptive_path_failed_mastery_preserves_path(client):
    session = create_session(client)

    before = read_learning_path(client, session)

    attempt = assessment(client, session)

    response = submit(
        client,
        attempt,
        correct_count=2,
    )

    assert response.status_code == 200
    assert not response.json()["mastery_verified"]

    after = read_learning_path(client, session)

    assert before == after


def test_adaptive_path_session_isolation(client):
    first = create_session(client)
    second = create_session(client)

    before = read_learning_path(client, second)

    attempt = assessment(client, first)

    assert submit(client, attempt).status_code == 200

    assert read_learning_path(client, second) == before

    assert read_learning_path(client, first)["total_concepts"] == 7


@pytest.mark.parametrize("topic", [LINUX, NETWORKING])
def test_adaptive_path_complete_curriculum(client, topic):
    session = create_session(client, topic)

    engine = MasteryEngine(topic)
    mastered = set()

    while True:
        path = read_learning_path(client, session)

        assert path["total_concepts"] == 8 - len(mastered)

        assert path["total_concepts"] == (
            path["remediation_concepts"] + path["verification_concepts"]
        )

        assert path["estimated_minutes"] == sum(
            step["estimated_minutes"] for step in path["steps"]
        )

        assert not mastered.intersection(step["concept_id"] for step in path["steps"])

        concept = path["next_concept_id"]

        if concept is None:
            break

        assert len(mastered) < 8
        assert concept not in mastered

        assert set(engine.knowledge.prerequisites(concept)).issubset(mastered)

        attempt = assessment(
            client,
            session,
            concept,
        )

        response = submit(
            client,
            attempt,
            topic,
        )

        assert response.status_code == 200
        assert response.json()["mastery_verified"]

        mastered.add(concept)

    assert len(mastered) == 8

    final = read_learning_path(client, session)

    assert final["steps"] == []
    assert final["next_concept_id"] is None
    assert final["total_concepts"] == 0
    assert final["estimated_minutes"] == 0
    assert final["remediation_concepts"] == 0
    assert final["verification_concepts"] == 0

    response = client.get(f"{BASE}/sessions/{session}")

    assert response.status_code == 200
    assert response.json()["status"] == "completed"


def test_adaptive_path_restart_persistence(tmp_path):
    url = f"sqlite+aiosqlite:///{tmp_path / 'adaptive_restart.db'}"

    with TestClient(create_app(database_url=url)) as first:
        session = create_session(first)

        attempt = assessment(first, session)

        assert submit(first, attempt).status_code == 200

        expected = read_learning_path(first, session)

        graph = first.get(f"{BASE}/knowledge-graph/{session}")

        assert graph.status_code == 200
        expected_graph = graph.json()

    with TestClient(create_app(database_url=url)) as second:
        recovered = read_learning_path(second, session)

        assert recovered == expected
        assert recovered["total_concepts"] == 7

        graph = second.get(f"{BASE}/knowledge-graph/{session}")

        assert graph.status_code == 200
        assert graph.json() == expected_graph

        nodes = {node["id"]: node for node in graph.json()["nodes"]}

        assert nodes["linux.os"]["status"] == "mastered"


def read_progress(client, session_id):
    response = client.get(f"{BASE}/progress/{session_id}")
    assert response.status_code == 200, response.text
    return response.json()


def test_progress_unknown_session(client):
    response = client.get(f"{BASE}/progress/unknown")
    assert response.status_code == 404


def test_progress_created_session(client):
    session = create_session(client, complete=False)
    progress = read_progress(client, session)

    assert progress["status"] == "created"
    assert progress["next_action"] == "start_diagnostics"
    assert progress["diagnostic_answered"] == 0
    assert progress["diagnostic_total"] == 24
    assert progress["diagnostic_score"] is None
    assert progress["mastery_percentage"] == 0
    assert progress["total_concepts"] == 8
    assert progress["remaining_count"] == 8
    assert progress["available_concepts"] == []
    assert len(progress["locked_concepts"]) == 8


def test_progress_diagnostic_resume(client):
    session = create_session(client, complete=False)

    response = client.post(
        f"{BASE}/diagnostics/start",
        json={"session_id": session},
    )
    assert response.status_code == 200

    question = response.json()["questions"][0]

    response = client.post(
        f"{BASE}/diagnostics/answer",
        json={
            "session_id": session,
            "question_id": question["id"],
            "selected_index": 0,
            "confidence": 0.5,
        },
    )
    assert response.status_code == 200

    progress = read_progress(client, session)

    assert progress["next_action"] == "continue_diagnostics"
    assert progress["diagnostic_answered"] == 1
    assert progress["answered_question_ids"] == [question["id"]]
    assert progress["diagnostic_score"] is None
    assert progress["mastered_count"] == 0


def test_progress_ready_to_learn(client):
    session = create_session(client)
    progress = read_progress(client, session)

    assert progress["status"] == "learning"
    assert progress["diagnostic_completed"]
    assert progress["diagnostic_answered"] == 24
    assert progress["next_action"] == "learn_concept"
    assert progress["next_concept_id"] == "linux.os"
    assert progress["available_concepts"] == ["linux.os"]
    assert progress["mastery_percentage"] == 0


def test_progress_active_assessment(client):
    session = create_session(client)
    attempt = assessment(client, session)

    progress = read_progress(client, session)

    assert progress["next_action"] == "resume_mastery"
    assert progress["active_attempt_id"] == attempt["attempt_id"]
    assert progress["total_attempts"] == 1
    assert progress["attempts"][0]["score"] is None


def test_progress_failed_assessment(client):
    session = create_session(client)
    attempt = assessment(client, session)

    response = submit(client, attempt, correct_count=2)
    assert response.status_code == 200

    progress = read_progress(client, session)

    assert progress["next_action"] == "review_concept"
    assert progress["failed_attempts"] == 1
    assert progress["mastered_count"] == 0
    assert progress["mastery_percentage"] == 0
    assert progress["attempts"][0]["score"] == 0.4


def test_progress_successful_retry(client):
    session = create_session(client)

    first = assessment(client, session)
    assert submit(client, first, correct_count=2).status_code == 200

    second = assessment(client, session)
    assert submit(client, second).status_code == 200

    progress = read_progress(client, session)

    assert progress["mastered_count"] == 1
    assert progress["remaining_count"] == 7
    assert progress["mastery_percentage"] == 12.5
    assert progress["mastered_concepts"] == ["linux.os"]
    assert progress["passed_attempts"] == 1
    assert progress["failed_attempts"] == 1
    assert progress["total_attempts"] == 2
    assert progress["next_action"] == "learn_concept"

    path = read_learning_path(client, session)

    assert progress["next_concept_id"] == path["next_concept_id"]
    assert progress["estimated_remaining_minutes"] == path["estimated_minutes"]


@pytest.mark.parametrize("topic", [LINUX, NETWORKING])
def test_progress_complete_curriculum(client, topic):
    session = create_session(client, topic)
    engine = MasteryEngine(topic)

    for count in range(8):
        progress = read_progress(client, session)

        assert progress["mastered_count"] == count
        assert progress["remaining_count"] == 8 - count
        assert progress["mastery_percentage"] == count * 12.5

        concept = progress["next_concept_id"]

        assert concept in progress["available_concepts"]
        assert set(engine.knowledge.prerequisites(concept)).issubset(
            progress["mastered_concepts"]
        )

        lesson = client.post(
            f"{BASE}/tutor/explain",
            json={
                "session_id": session,
                "concept_id": concept,
                "use_ai": False,
            },
        )

        assert lesson.status_code == 200, lesson.text
        assert lesson.json()["source"] == "curated"
        assert not lesson.json()["mastery_verified"]

        attempt = assessment(client, session, concept)
        response = submit(client, attempt, topic)

        assert response.status_code == 200
        assert response.json()["mastery_verified"]

    final = read_progress(client, session)

    assert final["status"] == "completed"
    assert final["next_action"] == "completed"
    assert final["mastery_percentage"] == 100
    assert final["mastered_count"] == 8
    assert final["remaining_count"] == 0
    assert final["next_concept_id"] is None
    assert final["estimated_remaining_minutes"] == 0
    assert final["available_concepts"] == []
    assert final["locked_concepts"] == []
    assert final["passed_attempts"] == 8


def test_progress_restart_recovery(tmp_path):
    url = f"sqlite+aiosqlite:///{tmp_path / 'progress_restart.db'}"

    with TestClient(create_app(database_url=url)) as first:
        session = create_session(first)

        attempt = assessment(first, session)
        assert submit(first, attempt).status_code == 200

        progress = read_progress(first, session)
        next_concept = progress["next_concept_id"]

        active = assessment(first, session, next_concept)
        expected = read_progress(first, session)

        assert expected["next_action"] == "resume_mastery"

    with TestClient(create_app(database_url=url)) as second:
        recovered = read_progress(second, session)

        assert recovered == expected
        assert recovered["mastery_percentage"] == 12.5
        assert recovered["active_attempt_id"] == active["attempt_id"]

        resumed = assessment(second, session, next_concept)
        assert resumed == active


def test_progress_session_isolation(client):
    first = create_session(client)
    second = create_session(client)

    baseline = read_progress(client, second)

    attempt = assessment(client, first)
    assert submit(client, attempt).status_code == 200

    assert read_progress(client, second) == baseline
    assert read_progress(client, first)["mastered_count"] == 1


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


def test_studio_evaluation_mastery_restart(tmp_path):
    url = f"sqlite+aiosqlite:///{tmp_path / 'evaluation.db'}"
    endpoint = f"{BASE}/studio/evaluation"

    with TestClient(create_app(database_url=url)) as client:
        session = create_session(client)

        first = assessment(client, session)
        failed = submit(client, first, correct_count=2)
        assert failed.status_code == 200
        assert not failed.json()["passed"]

        second = assessment(client, session)
        passed = submit(client, second)
        assert passed.status_code == 200
        assert passed.json()["passed"]

        progress = read_progress(client, session)
        active = assessment(client, session, progress["next_concept_id"])
        assert active["attempt_id"]

        payload = {
            "consent": True,
            "session_ids": [session],
        }

        response = client.post(endpoint, json=payload)
        assert response.status_code == 200

        expected = response.json()
        row = expected["sessions"][0]

        assert row["diagnostic_answered"] == 24
        assert row["diagnostic_total"] == 24
        assert row["diagnostic_score"] == 1.0
        assert row["average_confidence"] == pytest.approx(0.95)
        assert row["mastered_count"] == 1
        assert row["total_concepts"] == 8
        assert row["passed_attempts"] == 1
        assert row["failed_attempts"] == 1
        assert row["active_attempts"] == 1
        assert expected["unavailable_count"] == 0
        assert session not in response.text

    with TestClient(create_app(database_url=url)) as client:
        recovered = client.post(endpoint, json=payload)
        assert recovered.status_code == 200
        assert recovered.json() == expected


def test_retention_requires_previous_mastery(client):
    session_id = create_session(client)

    response = client.post(
        f"{BASE}/mastery/retention/start",
        json={
            "session_id": session_id,
            "concept_id": "linux.os",
        },
    )

    assert response.status_code == 409


def test_retention_preserves_mastery(client):
    session_id = create_session(client)

    original = assessment(client, session_id)
    submit(client, original, correct_count=5)

    before = client.get(f"{BASE}/progress/{session_id}").json()

    assert "linux.os" in before["mastered_concepts"]

    payload = {
        "session_id": session_id,
        "concept_id": "linux.os",
    }

    assert (
        client.post(
            f"{BASE}/mastery/start",
            json=payload,
        ).status_code
        == 409
    )

    response = client.post(
        f"{BASE}/mastery/retention/start",
        json=payload,
    )

    assert response.status_code == 200, response.text
    recall = response.json()

    assert recall["attempt_id"] != original["attempt_id"]

    recovered = client.post(
        f"{BASE}/mastery/retention/start",
        json=payload,
    )

    assert recovered.status_code == 200
    assert recovered.json() == recall

    submit(client, recall, correct_count=2)

    after = client.get(f"{BASE}/progress/{session_id}").json()

    assert after["mastered_count"] == before["mastered_count"]
    assert "linux.os" in after["mastered_concepts"]

    revision = next(
        item for item in after["revision_schedule"] if item["concept_id"] == "linux.os"
    )

    assert revision["attempt_id"] == recall["attempt_id"]
    assert revision["score"] == 0.4
    assert revision["interval_days"] == 0
    assert revision["due_at"] == revision["completed_at"]

    retry = client.post(
        f"{BASE}/mastery/retention/start",
        json=payload,
    )

    assert retry.status_code == 200
    assert retry.json()["attempt_id"] != recall["attempt_id"]

    submit(client, retry.json(), correct_count=5)

    final = client.get(f"{BASE}/progress/{session_id}").json()

    assert final["mastered_count"] == before["mastered_count"]

    revision = next(
        item for item in final["revision_schedule"] if item["concept_id"] == "linux.os"
    )

    assert revision["score"] == 1.0
    assert revision["interval_days"] == 3
