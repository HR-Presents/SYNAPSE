import asyncio
import json
import logging
import re
import unicodedata

from pydantic import Field

from app.core.config import get_settings
from app.intelligence.generation import (
    InferenceUnavailable,
    InvalidGeneration,
    StructuredInferenceClient,
)
from app.intelligence.grounding import (
    GroundingViolation,
    validate_grounding,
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
    default = GroundedTutor.default_plan(context)
    evidence = {
        "concept": context.title,
        "reference_explanation": context.lesson.explanation,
        "facts": context.lesson.key_points,
        "corrections": context.corrections,
        "required_plan": default.model_dump(),
    }
    guidance = {
        "relearn": "Explain the basic definition and how it works simply.",
        "correct_misconception": "Explain the correct idea and contrast the error.",
        "reinforce": "Connect the definition to its practical meaning.",
        "verify": "Explain the concept and prepare the student to apply it.",
    }
    return (
        "You are a teacher speaking directly to a student.\n"
        "Write an actual mini-lesson, not a report about teaching.\n"
        "Return exactly four JSON fields: approach, fact_order, "
        "correction_order, explanation. Copy required_plan exactly for "
        "the first three fields.\n"
        "Start explanation with the concept itself. Use 55 to 85 words. "
        "Explain how or why the supplied facts work. "
        "Use only the reference explanation, facts and corrections. "
        "Focus exclusively on the current concept. "
        "Prerequisite reviews are presented separately. "
        "Address relevant corrections without asserting that the student "
        "holds a particular belief. "
        "Do not mention mastery, scores, confidence, learner profiles, "
        "teaching plans, fact ordering, JSON or assessment outcomes. "
        "Do not refer to the student in the third person. "
        "Do not invent facts, examples or answers.\n"
        "Preserve the exact meaning and scope of every reference fact. "
        "Do not turn conditional statements into universal rules. "
        "Do not confuse related entities or technical definitions. "
        "Distinguish prerequisites from the current concept. "
        "Only connect them when the supplied evidence supports that connection. "
        "Do not infer unsupported causal relationships. "
        "Preserve numerical values, units and formulas exactly. "
        "Never introduce an unsupported calculation or equation. "
        "Do not contradict the supplied definitions or corrections. "
        "Do not invent worked examples or modify reference examples. "
        "Preserve distinctions between necessary and sufficient conditions. "
        "When evidence is limited, explain only what is supported. "
        "Distinguish training from prediction, artifacts from running processes, "
        "and definitions from implementation details where relevant. "
        "If a relationship is uncertain, omit it rather than invent it. "
        "Keep every factual statement traceable to the supplied material.\n"
        + guidance[context.action]
        + "\nReference material:\n"
        + json.dumps(evidence, ensure_ascii=False)
    )


def validate_explanation(plan: PersonalizedPlan) -> None:
    if not 40 <= len(plan.explanation.split()) <= 120:
        raise InvalidTeachingPlan("Explanation must contain 40 to 120 words.")
    normalized = unicodedata.normalize("NFKC", plan.explanation).casefold()
    normalized = re.sub(r"[^\w]+", " ", normalized)
    if re.search(r"\bmaster(?:y|ed|ing)\b", normalized):
        raise InvalidTeachingPlan("Avoid mastery language in lesson prose.")
    if re.search(
        r"\b(?:the|this) (?:learner|student)\b|"
        r"\b(?:teaching|learning) (?:plan|order|strategy)\b|"
        r"\b(?:fact|correction) (?:order|indices|list)\b|"
        r"\b(?:diagnostic|perfect|assessment) (?:score|performance)\b|"
        r"\b(?:supplied facts|required plan|json|learner profile)\b",
        normalized,
    ):
        raise InvalidTeachingPlan("Teach the concept directly, not the plan.")
    if re.search(
        r"\byou (?:have |already )?(?:fully |perfectly )?"
        r"(?:understand|understood|passed|completed|know everything)\b|"
        r"\b(?:no|without) (?:further |additional )?"
        r"(?:prerequisite review|verification|assessment)\b",
        normalized,
    ):
        raise InvalidTeachingPlan("Avoid unsupported learning outcome claims.")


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
                                try:
                                    validate_grounding(
                                        context, candidate.explanation
                                    )
                                except GroundingViolation as error:
                                    raise InvalidTeachingPlan(
                                        str(error)
                                    ) from error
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
