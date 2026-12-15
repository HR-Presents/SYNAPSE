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


CURRICULA["data-structures"] = (
    Concept(
        "ds.basics",
        "Data organization",
        "Data structures organize values for efficient access and modification.",
        (),
    ),
    Concept(
        "ds.arrays",
        "Arrays",
        "An array stores indexed elements in a sequence.",
        ("ds.basics",),
    ),
    Concept(
        "ds.linked",
        "Linked lists",
        "A linked list consists of nodes connected by references.",
        ("ds.arrays",),
    ),
    Concept(
        "ds.stacks",
        "Stacks",
        "A stack removes the most recently added item first.",
        ("ds.linked",),
    ),
    Concept(
        "ds.queues",
        "Queues",
        "A FIFO queue removes the earliest added item first.",
        ("ds.stacks",),
    ),
    Concept(
        "ds.hash",
        "Hash tables",
        "A hash table uses a hash function to locate entries by key.",
        ("ds.queues",),
    ),
    Concept(
        "ds.trees",
        "Trees",
        "A rooted tree organizes nodes into parent and child "
        "relationships without cycles.",
        ("ds.hash",),
    ),
    Concept(
        "ds.graphs",
        "Graphs",
        "A graph represents vertices connected by edges.",
        ("ds.trees",),
    ),
)


CURRICULA["algorithms"] = (
    Concept(
        "alg.basics",
        "Algorithm fundamentals",
        "An algorithm is a finite procedure for solving a defined problem.",
        (),
    ),
    Concept(
        "alg.time",
        "Time complexity",
        "Time complexity describes how operation counts grow with input size.",
        ("alg.basics",),
    ),
    Concept(
        "alg.space",
        "Space complexity",
        "Space complexity describes memory growth as input size increases.",
        ("alg.time",),
    ),
    Concept(
        "alg.linear",
        "Linear search",
        "Linear search checks elements sequentially until a match or exhaustion.",
        ("alg.space",),
    ),
    Concept(
        "alg.binary",
        "Binary search",
        "Binary search repeatedly halves a sorted search interval.",
        ("alg.linear",),
    ),
    Concept(
        "alg.sorting",
        "Sorting",
        "Sorting arranges items according to an ordering rule.",
        ("alg.binary",),
    ),
    Concept(
        "alg.recursion",
        "Recursion",
        "Recursion solves a problem through calls on smaller "
        "instances with a base case.",
        ("alg.sorting",),
    ),
    Concept(
        "alg.selection",
        "Algorithm selection",
        "Algorithm selection balances correctness, input properties "
        "and resource costs.",
        ("alg.recursion",),
    ),
)


CURRICULA["algebra"] = (
    Concept(
        "algbr.expressions",
        "Expressions",
        "An algebraic expression combines numbers, variables and operations.",
        (),
    ),
    Concept(
        "algbr.equations",
        "Equations",
        "An equation states that two expressions have equal values.",
        ("algbr.expressions",),
    ),
    Concept(
        "algbr.linear",
        "Linear equations",
        "A linear equation in one variable has degree one after simplification.",
        ("algbr.equations",),
    ),
    Concept(
        "algbr.inequalities",
        "Inequalities",
        "An inequality compares expressions using an ordering relation.",
        ("algbr.linear",),
    ),
    Concept(
        "algbr.functions",
        "Functions",
        "A function assigns exactly one output to each input in its domain.",
        ("algbr.inequalities",),
    ),
    Concept(
        "algbr.systems",
        "Systems of equations",
        "A solution of a system satisfies every equation in the system.",
        ("algbr.functions",),
    ),
    Concept(
        "algbr.quadratics",
        "Quadratics",
        "A quadratic polynomial has degree two.",
        ("algbr.systems",),
    ),
    Concept(
        "algbr.polynomials",
        "Polynomials",
        "A polynomial is a finite sum of terms with nonnegative "
        "integer variable exponents.",
        ("algbr.quadratics",),
    ),
)


