"""Conservative numerical grounding for educational explanations."""

import re
import unicodedata
from decimal import Decimal

from app.schemas.tutor import LearnerContext

NUMBER_PATTERN = re.compile(r"(?<![\w.])\d+(?:\.\d+)?(?!\w|\.\d)")


class GroundingViolation(ValueError):
    pass


def numerical_literals(text: str) -> set[Decimal]:
    normalized = unicodedata.normalize("NFKC", text)
    return {Decimal(match.group()) for match in NUMBER_PATTERN.finditer(normalized)}


def reference_material(context: LearnerContext) -> str:
    return "\n".join(
        [
            context.title,
            context.lesson.explanation,
            *context.lesson.key_points,
            *context.corrections,
        ]
    )


def validate_grounding(
    context: LearnerContext,
    explanation: str,
) -> None:
    supported = numerical_literals(reference_material(context))
    generated = numerical_literals(explanation)

    if generated - supported:
        raise GroundingViolation(
            "Explanation introduces unsupported numerical literals."
        )
