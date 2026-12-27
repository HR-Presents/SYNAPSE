import pytest
from fastapi.testclient import TestClient

from app.curriculum.catalog import list_topics
from app.engines.knowledge.graph import KnowledgeEngine
from app.main import create_app

BASE = "/api/v1"

TOPIC_IDS = [topic.id for topic in list_topics()]


@pytest.fixture
def client(tmp_path):
    url = f"sqlite+aiosqlite:///{tmp_path / 'curriculum.db'}"

    with TestClient(create_app(database_url=url)) as test:
        yield test


@pytest.mark.parametrize("topic_id", TOPIC_IDS)
def test_complete_curriculum_lessons(client, topic_id):
    response = client.get(f"{BASE}/topics/{topic_id}/lessons")

    assert response.status_code == 200, response.text

    result = response.json()

    engine = KnowledgeEngine.for_topic(topic_id)

    assert result["topic_id"] == topic_id
    assert result["total_lessons"] == len(engine.concepts)
    assert result["total_lessons"] == 8

    assert [
        lesson["concept_id"] for lesson in result["lessons"]
    ] == engine.learning_order()

    completed = set()

    for lesson in result["lessons"]:
        assert set(lesson["prerequisites"]).issubset(completed)

        content = lesson["content"]

        assert len(content["explanation"]) >= 20
        assert len(content["key_points"]) == 3
        assert content["example"]
        assert content["practice_question"]
        assert content["hint"]

        assert "correct_index" not in content
        assert "correct_answer" not in content

        completed.add(lesson["concept_id"])


@pytest.mark.parametrize("topic_id", TOPIC_IDS)
def test_individual_lessons(client, topic_id):
    response = client.get(f"{BASE}/topics/{topic_id}/lessons")

    assert response.status_code == 200

    for expected in response.json()["lessons"]:
        concept = expected["concept_id"]

        lesson = client.get(f"{BASE}/topics/{topic_id}/lessons/{concept}")

        assert lesson.status_code == 200
        assert lesson.json() == expected


def test_unknown_curriculum(client):
    response = client.get(f"{BASE}/topics/unknown/lessons")

    assert response.status_code == 404


def test_unknown_concept(client):
    response = client.get(f"{BASE}/topics/linux-fundamentals/lessons/unknown")

    assert response.status_code == 404


def test_cross_curriculum_concept(client):
    response = client.get(f"{BASE}/topics/linux-fundamentals/lessons/net.ip")

    assert response.status_code == 404


def test_curriculum_catalog_consistency(client):
    response = client.get(f"{BASE}/topics")

    assert response.status_code == 200

    published = {topic["id"] for topic in response.json()}

    assert published == set(TOPIC_IDS)

    for topic_id in published:
        response = client.get(f"{BASE}/topics/{topic_id}/lessons")

        assert response.status_code == 200
        assert response.json()["total_lessons"] == 8


def test_curriculum_openapi_contract(client):
    schema = client.get("/openapi.json").json()

    assert f"{BASE}/topics/{{topic_id}}/lessons" in schema["paths"]

    assert f"{BASE}/topics/{{topic_id}}/lessons/{{concept_id}}" in schema["paths"]
