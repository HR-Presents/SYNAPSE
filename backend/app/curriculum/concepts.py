from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class Concept:
    id: str
    label: str
    description: str
    prerequisites: tuple[str, ...] = ()


LINUX_CONCEPTS = (
    Concept(
        "linux.os",
        "Operating System Basics",
        "Understand the role of an operating system.",
    ),
    Concept(
        "linux.shell",
        "Shell Basics",
        "Understand command-line interaction.",
        ("linux.os",),
    ),
    Concept(
        "linux.filesystem",
        "Filesystem",
        "Understand directories, paths and files.",
        ("linux.os",),
    ),
    Concept(
        "linux.commands",
        "Core Commands",
        "Use pwd, ls, cd, mkdir and related commands.",
        ("linux.shell", "linux.filesystem"),
    ),
    Concept(
        "linux.users",
        "Users and Groups",
        "Understand user identities and group membership.",
        ("linux.os",),
    ),
    Concept(
        "linux.permissions",
        "File Permissions",
        "Understand ownership and read, write and execute bits.",
        ("linux.filesystem", "linux.users"),
    ),
    Concept(
        "linux.processes",
        "Process Management",
        "Inspect and manage running processes.",
        ("linux.commands",),
    ),
    Concept(
        "linux.administration",
        "System Administration",
        "Apply foundational Linux administration skills.",
        ("linux.permissions", "linux.processes"),
    ),
)


NETWORKING_CONCEPTS = (
    Concept(
        "net.basics",
        "Network Fundamentals",
        "Understand communication between connected devices.",
    ),
    Concept(
        "net.ip",
        "IP Addressing",
        "Understand logical network addresses.",
        ("net.basics",),
    ),
    Concept(
        "net.subnet",
        "Subnetting",
        "Understand network prefixes and address ranges.",
        ("net.ip",),
    ),
    Concept(
        "net.transport",
        "TCP and UDP",
        "Understand transport-layer communication.",
        ("net.ip",),
    ),
    Concept(
        "net.ports",
        "Network Ports",
        "Understand transport-layer service identifiers.",
        ("net.transport",),
    ),
    Concept(
        "net.dns",
        "DNS",
        "Understand domain name resolution.",
        ("net.ip", "net.transport", "net.ports"),
    ),
    Concept(
        "net.routing",
        "Routing",
        "Understand forwarding between networks.",
        ("net.subnet",),
    ),
    Concept(
        "net.troubleshooting",
        "Network Troubleshooting",
        "Diagnose foundational connectivity problems.",
        ("net.dns", "net.routing", "net.ports"),
    ),
)


CURRICULA = {
    "linux-fundamentals": LINUX_CONCEPTS,
    "networking-fundamentals": NETWORKING_CONCEPTS,
}


PROGRAMMING_CONCEPTS = (
    Concept(
        "prog.basics",
        "Programming Basics",
        "Understand instructions, algorithms and program execution.",
        (),
    ),
    Concept(
        "prog.variables",
        "Variables and Types",
        "Store values and distinguish common Python data types.",
        ("prog.basics",),
    ),
    Concept(
        "prog.operators",
        "Operators",
        "Evaluate arithmetic, comparison and logical expressions.",
        ("prog.variables",),
    ),
    Concept(
        "prog.conditions",
        "Conditionals",
        "Control program decisions using conditional statements.",
        ("prog.operators",),
    ),
    Concept(
        "prog.loops",
        "Loops",
        "Repeat instructions using for and while loops.",
        ("prog.conditions",),
    ),
    Concept(
        "prog.functions",
        "Functions",
        "Organize reusable behavior using functions.",
        ("prog.variables", "prog.conditions"),
    ),
    Concept(
        "prog.collections",
        "Collections",
        "Organize values using lists, dictionaries and sets.",
        ("prog.variables", "prog.loops"),
    ),
    Concept(
        "prog.debugging",
        "Debugging",
        "Identify, investigate and correct programming errors.",
        ("prog.functions", "prog.collections"),
    ),
)

CURRICULA["programming"] = PROGRAMMING_CONCEPTS


def get_concepts(topic_id: str) -> tuple[Concept, ...]:
    if topic_id not in CURRICULA:
        raise KeyError(f"Unknown curriculum: {topic_id}")

    return CURRICULA[topic_id]