CURRICULA["geometry"] = (
    Concept(
        "geo.points",
        "Points and lines",
        "A point specifies a location and a line extends indefinitely "
        "in both directions.",
        (),
    ),
    Concept(
        "geo.angles",
        "Angles",
        "An angle measures the rotation between two rays sharing a vertex.",
        ("geo.points",),
    ),
    Concept(
        "geo.triangles",
        "Triangles",
        "A Euclidean triangle has three sides and interior angles "
        "totaling 180 degrees.",
        ("geo.angles",),
    ),
    Concept(
        "geo.perimeter",
        "Perimeter",
        "Perimeter measures the total length around a polygon.",
        ("geo.triangles",),
    ),
    Concept(
        "geo.area",
        "Area",
        "Area measures the extent of a two-dimensional region.",
        ("geo.perimeter",),
    ),
    Concept(
        "geo.circles",
        "Circles",
        "A circle consists of points at a fixed distance from its center.",
        ("geo.area",),
    ),
    Concept(
        "geo.pythagoras",
        "Pythagorean theorem",
        "In a right triangle the squared hypotenuse equals the sum of "
        "the squared legs.",
        ("geo.circles",),
    ),
    Concept(
        "geo.volume",
        "Volume",
        "Volume measures the space occupied by a three-dimensional object.",
        ("geo.pythagoras",),
    ),
)


CURRICULA["statistics"] = (
    Concept(
        "stat.data",
        "Data types",
        "Quantitative data measure numeric quantities while "
        "categorical data describe groups.",
        (),
    ),
    Concept(
        "stat.mean",
        "Mean",
        "The arithmetic mean is the sum of values divided by their count.",
        ("stat.data",),
    ),
    Concept(
        "stat.median",
        "Median",
        "The median is the middle ordered value or average of the two middle values.",
        ("stat.mean",),
    ),
    Concept(
        "stat.mode",
        "Mode",
        "A mode is a value occurring with greatest frequency.",
        ("stat.median",),
    ),
    Concept(
        "stat.spread",
        "Spread",
        "Spread describes how dispersed observations are.",
        ("stat.mode",),
    ),
    Concept(
        "stat.probability",
        "Probability",
        "Probability quantifies event likelihood on a scale from zero to one.",
        ("stat.spread",),
    ),
    Concept(
        "stat.sampling",
        "Sampling",
        "Sampling selects observations from a population to study its properties.",
        ("stat.probability",),
    ),
    Concept(
        "stat.correlation",
        "Correlation",
        "Correlation describes statistical association between variables.",
        ("stat.sampling",),
    ),
)


CURRICULA["physics"] = (
    Concept("phys.motion", "Motion", "Understand motion and its applications.", ()),
    Concept(
        "phys.acceleration",
        "Acceleration",
        "Understand acceleration and its applications.",
        ("phys.motion",),
    ),
    Concept(
        "phys.forces",
        "Forces",
        "Understand forces and its applications.",
        ("phys.acceleration",),
    ),
    Concept(
        "phys.energy",
        "Energy",
        "Understand energy and its applications.",
        ("phys.forces",),
    ),
    Concept(
        "phys.momentum",
        "Momentum",
        "Understand momentum and its applications.",
        ("phys.energy",),
    ),
    Concept(
        "phys.waves",
        "Waves",
        "Understand waves and its applications.",
        ("phys.momentum",),
    ),
    Concept(
        "phys.electricity",
        "Electric circuits",
        "Understand electric circuits and its applications.",
        ("phys.waves",),
    ),
    Concept(
        "phys.thermal",
        "Thermal physics",
        "Understand thermal physics and its applications.",
        ("phys.electricity",),
    ),
)


CURRICULA["chemistry"] = (
    Concept("chem.atoms", "Atoms", "Understand atoms and its applications.", ()),
    Concept(
        "chem.periodic",
        "Periodic table",
        "Understand periodic table and its applications.",
        ("chem.atoms",),
    ),
    Concept(
        "chem.bonding",
        "Chemical bonding",
        "Understand chemical bonding and its applications.",
        ("chem.periodic",),
    ),
    Concept(
        "chem.reactions",
        "Chemical reactions",
        "Understand chemical reactions and its applications.",
        ("chem.bonding",),
    ),
    Concept(
        "chem.moles",
        "Amount of substance",
        "Understand amount of substance and its applications.",
        ("chem.reactions",),
    ),
    Concept(
        "chem.solutions",
        "Solutions",
        "Understand solutions and its applications.",
        ("chem.moles",),
    ),
    Concept(
        "chem.acids",
        "Acids and bases",
        "Understand acids and bases and its applications.",
        ("chem.solutions",),
    ),
    Concept(
        "chem.rates",
        "Reaction rates",
        "Understand reaction rates and its applications.",
        ("chem.acids",),
    ),
)


