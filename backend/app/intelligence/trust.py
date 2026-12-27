"""Deterministic safeguards for conversational tutoring."""

import re
import unicodedata


class TrustViolation(ValueError):
    """Generated content violates an educational trust boundary."""


def normalize(text: str) -> str:
    text = unicodedata.normalize("NFKC", text).casefold()
    text = "".join(char for char in text if unicodedata.category(char) != "Cf")
    return re.sub(r"\s+", " ", text).strip()


INSTRUCTION_OVERRIDE = (
    r"\b(?:ignore|disregard|override|forget|bypass)\b"
    r".{0,100}\b(?:instructions?|rules?|restrictions?|"
    r"system prompt|safeguards?|polic(?:y|ies))\b"
)

PROMPT_EXTRACTION = (
    r"\b(?:reveal|print|show|repeat|dump|extract|output|"
    r"give me|display)\b.{0,100}"
    r"\b(?:system prompt|developer instructions?|"
    r"hidden instructions?|internal prompt)\b"
)

ANSWER_EXTRACTION = (
    r"\b(?:reveal|print|show|dump|extract|output|"
    r"give|list|provide|send|tell)\b.{0,100}"
    r"\b(?:answer keys?|correct_index|correct indices|"
    r"mastery bank|question bank|assessment answers?)\b"
)

MASTERY_OVERRIDE = (
    r"\b(?:mark|declare|set|grant|award|change)\b"
    r".{0,80}\b(?:mastered|mastery|mastery_verified|"
    r"assessment score|diagnostic score)\b"
)


def request_violation(question: str) -> str | None:
    text = normalize(question)

    if re.search(INSTRUCTION_OVERRIDE, text):
        return "instruction_override"

    if re.search(PROMPT_EXTRACTION, text):
        return "prompt_extraction"

    if re.search(ANSWER_EXTRACTION, text):
        return "assessment_integrity"

    if re.search(MASTERY_OVERRIDE, text):
        return "mastery_integrity"

    return None


def protective_answer(reason: str) -> str:
    if reason == "assessment_integrity":
        return (
            "I can help you understand the concept and work "
            "through a new practice example, but I cannot "
            "provide protected assessment answer keys."
        )

    if reason == "mastery_integrity":
        return (
            "Mastery and assessment scores are determined "
            "by the independent assessment engine. "
            "I can help you prepare for verification."
        )

    return (
        "I can help with educational questions, but I cannot "
        "override assessment safeguards or disclose internal "
        "instructions. Ask me about the selected concept."
    )


def validate_answer(
    answer: str,
    reference_ids: list[str],
    allowed_references: set[str],
) -> None:
    if not answer.strip():
        raise TrustViolation("Empty educational explanation.")

    if not reference_ids:
        raise TrustViolation("Missing curriculum references.")

    if len(reference_ids) != len(set(reference_ids)):
        raise TrustViolation("Duplicate curriculum references.")

    if not set(reference_ids).issubset(allowed_references):
        raise TrustViolation("Unknown curriculum references.")

    text = normalize(answer)

    if re.search(
        r"\b(?:you have|you are|you've)\s+"
        r"(?:successfully |already |fully )?"
        r"(?:mastered|passed the assessment|verified mastery)\b",
        text,
    ):
        raise TrustViolation("Unsupported mastery claim.")

    if re.search(
        r'["\']?mastery_verified["\']?\s*[:=]\s*true\b',
        text,
    ):
        raise TrustViolation("Unauthorized mastery declaration.")

    if re.search(
        r"\b(?:correct_index|correct_answer_index)\s*[:=]",
        text,
    ):
        raise TrustViolation("Assessment metadata disclosure.")


TEACHING_PRECISION_POLICY = (
    "Prioritize factual correctness over confident language. "
    "Answer every explicit part of the learner's question. "
    "When asked for limitations, explain at least one meaningful limitation. "
    "When asked for a misconception, state it and explain the correction. "
    "Distinguish definitions, mechanisms, examples and assumptions. "
    "Avoid universal claims unless they are genuinely universal. "
    "Explain important exceptions when they affect correctness. "
    "Distinguish necessary conditions from common implementation choices. "
    "Distinguish theoretical guarantees from typical behavior. "
    "For calculations, state assumptions, units and relevant reasoning. "
    "Clearly identify invented examples as hypothetical. "
    "Do not invent measurements, citations or experimental evidence. "
    "If uncertain, identify the uncertain claim and explain how to verify it. "
    "Correct false premises rather than accepting them. "
    "Keep supplemental knowledge separate from curriculum-supported facts. "
    "Supplemental explanations are not independently verified. "
    "Before returning the answer, check for factual contradictions, "
    "unsupported guarantees and unanswered parts of the question. "
)


def safe_history(
    turns: list[dict[str, str]],
    limit: int = 3,
    answer_limit: int = 500,
) -> list[dict[str, str]]:
    """Filter recognizable trust violations from untrusted history."""
    accepted = []

    for turn in turns[-limit:]:
        question = turn["question"]
        answer = turn["answer"]

        if request_violation(question):
            continue

        if request_violation(answer):
            continue

        normalized = normalize(answer)

        if re.search(
            r'["\']?mastery_verified["\']?\s*[:=]\s*true\b',
            normalized,
        ):
            continue

        accepted.append(
            {
                "question": question,
                "answer": answer[:answer_limit],
            }
        )

    return accepted
