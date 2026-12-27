from collections import defaultdict

from app.curriculum.misconceptions import MISCONCEPTION_TAXONOMY
from app.engines.diagnostics.scoring import DiagnosticEngine
from app.engines.knowledge.graph import KnowledgeEngine
from app.schemas.diagnostics import DiagnosticAnswer
from app.schemas.misconceptions import (
    AnswerEvidence,
    ConceptInsight,
    EvidenceClassification,
    MisconceptionFinding,
    MisconceptionReport,
)

LOW_CONFIDENCE = 0.4
HIGH_CONFIDENCE = 0.7


class MisconceptionEngine:
    def __init__(self, topic_id: str) -> None:
        self.topic_id = topic_id
        self.diagnostics = DiagnosticEngine(topic_id)
        self.knowledge = KnowledgeEngine.for_topic(topic_id)

    def classify(
        self,
        answer: DiagnosticAnswer,
    ) -> AnswerEvidence:
        correct = self.diagnostics.evaluate(answer)

        question = self.diagnostics.questions[answer.question_id]

        mapping = MISCONCEPTION_TAXONOMY.get(
            (answer.question_id, answer.selected_index)
        )

        classification: EvidenceClassification

        if correct:
            if answer.confidence < LOW_CONFIDENCE:
                classification = "fragile_understanding"
            elif answer.confidence >= HIGH_CONFIDENCE:
                classification = "strong_diagnostic_evidence"
            else:
                classification = "correct_understanding"
        elif answer.confidence < LOW_CONFIDENCE:
            classification = "knowledge_gap"
        elif mapping is None:
            classification = "uncertain_error"
        elif answer.confidence >= HIGH_CONFIDENCE:
            classification = "suspected_misconception"
        else:
            classification = "possible_misconception"

        return AnswerEvidence(
            question_id=question.id,
            concept_id=question.concept_id,
            selected_answer=question.options[answer.selected_index],
            correct_answer=question.options[question.correct_index],
            correct=correct,
            confidence=answer.confidence,
            classification=classification,
            misconception_code=(mapping.code if mapping else None),
            correction=(mapping.correction if mapping else question.explanation),
        )

    def analyze(
        self,
        session_id: str,
        answers: list[DiagnosticAnswer],
    ) -> MisconceptionReport:
        result = self.diagnostics.results(session_id, answers)

        if not result.completed:
            raise ValueError("Complete diagnostic evidence is required.")

        evidence = [
            self.classify(answer)
            for answer in sorted(
                answers,
                key=lambda item: item.question_id,
            )
        ]

        groups: dict[str, list[AnswerEvidence]] = defaultdict(list)

        for item in evidence:
            if item.misconception_code is not None:
                groups[item.misconception_code].append(item)

        labels = {
            definition.code: definition.label
            for definition in MISCONCEPTION_TAXONOMY.values()
        }

        findings = []

        for code, items in sorted(groups.items()):
            high_confidence = sum(item.confidence >= HIGH_CONFIDENCE for item in items)

            if high_confidence >= 2:
                strength = "strong"
            elif high_confidence == 1 or len(items) >= 2:
                strength = "moderate"
            else:
                strength = "limited"

            findings.append(
                MisconceptionFinding(
                    code=code,
                    label=labels[code],
                    concept_ids=sorted({item.concept_id for item in items}),
                    evidence_count=len(items),
                    high_confidence_count=high_confidence,
                    average_confidence=(
                        sum(item.confidence for item in items) / len(items)
                    ),
                    strength=strength,
                    question_ids=sorted(item.question_id for item in items),
                    corrections=sorted({item.correction for item in items}),
                )
            )

        priority = {
            "strong": 0,
            "moderate": 1,
            "limited": 2,
        }

        findings.sort(
            key=lambda item: (
                priority[item.strength],
                -item.evidence_count,
                item.code,
            )
        )

        scores = {item.concept_id: item.score for item in result.concepts}

        insights = []

        for concept in result.concepts:
            relevant = [
                item for item in evidence if item.concept_id == concept.concept_id
            ]

            weak_prerequisites = [
                prerequisite
                for prerequisite in self.knowledge.prerequisites(concept.concept_id)
                if scores[prerequisite] < 0.5
            ]

            insights.append(
                ConceptInsight(
                    concept_id=concept.concept_id,
                    answered=concept.answered,
                    correct=concept.correct,
                    score=concept.score,
                    knowledge_gaps=sum(
                        item.classification == "knowledge_gap" for item in relevant
                    ),
                    suspected_misconceptions=sum(
                        item.classification == "suspected_misconception"
                        for item in relevant
                    ),
                    fragile_understanding=sum(
                        item.classification == "fragile_understanding"
                        for item in relevant
                    ),
                    weak_prerequisites=weak_prerequisites,
                )
            )

        return MisconceptionReport(
            session_id=session_id,
            topic_id=self.topic_id,
            total_answers=len(evidence),
            findings=findings,
            concepts=insights,
            evidence=evidence,
        )
