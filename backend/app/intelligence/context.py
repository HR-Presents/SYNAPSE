from app.curriculum.lessons import get_lesson
from app.engines.adaptive.engine import AdaptiveEngine
from app.engines.diagnostics.scoring import DiagnosticEngine
from app.engines.knowledge.graph import KnowledgeEngine
from app.engines.misconceptions.engine import MisconceptionEngine
from app.schemas.diagnostics import DiagnosticAnswer
from app.schemas.tutor import (
    LearnerContext,
    PrerequisiteEvidence,
    TutorMisconception,
)


class LearnerContextBuilder:
    def __init__(self, topic_id: str) -> None:
        self.topic_id = topic_id

        self.knowledge = KnowledgeEngine.for_topic(topic_id)
        self.diagnostics = DiagnosticEngine(topic_id)
        self.misconceptions = MisconceptionEngine(topic_id)
        self.adaptive = AdaptiveEngine(topic_id)

    def build(
        self,
        session_id: str,
        concept_id: str,
        answers: list[DiagnosticAnswer],
    ) -> LearnerContext:
        if concept_id not in self.knowledge.concepts:
            raise ValueError("Concept does not belong to this curriculum.")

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

        path = self.adaptive.generate(
            session_id,
            answers,
        )

        assessments = {item.concept_id: item for item in result.concepts}

        assessment = assessments[concept_id]

        step = next(item for item in path.steps if item.concept_id == concept_id)

        concept = self.knowledge.concepts[concept_id]

        prerequisites = []

        for prerequisite_id in self.knowledge.prerequisites(concept_id):
            prerequisite = assessments[prerequisite_id]

            prerequisites.append(
                PrerequisiteEvidence(
                    concept_id=prerequisite_id,
                    title=self.knowledge.concepts[prerequisite_id].label,
                    diagnostic_score=prerequisite.score,
                    average_confidence=(prerequisite.average_confidence),
                    requires_attention=(
                        prerequisite.score < 1.0
                        or prerequisite.average_confidence < 0.7
                    ),
                )
            )

        findings = []

        for finding in report.findings:
            if concept_id not in finding.concept_ids:
                continue

            corrections = sorted(
                {
                    evidence.correction
                    for evidence in report.evidence
                    if evidence.concept_id == concept_id
                    and evidence.misconception_code == finding.code
                    and not evidence.correct
                }
            )

            findings.append(
                TutorMisconception(
                    code=finding.code,
                    label=finding.label,
                    strength=finding.strength,
                    corrections=corrections,
                )
            )

        corrections = sorted(
            {
                evidence.correction
                for evidence in report.evidence
                if evidence.concept_id == concept_id and not evidence.correct
            }
        )

        return LearnerContext(
            session_id=session_id,
            topic_id=self.topic_id,
            concept_id=concept_id,
            title=concept.label,
            diagnostic_score=assessment.score,
            average_confidence=assessment.average_confidence,
            answered_questions=assessment.answered,
            correct_answers=assessment.correct,
            action=step.action,
            priority=step.priority,
            learning_position=step.position,
            estimated_minutes=step.estimated_minutes,
            prerequisites=prerequisites,
            misconceptions=findings,
            reasons=step.reasons,
            objectives=step.objectives,
            corrections=corrections,
            lesson=get_lesson(concept_id).content(),
        )
