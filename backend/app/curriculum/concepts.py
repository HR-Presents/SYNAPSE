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


CURRICULA["security-fundamentals"] = (
    Concept("sec.cia", "CIA triad", "Understand cia triad and its applications.", ()),
    Concept("sec.risks", "Risk", "Understand risk and its applications.", ("sec.cia",)),
    Concept(
        "sec.auth",
        "Authentication",
        "Understand authentication and its applications.",
        ("sec.risks",),
    ),
    Concept(
        "sec.access",
        "Authorization",
        "Understand authorization and its applications.",
        ("sec.auth",),
    ),
    Concept(
        "sec.crypto",
        "Encryption",
        "Understand encryption and its applications.",
        ("sec.access",),
    ),
    Concept(
        "sec.hashing",
        "Hashing",
        "Understand hashing and its applications.",
        ("sec.crypto",),
    ),
    Concept(
        "sec.patching",
        "Patch management",
        "Understand patch management and its applications.",
        ("sec.hashing",),
    ),
    Concept(
        "sec.incident",
        "Incident response",
        "Understand incident response and its applications.",
        ("sec.patching",),
    ),
)


CURRICULA["network-security"] = (
    Concept(
        "nsec.boundaries",
        "Trust boundaries",
        "Understand trust boundaries and its applications.",
        (),
    ),
    Concept(
        "nsec.firewalls",
        "Firewalls",
        "Understand firewalls and its applications.",
        ("nsec.boundaries",),
    ),
    Concept(
        "nsec.segmentation",
        "Segmentation",
        "Understand segmentation and its applications.",
        ("nsec.firewalls",),
    ),
    Concept(
        "nsec.tls",
        "TLS",
        "Understand tls and its applications.",
        ("nsec.segmentation",),
    ),
    Concept("nsec.vpn", "VPNs", "Understand vpns and its applications.", ("nsec.tls",)),
    Concept(
        "nsec.monitoring",
        "Network monitoring",
        "Understand network monitoring and its applications.",
        ("nsec.vpn",),
    ),
    Concept(
        "nsec.ids",
        "Intrusion detection",
        "Understand intrusion detection and its applications.",
        ("nsec.monitoring",),
    ),
    Concept(
        "nsec.response",
        "Network incident response",
        "Understand network incident response and its applications.",
        ("nsec.ids",),
    ),
)


CURRICULA["cloud-computing"] = (
    Concept(
        "cloud.models",
        "Service models",
        "Understand service models and its applications.",
        (),
    ),
    Concept(
        "cloud.compute",
        "Cloud compute",
        "Understand cloud compute and its applications.",
        ("cloud.models",),
    ),
    Concept(
        "cloud.storage",
        "Cloud storage",
        "Understand cloud storage and its applications.",
        ("cloud.compute",),
    ),
    Concept(
        "cloud.network",
        "Cloud networking",
        "Understand cloud networking and its applications.",
        ("cloud.storage",),
    ),
    Concept(
        "cloud.iam",
        "Cloud identity",
        "Understand cloud identity and its applications.",
        ("cloud.network",),
    ),
    Concept(
        "cloud.scaling",
        "Scaling",
        "Understand scaling and its applications.",
        ("cloud.iam",),
    ),
    Concept(
        "cloud.resilience",
        "Resilience",
        "Understand resilience and its applications.",
        ("cloud.scaling",),
    ),
    Concept(
        "cloud.cost",
        "Cloud costs",
        "Understand cloud costs and its applications.",
        ("cloud.resilience",),
    ),
)


CURRICULA["docker"] = (
    Concept("docker.images", "Images", "Understand images and its applications.", ()),
    Concept(
        "docker.containers",
        "Containers",
        "Understand containers and its applications.",
        ("docker.images",),
    ),
    Concept(
        "docker.dockerfile",
        "Dockerfiles",
        "Understand dockerfiles and its applications.",
        ("docker.containers",),
    ),
    Concept(
        "docker.volumes",
        "Volumes",
        "Understand volumes and its applications.",
        ("docker.dockerfile",),
    ),
    Concept(
        "docker.networking",
        "Container networking",
        "Understand container networking and its applications.",
        ("docker.volumes",),
    ),
    Concept(
        "docker.compose",
        "Compose",
        "Understand compose and its applications.",
        ("docker.networking",),
    ),
    Concept(
        "docker.registry",
        "Registries",
        "Understand registries and its applications.",
        ("docker.compose",),
    ),
    Concept(
        "docker.security",
        "Container security",
        "Understand container security and its applications.",
        ("docker.registry",),
    ),
)


