from app.curriculum.questions import get_questions
from app.schemas.diagnostics import (
    ConceptAssessment,
    DiagnosticAnswer,
    DiagnosticAssessment,
    DiagnosticResult,
)


class DiagnosticEngine:
    def __init__(self, topic_id: str) -> None:
        self.questions = {question.id: question for question in get_questions(topic_id)}

        if not self.questions:
            raise ValueError("Question bank is empty.")

    def start(self, session_id: str) -> DiagnosticAssessment:
        return DiagnosticAssessment(
            session_id=session_id,
            questions=[question.public() for question in self.questions.values()],
            total_questions=len(self.questions),
        )

    def evaluate(self, answer: DiagnosticAnswer) -> bool:
        question = self.questions.get(answer.question_id)

        if question is None:
            raise ValueError("Unknown diagnostic question.")

        return answer.selected_index == question.correct_index

    def results(
        self,
        session_id: str,
        answers: list[DiagnosticAnswer],
    ) -> DiagnosticResult:
        submitted = {}

        for answer in answers:
            if answer.session_id != session_id:
                raise ValueError("Session mismatch.")

            if answer.question_id in submitted:
                raise ValueError("Duplicate answer.")

            self.evaluate(answer)
            submitted[answer.question_id] = answer

        concept_ids = sorted(
            {question.concept_id for question in self.questions.values()}
        )

        assessments = []
        total_correct = 0

        for concept_id in concept_ids:
            questions = [
                question
                for question in self.questions.values()
                if question.concept_id == concept_id
            ]

            relevant = [
                submitted[question.id]
                for question in questions
                if question.id in submitted
            ]

            correct = sum(self.evaluate(answer) for answer in relevant)

            answered = len(relevant)

            confidence = (
                sum(answer.confidence for answer in relevant) / answered
                if answered
                else 0.0
            )

            total_correct += correct

            assessments.append(
                ConceptAssessment(
                    concept_id=concept_id,
                    answered=answered,
                    correct=correct,
                    total=len(questions),
                    score=correct / answered if answered else 0.0,
                    average_confidence=confidence,
                )
            )

        answered = len(submitted)

        return DiagnosticResult(
            session_id=session_id,
            answered=answered,
            correct=total_correct,
            total_questions=len(self.questions),
            completed=answered == len(self.questions),
            score=total_correct / answered if answered else 0.0,
            concepts=assessments,
        )
