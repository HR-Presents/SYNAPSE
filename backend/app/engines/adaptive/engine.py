import networkx as nx

from app.engines.diagnostics.scoring import DiagnosticEngine
from app.engines.knowledge.graph import KnowledgeEngine
from app.engines.misconceptions.engine import MisconceptionEngine
from app.schemas.adaptive import (
    LearningAction,
    LearningPath,
    LearningPriority,
    LearningStep,
)
from app.schemas.diagnostics import DiagnosticAnswer

MISCONCEPTION_WEIGHTS = {
    "limited": 0.25,
    "moderate": 0.65,
    "strong": 1.0,
}

ACTION_MINUTES = {
    "relearn": 15,
    "correct_misconception": 12,
    "reinforce": 8,
    "verify": 5,
}


class AdaptiveEngine:
    def __init__(self, topic_id: str) -> None:
        self.topic_id = topic_id
        self.knowledge = KnowledgeEngine.for_topic(topic_id)
        self.diagnostics = DiagnosticEngine(topic_id)
        self.misconceptions = MisconceptionEngine(topic_id)

    @staticmethod
    def priority_level(score: float) -> LearningPriority:
        if score >= 75:
            return "critical"
        if score >= 50:
            return "high"
        if score >= 25:
            return "medium"
        return "low"

    def generate(
        self,
        session_id: str,
        answers: list[DiagnosticAnswer],
    ) -> LearningPath:
        result = self.diagnostics.results(
            session_id,
            answers,
        )

        if not result.completed:
            raise ValueError("Complete diagnostic evidence is required.")

        report = self.misconceptions.analyze(
            session_id,
            answers,
        )

        assessments = {item.concept_id: item for item in result.concepts}

        insights = {item.concept_id: item for item in report.concepts}

        candidates: dict[str, LearningStep] = {}

        total = len(self.knowledge.concepts)

        for concept_id, concept in self.knowledge.concepts.items():
            assessment = assessments[concept_id]
            insight = insights[concept_id]

            findings = [
                item for item in report.findings if concept_id in item.concept_ids
            ]

            misconception_weight = max(
                (MISCONCEPTION_WEIGHTS[item.strength] for item in findings),
                default=0.0,
            )

            deficit = 1.0 - assessment.score

            fragility = insight.fragile_understanding / max(assessment.answered, 1)

            downstream = len(
                nx.descendants(
                    self.knowledge.graph,
                    concept_id,
                )
            ) / max(total - 1, 1)

            needs_attention = (
                deficit > 0
                or misconception_weight > 0
                or fragility > 0
                or assessment.average_confidence < 0.7
            )

            priority_score = round(
                55 * deficit
                + 25 * misconception_weight
                + 10 * fragility
                + 10 * downstream * needs_attention,
                2,
            )

            action: LearningAction
            reasons: list[str] = []
            objectives = [concept.description]

            if assessment.score < 0.5:
                action = "relearn"
                reasons.append("Substantial diagnostic knowledge deficit.")

            elif findings:
                action = "correct_misconception"
                reasons.append("Incorrect answers indicate a possible misconception.")

            elif needs_attention:
                action = "reinforce"
                reasons.append("Understanding requires additional reinforcement.")

            else:
                action = "verify"
                reasons.append(
                    "Strong diagnostic performance requires "
                    "independent mastery verification."
                )

            if insight.fragile_understanding:
                reasons.append("Correct answers were given with low confidence.")

            if assessment.average_confidence < 0.7:
                reasons.append(
                    "Average learner confidence is below the review threshold."
                )

            if insight.weak_prerequisites:
                reasons.append("Foundational prerequisite gaps must be addressed.")

            if findings:
                reasons.extend(
                    f"Misconception evidence: {item.label}." for item in findings
                )

            for evidence in report.evidence:
                if evidence.concept_id == concept_id and not evidence.correct:
                    objectives.append(evidence.correction)

            objectives.append("Demonstrate understanding using independent assessment.")

            candidates[concept_id] = LearningStep(
                position=1,
                concept_id=concept_id,
                title=concept.label,
                description=concept.description,
                action=action,
                priority=self.priority_level(priority_score),
                priority_score=priority_score,
                diagnostic_score=assessment.score,
                average_confidence=assessment.average_confidence,
                prerequisites=self.knowledge.prerequisites(concept_id),
                depends_on=list(concept.prerequisites),
                reasons=list(dict.fromkeys(reasons)),
                objectives=list(dict.fromkeys(objectives)),
                misconception_codes=sorted(item.code for item in findings),
                estimated_minutes=ACTION_MINUTES[action],
            )

        ordered: list[LearningStep] = []
        scheduled: set[str] = set()

        while len(scheduled) < total:
            eligible = [
                step
                for concept_id, step in candidates.items()
                if concept_id not in scheduled
                and set(step.depends_on).issubset(scheduled)
            ]

            if not eligible:
                raise RuntimeError("Unable to resolve learning dependencies.")

            eligible.sort(
                key=lambda step: (
                    -step.priority_score,
                    step.concept_id,
                )
            )

            selected = eligible[0].model_copy(update={"position": len(ordered) + 1})

            ordered.append(selected)
            scheduled.add(selected.concept_id)

        verification_count = sum(step.action == "verify" for step in ordered)

        return LearningPath(
            session_id=session_id,
            topic_id=self.topic_id,
            diagnostic_score=result.score,
            total_concepts=total,
            remediation_concepts=total - verification_count,
            verification_concepts=verification_count,
            estimated_minutes=sum(step.estimated_minutes for step in ordered),
            next_concept_id=(ordered[0].concept_id if ordered else None),
            steps=ordered,
        )
