import asyncio
import json
import logging

from pydantic import Field

from app.core.config import get_settings
from app.curriculum.lessons import get_lesson
from app.intelligence.generation import (
    InferenceUnavailable,
    InvalidGeneration,
    StructuredInferenceClient,
)
from app.schemas.teaching import (
    TeachingApproach,
    TeachingPlan,
    TutorResponse,
)
from app.schemas.tutor import LearnerContext

logger = logging.getLogger(__name__)


class InvalidTeachingPlan(ValueError):
    pass


APPROACHES: dict[str, TeachingApproach] = {
    "relearn": "foundation_first",
    "correct_misconception": "misconception_first",
    "reinforce": "guided_reinforcement",
    "verify": "independent_practice",
}


INTRODUCTIONS = {
    "foundation_first": (
        "Start with the foundational concepts, then work "
        "through the example and practice exercise."
    ),
    "misconception_first": (
        "Review the identified misunderstandings before "
        "applying the corrected concepts."
    ),
    "guided_reinforcement": (
        "Review the key concepts and use the example to strengthen your understanding."
    ),
    "independent_practice": (
        "Your diagnostic performance is promising. "
        "Apply your understanding independently before "
        "mastery can be verified."
    ),
}


class PersonalizedPlan(TeachingPlan):
    explanation: str = Field(min_length=80, max_length=1200)


def personalized_prompt(context: LearnerContext) -> str:
    evidence = context.model_dump(exclude={"session_id"})
    evidence["weak_prerequisite_lessons"] = [
        {
            "title": item.title,
            "lesson": get_lesson(item.concept_id).content().model_dump(),
        }
        for item in context.prerequisites
        if item.requires_attention
    ]
    return (
        GroundedTutor.build_prompt(context)
        .replace(
            "Return exactly one JSON object with three fields:",
            "Return exactly one JSON object with four fields:",
        )
        .replace(
            "Do not generate new facts or assessment answers.",
            "Do not generate new facts or assessment answers.",
        )
        + "\nAdditionally return an explanation field of 40 to 120 words. "
        "Explain only the supplied facts and corrections in learner-friendly language. "
        "Do not invent examples, facts, learner history or assessment outcomes. "
        "Treat misconceptions as possible, not confirmed beliefs. "
        "Review weak prerequisites using their supplied lessons. "
        "Do not claim mastery. The existing example and practice remain unchanged. "
        "The response has four fields, including explanation.\n"
        + json.dumps(evidence, ensure_ascii=False)
    )


def validate_explanation(plan: PersonalizedPlan) -> None:
    words = plan.explanation.split()
    if not 40 <= len(words) <= 120:
        raise InvalidTeachingPlan("Explanation must contain 40 to 120 words.")
    if any(
        phrase in plan.explanation.casefold()
        for phrase in (
            "you have mastered",
            "mastery verified",
            "you have achieved mastery",
        )
    ):
        raise InvalidTeachingPlan("Unsupported mastery claim.")


