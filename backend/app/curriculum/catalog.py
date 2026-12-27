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


TOPICS += (
    Topic(id="physics", title="Physics", description="Beginner foundations of Physics"),
)


TOPICS += (
    Topic(
        id="chemistry",
        title="Chemistry",
        description="Beginner foundations of Chemistry",
    ),
)


TOPICS += (
    Topic(id="biology", title="Biology", description="Beginner foundations of Biology"),
)


TOPICS += (
    Topic(
        id="ai-fundamentals",
        title="AI Fundamentals",
        description="Beginner foundations of AI Fundamentals",
    ),
)


TOPICS += (
    Topic(
        id="machine-learning",
        title="Machine Learning",
        description="Beginner foundations of Machine Learning",
    ),
)


TOPICS += (
    Topic(
        id="security-fundamentals",
        title="Security Fundamentals",
        description="Beginner foundations of Security Fundamentals",
    ),
)


TOPICS += (
    Topic(
        id="network-security",
        title="Network Security",
        description="Beginner foundations of Network Security",
    ),
)


TOPICS += (
    Topic(
        id="cloud-computing",
        title="Cloud Computing",
        description="Beginner foundations of Cloud Computing",
    ),
)


TOPICS += (
    Topic(id="docker", title="Docker", description="Beginner foundations of Docker"),
)


TOPICS += (
    Topic(id="ci-cd", title="CI/CD", description="Beginner foundations of CI/CD"),
)


TOPICS += (
    Topic(
        id="economics",
        title="Economics",
        description="Beginner foundations of Economics",
    ),
)


TOPICS += (
    Topic(
        id="business-fundamentals",
        title="Business Fundamentals",
        description="Beginner foundations of Business Fundamentals",
    ),
)


def list_topics() -> list[Topic]:
    return list(TOPICS)


def get_topic(topic_id: str) -> Topic | None:
    return next(
        (topic for topic in TOPICS if topic.id == topic_id),
        None,
    )
