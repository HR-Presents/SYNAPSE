from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class APIModel(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        from_attributes=True,
    )


class Topic(APIModel):
    id: str
    title: str
    description: str


class SessionCreate(APIModel):
    topic_id: str = Field(min_length=1, max_length=100)


class Session(APIModel):
    id: str
    topic_id: str
    status: Literal[
        "created",
        "diagnosing",
        "learning",
        "completed",
    ]
    created_at: datetime


class Question(APIModel):
    id: str
    concept_id: str
    prompt: str
    options: list[str] = Field(min_length=2)


class KnowledgeNode(APIModel):
    id: str
    label: str
    mastery: float = Field(ge=0.0, le=1.0)
    status: Literal[
        "unknown",
        "gap",
        "learning",
        "mastered",
    ]


class KnowledgeEdge(APIModel):
    source: str
    target: str
    relation: Literal["prerequisite"] = "prerequisite"


class KnowledgeGraph(APIModel):
    nodes: list[KnowledgeNode]
    edges: list[KnowledgeEdge]