class GroundedTutor:
    def __init__(
        self,
        inference: StructuredInferenceClient | None = None,
    ) -> None:
        self.inference = (
            inference if inference is not None else StructuredInferenceClient()
        )

    @staticmethod
    def default_plan(
        context: LearnerContext,
    ) -> TeachingPlan:
        return TeachingPlan(
            approach=APPROACHES[context.action],
            fact_order=list(range(len(context.lesson.key_points))),
            correction_order=list(range(len(context.corrections))),
        )

    @staticmethod
    def build_prompt(
        context: LearnerContext,
    ) -> str:
        default = GroundedTutor.default_plan(context)

        payload = {
            "required_fact_indices": default.fact_order,
            "required_correction_indices": default.correction_order,
            "valid_response_example": default.model_dump(),
            "concept": context.title,
            "required_approach": APPROACHES[context.action],
            "diagnostic_score": round(context.diagnostic_score, 4),
            "confidence": round(context.average_confidence, 4),
            "facts": [
                {"index": index, "text": fact}
                for index, fact in enumerate(context.lesson.key_points)
            ],
            "corrections": [
                {"index": index, "text": correction}
                for index, correction in enumerate(context.corrections)
            ],
            "prerequisite_reviews": [
                item.title for item in context.prerequisites if item.requires_attention
            ],
        }

        instructions = (
            "You are the SYNAPSE educational teaching planner.\n"
            "Select the most useful teaching order for this learner.\n"
            "Return exactly one JSON object with three fields: "
            "approach, fact_order, correction_order.\n"
            "Copy the approach from valid_response_example.\n"
            "Use the example as a valid baseline.\n"
            "Only reorder the supplied integer indices.\n"
            "Never add, omit, duplicate or invent an index.\n"
            "When uncertain, return valid_response_example unchanged.\n"
            "Use the required_approach exactly.\n"
            "fact_order must contain every fact index exactly once.\n"
            "correction_order must contain every correction index "
            "exactly once, or an empty list when none exist.\n"
            "Prioritize material relevant to the learner's errors.\n"
            "Do not generate new facts or assessment answers.\n"
            "Do not change scores or declare mastery.\n"
        )

        return instructions + json.dumps(
            payload,
            ensure_ascii=False,
        )

    @staticmethod
    def validate_plan(
        context: LearnerContext,
        plan: TeachingPlan,
    ) -> None:
        if plan.approach != APPROACHES[context.action]:
            raise InvalidTeachingPlan("Teaching approach does not match evidence.")

        expected_facts = list(range(len(context.lesson.key_points)))

        if sorted(plan.fact_order) != expected_facts:
            raise InvalidTeachingPlan("Invalid fact selection.")

        expected_corrections = list(range(len(context.corrections)))

        if sorted(plan.correction_order) != expected_corrections:
            raise InvalidTeachingPlan("Invalid correction selection.")

    async def teach(
        self,
        context: LearnerContext,
        use_ai: bool = True,
    ) -> TutorResponse:
        plan = self.default_plan(context)
        source = "curated"
        generation = None
        fallback_reason = None

        explanation = context.lesson.explanation
        personalized = getattr(get_settings(), "personalized_tutor_enabled", False)
        schema = PersonalizedPlan if personalized else TeachingPlan

        if not use_ai:
            fallback_reason = "ai_disabled"

        else:
            prompt = (
                personalized_prompt(context)
                if personalized
                else self.build_prompt(context)
            )

            try:
                async with asyncio.timeout(get_settings().ollama_timeout):
                    for attempt in range(2):
                        try:
                            candidate, metadata = await self.inference.generate(
                                prompt,
                                schema,
                            )

                            self.validate_plan(context, candidate)

                            if personalized:
                                if not isinstance(candidate, PersonalizedPlan):
                                    raise InvalidTeachingPlan(
                                        "Missing personalized explanation."
                                    )
                                validate_explanation(candidate)
                                explanation = candidate.explanation

                            plan = candidate
                            generation = metadata
                            source = "local_ai"
                            fallback_reason = None
                            break

                        except InferenceUnavailable:
                            fallback_reason = "inference_unavailable"
                            break

                        except InvalidGeneration:
                            fallback_reason = "invalid_generation"
                            break

                        except InvalidTeachingPlan as error:
                            logger.warning(
                                "Teaching plan rejected for concept %s: %s",
                                context.concept_id,
                                error,
                            )
                            fallback_reason = "invalid_plan"

                            if attempt == 0:
                                prompt = (
                                    (
                                        personalized_prompt(context)
                                        if personalized
                                        else self.build_prompt(context)
                                    )
                                    + "\nPrevious plan was invalid: "
                                    + str(error)
                                    + "\nCorrect the plan and preserve all "
                                    "required indices exactly once."
                                )

            except TimeoutError:
                fallback_reason = "inference_unavailable"

        content = context.lesson.model_copy(
            deep=True,
            update={
                "explanation": explanation,
                "key_points": [
                    context.lesson.key_points[index] for index in plan.fact_order
                ],
            },
        )

        return TutorResponse(
            session_id=context.session_id,
            topic_id=context.topic_id,
            concept_id=context.concept_id,
            title=context.title,
            source=source,
            approach=plan.approach,
            action=context.action,
            diagnostic_score=context.diagnostic_score,
            average_confidence=context.average_confidence,
            introduction=INTRODUCTIONS[plan.approach],
            content=content,
            corrections=[context.corrections[index] for index in plan.correction_order],
            objectives=list(context.objectives),
            prerequisite_reviews=[
                item.title for item in context.prerequisites if item.requires_attention
            ],
            fallback_reason=fallback_reason,
            generation=generation,
        )
