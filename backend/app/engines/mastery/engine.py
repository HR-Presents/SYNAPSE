from collections.abc import Mapping
from dataclasses import dataclass
from secrets import SystemRandom
from uuid import uuid4

from app.curriculum.mastery import (
    MASTERY_BANK_VERSION,
    QUESTIONS_PER_CONCEPT,
    MasteryQuestion,
    get_mastery_questions,
)
from app.engines.knowledge.graph import KnowledgeEngine
from app.schemas.learning import Question
from app.schemas.mastery import (
    MasteryAssessment,
    MasteryFeedback,
    MasteryResult,
    MasterySubmit,
)

PASSING_SCORE = 0.8


class MasteryError(ValueError):
    pass


@dataclass(frozen=True, slots=True)
class PreparedQuestion:
    question: MasteryQuestion
    option_order: tuple[int, ...]

    def public(self) -> Question:
        return Question(
            id=self.question.id,
            concept_id=self.question.concept_id,
            prompt=self.question.prompt,
            options=[self.question.options[index] for index in self.option_order],
        )


@dataclass(frozen=True, slots=True)
class PreparedAttempt:
    attempt_id: str
    session_id: str
    concept_id: str
    bank_version: str
    questions: tuple[PreparedQuestion, ...]

    def public(self) -> MasteryAssessment:
        return MasteryAssessment(
            attempt_id=self.attempt_id,
            session_id=self.session_id,
            concept_id=self.concept_id,
            bank_version=self.bank_version,
            questions=[question.public() for question in self.questions],
            total_questions=len(self.questions),
            passing_score=PASSING_SCORE,
        )

    def option_orders(self) -> dict[str, list[int]]:
        return {item.question.id: list(item.option_order) for item in self.questions}


class MasteryEngine:
    def __init__(self, topic_id: str) -> None:
        self.topic_id = topic_id
        self.knowledge = KnowledgeEngine.for_topic(topic_id)

    def missing_prerequisites(
        self,
        concept_id: str,
        mastered: set[str],
    ) -> list[str]:
        if concept_id not in self.knowledge.concepts:
            raise MasteryError("Unknown curriculum concept.")

        if not mastered.issubset(self.knowledge.concepts):
            raise MasteryError("Unknown mastered concept.")

        return [
            prerequisite
            for prerequisite in self.knowledge.prerequisites(concept_id)
            if prerequisite not in mastered
        ]

    def require_eligible(
        self,
        concept_id: str,
        mastered: set[str],
    ) -> None:
        missing = self.missing_prerequisites(
            concept_id,
            mastered,
        )

        if concept_id in mastered:
            raise MasteryError("Concept is already mastered.")

        if missing:
            raise MasteryError("Unverified prerequisites: " + ", ".join(missing))

    def require_retention_eligible(
        self,
        concept_id: str,
        mastered: set[str],
    ) -> None:
        missing = self.missing_prerequisites(
            concept_id,
            mastered,
        )

        if concept_id not in mastered:
            raise MasteryError("Retention requires previously verified mastery.")

        if missing:
            raise MasteryError("Unverified prerequisites: " + ", ".join(missing))

    def prepare(
        self,
        session_id: str,
        concept_id: str,
        mastered: set[str],
        seen_questions: set[str] | None = None,
        *,
        retention: bool = False,
    ) -> PreparedAttempt:
        if retention:
            self.require_retention_eligible(concept_id, mastered)
        else:
            self.require_eligible(concept_id, mastered)

        random = SystemRandom()
        questions = get_mastery_questions(
            self.topic_id,
            concept_id,
        )

        seen = seen_questions or set()

        unseen = [question for question in questions if question.id not in seen]
        previously_seen = [question for question in questions if question.id in seen]

        random.shuffle(unseen)
        random.shuffle(previously_seen)

        selected = (unseen + previously_seen)[:QUESTIONS_PER_CONCEPT]

        orders = {question.id: random.sample(range(4), 4) for question in selected}

        return self.restore(
            attempt_id=str(uuid4()),
            session_id=session_id,
            concept_id=concept_id,
            bank_version=MASTERY_BANK_VERSION,
            option_orders=orders,
        )

    def restore(
        self,
        attempt_id: str,
        session_id: str,
        concept_id: str,
        bank_version: str,
        option_orders: Mapping[str, list[int]],
    ) -> PreparedAttempt:
        if bank_version != MASTERY_BANK_VERSION:
            raise MasteryError("Unsupported assessment bank version.")

        if concept_id not in self.knowledge.concepts:
            raise MasteryError("Unknown curriculum concept.")

        questions = get_mastery_questions(
            self.topic_id,
            concept_id,
        )

        expected = {question.id for question in questions}

        if len(option_orders) != QUESTIONS_PER_CONCEPT or not set(
            option_orders
        ).issubset(expected):
            raise MasteryError("Invalid assessment question set.")

        prepared = []

        for question in questions:
            if question.id not in option_orders:
                continue

            order = option_orders[question.id]

            if any(type(index) is not int for index in order) or sorted(order) != [
                0,
                1,
                2,
                3,
            ]:
                raise MasteryError("Invalid option permutation.")

            prepared.append(
                PreparedQuestion(
                    question=question,
                    option_order=tuple(order),
                )
            )

        return PreparedAttempt(
            attempt_id=attempt_id,
            session_id=session_id,
            concept_id=concept_id,
            bank_version=bank_version,
            questions=tuple(prepared),
        )

    def evaluate(
        self,
        attempt: PreparedAttempt,
        submission: MasterySubmit,
        mastered: set[str],
        *,
        retention: bool = False,
    ) -> MasteryResult:
        if submission.session_id != attempt.session_id:
            raise MasteryError("Session mismatch.")

        if submission.attempt_id != attempt.attempt_id:
            raise MasteryError("Attempt mismatch.")

        if retention:
            self.require_retention_eligible(
                attempt.concept_id,
                mastered,
            )
        else:
            self.require_eligible(
                attempt.concept_id,
                mastered,
            )

        attempt = self.restore(
            attempt_id=attempt.attempt_id,
            session_id=attempt.session_id,
            concept_id=attempt.concept_id,
            bank_version=attempt.bank_version,
            option_orders=attempt.option_orders(),
        )

        answers = {
            answer.question_id: answer.selected_index for answer in submission.answers
        }

        if len(answers) != len(submission.answers):
            raise MasteryError("Duplicate mastery answer.")

        expected = {item.question.id for item in attempt.questions}

        if set(answers) != expected:
            raise MasteryError("Incomplete or invalid answer set.")

        feedback = []

        for item in attempt.questions:
            question = item.question
            selected = answers[question.id]

            if not 0 <= selected <= 3:
                raise MasteryError("Invalid selected option.")

            original_index = item.option_order[selected]

            feedback.append(
                MasteryFeedback(
                    question_id=question.id,
                    correct=original_index == question.correct_index,
                    selected_answer=question.options[original_index],
                    correct_answer=question.options[question.correct_index],
                    explanation=question.explanation,
                )
            )

        correct = sum(item.correct for item in feedback)
        total = len(feedback)
        score = correct / total
        passed = score >= PASSING_SCORE

        return MasteryResult(
            attempt_id=attempt.attempt_id,
            session_id=attempt.session_id,
            concept_id=attempt.concept_id,
            bank_version=attempt.bank_version,
            correct=correct,
            total_questions=total,
            score=score,
            passing_score=PASSING_SCORE,
            passed=passed,
            mastery_verified=passed,
            status="mastered" if passed else "review_required",
            feedback=feedback,
        )
