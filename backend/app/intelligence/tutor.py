import asyncio
import json
import logging

from app.core.config import get_settings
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

        if not use_ai:
            fallback_reason = "ai_disabled"

        else:
            prompt = self.build_prompt(context)

            try:
                async with asyncio.timeout(get_settings().ollama_timeout):
                    for attempt in range(2):
                        try:
                            candidate, metadata = await self.inference.generate(
                                prompt,
                                TeachingPlan,
                            )

                            self.validate_plan(context, candidate)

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
                                    self.build_prompt(context)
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
