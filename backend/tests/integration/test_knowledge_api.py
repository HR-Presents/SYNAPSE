import pytest
from fastapi.testclient import TestClient

from app.main import create_app


@pytest.fixture
def client(tmp_path):
    url = f"sqlite+aiosqlite:///{tmp_path / 'graph.db'}"

    with TestClient(create_app(url)) as test_client:
        yield test_client


@pytest.mark.parametrize(
    "topic,prefix",
    [
        ("linux-fundamentals", "linux."),
        ("networking-fundamentals", "net."),
    ],
)
def test_knowledge_graph(client, topic, prefix):
    session = client.post(
        "/api/v1/sessions",
        json={"topic_id": topic},
    ).json()

    response = client.get(f"/api/v1/knowledge-graph/{session['id']}")

    assert response.status_code == 200

    graph = response.json()

    assert len(graph["nodes"]) == 8
    assert graph["edges"]

    ids = {node["id"] for node in graph["nodes"]}

    assert all(node_id.startswith(prefix) for node_id in ids)

    assert all(node["status"] == "unknown" for node in graph["nodes"])

    assert all(
        edge["source"] in ids
        and edge["target"] in ids
        and edge["relation"] == "prerequisite"
        for edge in graph["edges"]
    )


def test_unknown_graph_session(client):
    response = client.get("/api/v1/knowledge-graph/nonexistent")

    assert response.status_code == 404