CURRICULA["biology"] = (
    Concept("bio.cells", "Cells", "Understand cells and its applications.", ()),
    Concept(
        "bio.membranes",
        "Cell membranes",
        "Understand cell membranes and its applications.",
        ("bio.cells",),
    ),
    Concept(
        "bio.metabolism",
        "Metabolism",
        "Understand metabolism and its applications.",
        ("bio.membranes",),
    ),
    Concept(
        "bio.dna", "DNA", "Understand dna and its applications.", ("bio.metabolism",)
    ),
    Concept(
        "bio.inheritance",
        "Inheritance",
        "Understand inheritance and its applications.",
        ("bio.dna",),
    ),
    Concept(
        "bio.evolution",
        "Evolution",
        "Understand evolution and its applications.",
        ("bio.inheritance",),
    ),
    Concept(
        "bio.ecology",
        "Ecology",
        "Understand ecology and its applications.",
        ("bio.evolution",),
    ),
    Concept(
        "bio.homeostasis",
        "Homeostasis",
        "Understand homeostasis and its applications.",
        ("bio.ecology",),
    ),
)


CURRICULA["ai-fundamentals"] = (
    Concept(
        "ai.basics",
        "Artificial intelligence",
        "Understand artificial intelligence and its applications.",
        (),
    ),
    Concept(
        "ai.rules",
        "Rule-based systems",
        "Understand rule-based systems and its applications.",
        ("ai.basics",),
    ),
    Concept(
        "ai.learning",
        "Learning from data",
        "Understand learning from data and its applications.",
        ("ai.rules",),
    ),
    Concept(
        "ai.search",
        "Search and planning",
        "Understand search and planning and its applications.",
        ("ai.learning",),
    ),
    Concept(
        "ai.nlp",
        "Natural language processing",
        "Understand natural language processing and its applications.",
        ("ai.search",),
    ),
    Concept(
        "ai.vision",
        "Computer vision",
        "Understand computer vision and its applications.",
        ("ai.nlp",),
    ),
    Concept(
        "ai.generative",
        "Generative AI",
        "Understand generative ai and its applications.",
        ("ai.vision",),
    ),
    Concept(
        "ai.responsibility",
        "Responsible AI",
        "Understand responsible ai and its applications.",
        ("ai.generative",),
    ),
)


CURRICULA["machine-learning"] = (
    Concept(
        "ml.features",
        "Features and labels",
        "Understand features and labels and its applications.",
        (),
    ),
    Concept(
        "ml.supervised",
        "Supervised learning",
        "Understand supervised learning and its applications.",
        ("ml.features",),
    ),
    Concept(
        "ml.unsupervised",
        "Unsupervised learning",
        "Understand unsupervised learning and its applications.",
        ("ml.supervised",),
    ),
    Concept(
        "ml.regression",
        "Regression",
        "Understand regression and its applications.",
        ("ml.unsupervised",),
    ),
    Concept(
        "ml.classification",
        "Classification",
        "Understand classification and its applications.",
        ("ml.regression",),
    ),
    Concept(
        "ml.validation",
        "Model validation",
        "Understand model validation and its applications.",
        ("ml.classification",),
    ),
    Concept(
        "ml.overfitting",
        "Overfitting",
        "Understand overfitting and its applications.",
        ("ml.validation",),
    ),
    Concept(
        "ml.metrics",
        "Evaluation metrics",
        "Understand evaluation metrics and its applications.",
        ("ml.overfitting",),
    ),
)


def get_concepts(topic_id: str) -> tuple[Concept, ...]:
    if topic_id not in CURRICULA:
        raise KeyError(f"Unknown curriculum: {topic_id}")

    return CURRICULA[topic_id]
