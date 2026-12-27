from collections.abc import Mapping

import networkx as nx

from app.curriculum.concepts import Concept, get_concepts
from app.schemas.learning import (
    KnowledgeEdge,
    KnowledgeGraph,
    KnowledgeNode,
)


class CurriculumError(ValueError):
    pass


class KnowledgeEngine:
    def __init__(self, concepts: tuple[Concept, ...]) -> None:
        self.concepts = {concept.id: concept for concept in concepts}

        if len(self.concepts) != len(concepts):
            raise CurriculumError("Duplicate concept identifiers.")

        if not concepts:
            raise CurriculumError("Curriculum cannot be empty.")

        self.graph = nx.DiGraph()

        for concept in concepts:
            self.graph.add_node(concept.id)

        for concept in concepts:
            for prerequisite in concept.prerequisites:
                if prerequisite not in self.concepts:
                    raise CurriculumError(f"Unknown prerequisite: {prerequisite}")

                self.graph.add_edge(
                    prerequisite,
                    concept.id,
                )

        if not nx.is_directed_acyclic_graph(self.graph):
            raise CurriculumError("Circular curriculum dependencies detected.")

        nx.freeze(self.graph)

    @classmethod
    def for_topic(cls, topic_id: str) -> "KnowledgeEngine":
        return cls(get_concepts(topic_id))

    def learning_order(self) -> list[str]:
        return list(nx.lexicographical_topological_sort(self.graph))

    def prerequisites(self, concept_id: str) -> list[str]:
        if concept_id not in self.concepts:
            raise KeyError(concept_id)

        required = nx.ancestors(self.graph, concept_id)

        return [node for node in self.learning_order() if node in required]

    def available_concepts(
        self,
        mastered: set[str],
    ) -> list[str]:
        if not mastered.issubset(self.concepts):
            raise ValueError("Unknown mastered concept.")

        return [
            node
            for node in self.learning_order()
            if node not in mastered and set(self.prerequisites(node)).issubset(mastered)
        ]

    def snapshot(
        self,
        evidence: Mapping[str, float] | None = None,
        mastered: set[str] | None = None,
    ) -> KnowledgeGraph:
        evidence = evidence or {}
        mastered = mastered or set()

        if not set(evidence).issubset(self.concepts):
            raise ValueError("Unknown evidence concept.")

        if not mastered.issubset(self.concepts):
            raise ValueError("Unknown mastered concept.")

        nodes = []

        for concept_id in self.learning_order():
            concept = self.concepts[concept_id]
            score = evidence.get(concept_id, 0.0)

            if not 0.0 <= score <= 1.0:
                raise ValueError("Invalid mastery score.")

            if concept_id in mastered:
                score = 1.0
                status = "mastered"
            elif concept_id not in evidence:
                status = "unknown"
            elif score < 0.5:
                status = "gap"
            else:
                status = "learning"

            nodes.append(
                KnowledgeNode(
                    id=concept.id,
                    label=concept.label,
                    mastery=score,
                    status=status,
                )
            )

        edges = [
            KnowledgeEdge(
                source=source,
                target=target,
            )
            for source, target in sorted(self.graph.edges())
        ]

        return KnowledgeGraph(
            nodes=nodes,
            edges=edges,
        )
