import pytest
from fastapi.testclient import TestClient

from app.curriculum.concepts import CURRICULA
from app.main import create_app


@pytest.fixture
def database_url(tmp_path):
    return f"sqlite+aiosqlite:///{tmp_path / 'test.db'}"


@pytest.fixture
def client(database_url):
    with TestClient(create_app(database_url)) as test_client:
        yield test_client


def test_topic_catalog(client):
    response = client.get("/api/v1/topics")

    assert response.status_code == 200

    topics = response.json()

    assert len(topics) == len(CURRICULA)
    assert {topic["id"] for topic in topics} == set(CURRICULA)
    assert {"linux-fundamentals", "networking-fundamentals"}.issubset(
        {topic["id"] for topic in topics}
    )


def test_create_session(client):
    response = client.post(
        "/api/v1/sessions",
        json={"topic_id": "linux-fundamentals"},
    )

    assert response.status_code == 201

    data = response.json()

    assert data["id"]
    assert data["status"] == "created"
    assert data["topic_id"] == "linux-fundamentals"
    assert data["created_at"]


def test_read_session(client):
    created = client.post(
        "/api/v1/sessions",
        json={"topic_id": "linux-fundamentals"},
    ).json()

    response = client.get(
        f"/api/v1/sessions/{created['id']}",
    )

    assert response.status_code == 200
    assert response.json() == created


def test_invalid_topic(client):
    response = client.post(
        "/api/v1/sessions",
        json={"topic_id": "invalid-topic"},
    )

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "HTTP_404"


def test_unknown_session(client):
    response = client.get(
        "/api/v1/sessions/nonexistent",
    )

    assert response.status_code == 404


def test_missing_topic(client):
    response = client.post(
        "/api/v1/sessions",
        json={},
    )

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"


def test_extra_fields_rejected(client):
    response = client.post(
        "/api/v1/sessions",
        json={
            "topic_id": "linux-fundamentals",
            "status": "completed",
        },
    )

    assert response.status_code == 422


def test_unique_session_ids(client):
    payload = {"topic_id": "linux-fundamentals"}

    first = client.post(
        "/api/v1/sessions",
        json=payload,
    ).json()

    second = client.post(
        "/api/v1/sessions",
        json=payload,
    ).json()

    assert first["id"] != second["id"]


def test_session_persists_after_restart(database_url):
    with TestClient(create_app(database_url)) as first:
        created = first.post(
            "/api/v1/sessions",
            json={"topic_id": "networking-fundamentals"},
        ).json()

    with TestClient(create_app(database_url)) as second:
        response = second.get(
            f"/api/v1/sessions/{created['id']}",
        )

        assert response.status_code == 200
        assert response.json() == created
