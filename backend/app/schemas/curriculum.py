from app.schemas.intelligence import TutorContent
from app.schemas.learning import APIModel


class CurriculumLesson(APIModel):
    topic_id: str
    concept_id: str
    title: str
    description: str
    prerequisites: list[str]
    content: TutorContent


class CurriculumLessons(APIModel):
    topic_id: str
    title: str
    total_lessons: int
    lessons: list[CurriculumLesson]
