from app.schemas.learning import Topic

TOPICS = (
    Topic(
        id="linux-fundamentals",
        title="Linux Fundamentals",
        description=(
            "Understand Linux commands, filesystems, "
            "permissions, processes and system administration."
        ),
    ),
    Topic(
        id="networking-fundamentals",
        title="Networking Fundamentals",
        description=(
            "Understand IP addressing, DNS, protocols, "
            "ports and network troubleshooting."
        ),
    ),
)


TOPICS += (
    Topic(
        id="programming",
        title="Programming",
        description="Learn foundational programming with Python.",
    ),
)


TOPICS += (
    Topic(
        id="data-structures",
        title="Data Structures",
        description="Beginner foundations of Data Structures",
    ),
)


TOPICS += (
    Topic(
        id="algorithms",
        title="Algorithms",
        description="Beginner foundations of Algorithms",
    ),
)


TOPICS += (
    Topic(id="algebra", title="Algebra", description="Beginner foundations of Algebra"),
)


TOPICS += (
    Topic(
        id="geometry", title="Geometry", description="Beginner foundations of Geometry"
    ),
)


TOPICS += (
    Topic(
        id="statistics",
        title="Statistics",
        description="Beginner foundations of Statistics",
    ),
)


def list_topics() -> list[Topic]:
    return list(TOPICS)


def get_topic(topic_id: str) -> Topic | None:
    return next(
        (topic for topic in TOPICS if topic.id == topic_id),
        None,
    )
