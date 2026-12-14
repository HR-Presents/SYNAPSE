import networkx as nx
import pytest

from app.curriculum.concepts import Concept
from app.engines.knowledge.graph import (
    CurriculumError,
    KnowledgeEngine,
)


@pytest.mark.parametrize(
    "topic",
    [
        "linux-fundamentals",
        "networking-fundamentals",
    ],
)
def test_valid_curriculum(topic):
    engine = KnowledgeEngine.for_topic(topic)

    assert len(engine.concepts) == 8
    assert nx.is_directed_acyclic_graph(engine.graph)


def test_learning_order_respects_dependencies():
    engine = KnowledgeEngine.for_topic("linux-fundamentals")

    order = engine.learning_order()

    for source, target in engine.graph.edges():
        assert order.index(source) < order.index(target)


def test_transitive_prerequisites():
    engine = KnowledgeEngine.for_topic("linux-fundamentals")

    required = engine.prerequisites("linux.administration")

    assert len(required) == 7
    assert "linux.os" in required
    assert "linux.permissions" in required


def test_initial_available_concepts():
    engine = KnowledgeEngine.for_topic("linux-fundamentals")

    assert engine.available_concepts(set()) == ["linux.os"]


def test_unlock_prerequisites():
    engine = KnowledgeEngine.for_topic("linux-fundamentals")

    available = engine.available_concepts({"linux.os"})

    assert set(available) == {
        "linux.shell",
        "linux.filesystem",
        "linux.users",
    }


def test_cycle_rejected():
    concepts = (
        Concept("a", "A", "A", ("b",)),
        Concept("b", "B", "B", ("a",)),
    )

    with pytest.raises(CurriculumError):
        KnowledgeEngine(concepts)


def test_missing_prerequisite_rejected():
    concepts = (Concept("a", "A", "A", ("missing",)),)

    with pytest.raises(CurriculumError):
        KnowledgeEngine(concepts)


def test_duplicate_concepts_rejected():
    concepts = (
        Concept("a", "A", "A"),
        Concept("a", "Duplicate", "Duplicate"),
    )

    with pytest.raises(CurriculumError):
        KnowledgeEngine(concepts)


def test_empty_curriculum_rejected():
    with pytest.raises(CurriculumError):
        KnowledgeEngine(())


def test_initial_graph_unknown():
    engine = KnowledgeEngine.for_topic("linux-fundamentals")

    graph = engine.snapshot()

    assert len(graph.nodes) == 8

    assert all(node.status == "unknown" and node.mastery == 0.0 for node in graph.nodes)


def test_evidence_snapshot():
    engine = KnowledgeEngine.for_topic("linux-fundamentals")

    graph = engine.snapshot(
        {
            "linux.os": 0.9,
            "linux.shell": 0.2,
        }
    )

    nodes = {node.id: node for node in graph.nodes}

    assert nodes["linux.os"].status == "learning"
    assert nodes["linux.shell"].status == "gap"
    assert nodes["linux.users"].status == "unknown"


def test_invalid_score_rejected():
    engine = KnowledgeEngine.for_topic("linux-fundamentals")

    with pytest.raises(ValueError):
        engine.snapshot({"linux.os": 1.5})


def test_unknown_evidence_rejected():
    engine = KnowledgeEngine.for_topic("linux-fundamentals")

    with pytest.raises(ValueError):
        engine.snapshot({"unknown": 0.5})


def test_unknown_topic_rejected():
    with pytest.raises(KeyError):
        KnowledgeEngine.for_topic("invalid")


def test_unknown_mastered_concept_rejected():
    engine = KnowledgeEngine.for_topic("linux-fundamentals")

    with pytest.raises(ValueError):
        engine.available_concepts({"invalid"})
