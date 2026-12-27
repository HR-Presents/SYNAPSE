from fastapi import APIRouter, HTTPException

from app.curriculum.catalog import get_topic
from app.curriculum.lessons import get_lesson
from app.engines.knowledge.graph import KnowledgeEngine
from app.schemas.curriculum import CurriculumLesson, CurriculumLessons

router = APIRouter(tags=["Curriculum"])


def require_curriculum(topic_id: str) -> KnowledgeEngine:
    if get_topic(topic_id) is None:
        raise HTTPException(
            status_code=404,
            detail="Learning topic not found.",
        )

    return KnowledgeEngine.for_topic(topic_id)


def serialize_lesson(
    topic_id: str,
    concept_id: str,
    engine: KnowledgeEngine,
) -> CurriculumLesson:
    if concept_id not in engine.concepts:
        raise HTTPException(
            status_code=404,
            detail="Concept not found in this curriculum.",
        )

    concept = engine.concepts[concept_id]
    lesson = get_lesson(concept_id)

    return CurriculumLesson(
        topic_id=topic_id,
        concept_id=concept_id,
        title=concept.label,
        description=concept.description,
        prerequisites=list(concept.prerequisites),
        content=lesson.content(),
    )


@router.get(
    "/topics/{topic_id}/lessons",
    response_model=CurriculumLessons,
)
async def list_curriculum_lessons(
    topic_id: str,
) -> CurriculumLessons:
    engine = require_curriculum(topic_id)
    topic = get_topic(topic_id)

    assert topic is not None

    lessons = [
        serialize_lesson(topic_id, concept_id, engine)
        for concept_id in engine.learning_order()
    ]

    return CurriculumLessons(
        topic_id=topic_id,
        title=topic.title,
        total_lessons=len(lessons),
        lessons=lessons,
    )


@router.get(
    "/topics/{topic_id}/lessons/{concept_id}",
    response_model=CurriculumLesson,
)
async def read_curriculum_lesson(
    topic_id: str,
    concept_id: str,
) -> CurriculumLesson:
    engine = require_curriculum(topic_id)

    return serialize_lesson(
        topic_id,
        concept_id,
        engine,
    )