CURRICULA["ci-cd"] = (
    Concept(
        "cicd.versioning",
        "Version control",
        "Understand version control and its applications.",
        (),
    ),
    Concept(
        "cicd.ci",
        "Continuous integration",
        "Understand continuous integration and its applications.",
        ("cicd.versioning",),
    ),
    Concept(
        "cicd.builds",
        "Build automation",
        "Understand build automation and its applications.",
        ("cicd.ci",),
    ),
    Concept(
        "cicd.tests",
        "Automated testing",
        "Understand automated testing and its applications.",
        ("cicd.builds",),
    ),
    Concept(
        "cicd.artifacts",
        "Artifacts",
        "Understand artifacts and its applications.",
        ("cicd.tests",),
    ),
    Concept(
        "cicd.delivery",
        "Continuous delivery",
        "Understand continuous delivery and its applications.",
        ("cicd.artifacts",),
    ),
    Concept(
        "cicd.deployment",
        "Deployment",
        "Understand deployment and its applications.",
        ("cicd.delivery",),
    ),
    Concept(
        "cicd.rollback",
        "Rollback",
        "Understand rollback and its applications.",
        ("cicd.deployment",),
    ),
)


CURRICULA["economics"] = (
    Concept(
        "econ.scarcity", "Scarcity", "Understand scarcity and its applications.", ()
    ),
    Concept(
        "econ.opportunity",
        "Opportunity cost",
        "Understand opportunity cost and its applications.",
        ("econ.scarcity",),
    ),
    Concept(
        "econ.demand",
        "Demand",
        "Understand demand and its applications.",
        ("econ.opportunity",),
    ),
    Concept(
        "econ.supply",
        "Supply",
        "Understand supply and its applications.",
        ("econ.demand",),
    ),
    Concept(
        "econ.equilibrium",
        "Market equilibrium",
        "Understand market equilibrium and its applications.",
        ("econ.supply",),
    ),
    Concept(
        "econ.elasticity",
        "Elasticity",
        "Understand elasticity and its applications.",
        ("econ.equilibrium",),
    ),
    Concept(
        "econ.inflation",
        "Inflation",
        "Understand inflation and its applications.",
        ("econ.elasticity",),
    ),
    Concept(
        "econ.gdp", "GDP", "Understand gdp and its applications.", ("econ.inflation",)
    ),
)


CURRICULA["business-fundamentals"] = (
    Concept(
        "biz.value",
        "Value proposition",
        "Understand value proposition and its applications.",
        (),
    ),
    Concept(
        "biz.market",
        "Market research",
        "Understand market research and its applications.",
        ("biz.value",),
    ),
    Concept(
        "biz.model",
        "Business model",
        "Understand business model and its applications.",
        ("biz.market",),
    ),
    Concept(
        "biz.revenue",
        "Revenue",
        "Understand revenue and its applications.",
        ("biz.model",),
    ),
    Concept(
        "biz.costs", "Costs", "Understand costs and its applications.", ("biz.revenue",)
    ),
    Concept(
        "biz.profit",
        "Profit",
        "Understand profit and its applications.",
        ("biz.costs",),
    ),
    Concept(
        "biz.cashflow",
        "Cash flow",
        "Understand cash flow and its applications.",
        ("biz.profit",),
    ),
    Concept(
        "biz.operations",
        "Operations",
        "Understand operations and its applications.",
        ("biz.cashflow",),
    ),
)


def get_concepts(topic_id: str) -> tuple[Concept, ...]:
    if topic_id not in CURRICULA:
        raise KeyError(f"Unknown curriculum: {topic_id}")

    return CURRICULA[topic_id]
