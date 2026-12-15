export type ConceptDiagramData = {
  title: string
  nodes: string[]
  explanation: string
  layout: 'flow' | 'stack' | 'comparison'
}

export const conceptDiagrams: Record<string, ConceptDiagramData> = {
  'linux.os': {
    title: 'Operating system architecture',
    nodes: ['User applications', 'System interfaces', 'Linux kernel', 'Physical hardware'],
    explanation: 'Applications request services from the kernel, which manages hardware resources.',
    layout: 'stack',
  },
  'linux.shell': {
    title: 'Command execution',
    nodes: ['User input', 'Shell interprets command', 'Program executes', 'Output'],
    explanation: 'The shell interprets commands and launches programs when required.',
    layout: 'flow',
  },
  'linux.filesystem': {
    title: 'Linux filesystem hierarchy',
    nodes: ['/', '/home', '/etc', '/var', '/usr'],
    explanation: 'The root directory is the starting point of the Linux filesystem hierarchy.',
    layout: 'stack',
  },
  'linux.commands': {
    title: 'Command processing',
    nodes: ['Command', 'Options', 'Arguments', 'Result'],
    explanation: 'Options modify command behavior, while arguments identify its inputs or targets.',
    layout: 'flow',
  },
  'linux.users': {
    title: 'Identity and access',
    nodes: ['User account', 'Group membership', 'Resource permissions'],
    explanation: 'User identity and group membership help determine access to system resources.',
    layout: 'flow',
  },
  'linux.permissions': {
    title: 'Linux permission categories',
    nodes: ['Owner: rwx', 'Group: r-x', 'Others: r--'],
    explanation:
      'Read, write and execute permissions are assigned separately to each access category.',
    layout: 'comparison',
  },
  'linux.processes': {
    title: 'Simplified process lifecycle',
    nodes: ['Created', 'Ready', 'Running', 'Terminated'],
    explanation:
      'A process is an executing program that may move between ready, running and waiting states.',
    layout: 'flow',
  },
  'linux.administration': {
    title: 'System administration workflow',
    nodes: ['Observe', 'Diagnose', 'Apply change', 'Verify'],
    explanation:
      'Administrators investigate system conditions, apply appropriate changes and verify results.',
    layout: 'flow',
  },
  'net.basics': {
    title: 'Network communication',
    nodes: ['Source device', 'Network infrastructure', 'Destination device'],
    explanation: 'Network infrastructure enables devices to exchange data.',
    layout: 'flow',
  },
  'net.ip': {
    title: 'IPv4 address structure',
    nodes: ['192', '168', '1', '10'],
    explanation:
      'An IPv4 address contains four octets. Its network and host portions depend on the prefix length.',
    layout: 'comparison',
  },
  'net.subnet': {
    title: 'Dividing a network',
    nodes: ['192.168.1.0/24', '192.168.1.0/25', '192.168.1.128/25'],
    explanation: 'A /24 network can be divided into two smaller /25 networks.',
    layout: 'stack',
  },
  'net.transport': {
    title: 'Transport protocol comparison',
    nodes: ['TCP: reliable, ordered stream', 'UDP: connectionless datagrams'],
    explanation:
      'TCP provides reliable ordered delivery. UDP does not guarantee delivery or ordering.',
    layout: 'comparison',
  },
  'net.ports': {
    title: 'Common service ports',
    nodes: ['SSH: 22', 'DNS: 53', 'HTTP: 80', 'HTTPS: 443'],
    explanation: 'Transport-layer port numbers help identify application endpoints.',
    layout: 'comparison',
  },
  'net.dns': {
    title: 'DNS resolution',
    nodes: ['Domain name', 'DNS resolver', 'DNS records', 'IP address'],
    explanation: 'DNS resolution retrieves address records associated with domain names.',
    layout: 'flow',
  },
  'net.routing': {
    title: 'Packet forwarding',
    nodes: ['Source host', 'Gateway', 'Intermediate network', 'Destination'],
    explanation: 'Routers forward packets toward their destinations using routing information.',
    layout: 'flow',
  },
  'net.troubleshooting': {
    title: 'Network troubleshooting',
    nodes: ['Check connectivity', 'Verify IP configuration', 'Test DNS', 'Verify service'],
    explanation: 'Systematic troubleshooting helps isolate the cause of communication failures.',
    layout: 'flow',
  },

  'prog.basics': {
    title: 'Program execution model',
    nodes: ['Input', 'Instructions', 'Processing', 'Output'],
    explanation: 'Programs execute instructions to transform inputs into useful outputs.',
    layout: 'flow',
  },
  'prog.variables': {
    title: 'Variables and data types',
    nodes: [
      'age = 20: integer',
      'price = 9.5: float',
      'name = "Sam": string',
      'active = True: boolean',
    ],
    explanation: 'Variables reference values whose types determine supported operations.',
    layout: 'comparison',
  },
  'prog.operators': {
    title: 'Operator categories',
    nodes: [
      'Arithmetic: 5 + 2',
      'Comparison: 5 > 2',
      'Logical: True and False',
      'Assignment: x = 5',
    ],
    explanation: 'Different operators calculate values, compare expressions or combine conditions.',
    layout: 'comparison',
  },
  'prog.conditions': {
    title: 'Conditional decision',
    nodes: ['Condition: score >= 50', 'True: pass', 'False: fail'],
    explanation:
      'A conditional executes the appropriate branch according to whether its expression is true or false.',
    layout: 'comparison',
  },
  'prog.functions': {
    title: 'Function execution',
    nodes: ['Arguments: 3 and 4', 'Function: add(a, b)', 'Calculate a + b', 'Return: 7'],
    explanation: 'Functions encapsulate reusable instructions and can return computed values.',
    layout: 'flow',
  },
  'prog.loops': {
    title: 'Loop iteration example',
    nodes: ['Iteration 1: print(1)', 'Iteration 2: print(2)', 'Iteration 3: print(3)', 'Loop ends'],
    explanation:
      'A loop repeats instructions until its iteration sequence or condition is exhausted.',
    layout: 'flow',
  },
  'prog.collections': {
    title: 'Python collection types',
    nodes: [
      'List: ordered, mutable',
      'Tuple: ordered, immutable',
      'Set: unique elements',
      'Dictionary: key-value pairs',
    ],
    explanation:
      'Collections organize multiple values using different access and modification rules.',
    layout: 'comparison',
  },
  'prog.debugging': {
    title: 'Debugging workflow',
    nodes: [
      'Reproduce the problem',
      'Inspect program state',
      'Correct the cause',
      'Retest behavior',
    ],
    explanation: 'Debugging identifies and corrects defects through observation and verification.',
    layout: 'flow',
  },

  'ds.basics': {
    title: 'Choosing a data structure',
    nodes: [
      'Identify required operations',
      'Compare candidate structures',
      'Select representation',
      'Evaluate efficiency',
    ],
    explanation:
      'Data structures organize information according to required access, insertion and removal operations.',
    layout: 'flow',
  },
  'ds.arrays': {
    title: 'Indexed array',
    nodes: ['Index 0: 12', 'Index 1: 24', 'Index 2: 36', 'Index 3: 48'],
    explanation: 'Arrays organize elements into indexed positions, enabling direct indexed access.',
    layout: 'comparison',
  },
  'ds.linked': {
    title: 'Singly linked list',
    nodes: ['Head: A', 'Node B', 'Node C', 'Null'],
    explanation: 'Each node references the next node, forming a linked sequence.',
    layout: 'flow',
  },
  'ds.stacks': {
    title: 'Stack: last in, first out',
    nodes: ['Top: C', 'B', 'Bottom: A'],
    explanation: 'Push and pop operations occur at the top of the stack.',
    layout: 'stack',
  },
  'ds.queues': {
    title: 'Queue: first in, first out',
    nodes: ['Front: A', 'B', 'Rear: C'],
    explanation: 'New elements enter at the rear while removal occurs at the front.',
    layout: 'flow',
  },
  'ds.hash': {
    title: 'Hash table lookup',
    nodes: ['Input key', 'Hash function', 'Bucket index', 'Locate matching key'],
    explanation: 'A hash function selects a bucket, where the matching key can be located.',
    layout: 'flow',
  },
  'ds.trees': {
    title: 'Example tree path',
    nodes: ['Root: A', 'Child: B', 'Leaf: D'],
    explanation: 'Trees organize nodes hierarchically. This diagram shows one root-to-leaf path.',
    layout: 'stack',
  },
  'ds.graphs': {
    title: 'Graph components',
    nodes: ['Vertices: A, B, C', 'Edges: A-B, B-C', 'Path: A-B-C'],
    explanation:
      'Graphs represent relationships through vertices and edges. Paths connect vertices through edges.',
    layout: 'comparison',
  },

  'alg.basics': {
    title: 'Algorithm execution',
    nodes: ['Define input', 'Execute finite instructions', 'Produce result', 'Verify result'],
    explanation: 'An algorithm specifies steps for solving a defined computational problem.',
    layout: 'flow',
  },
  'alg.time': {
    title: 'Time complexity growth',
    nodes: ['O(1): constant', 'O(log n): logarithmic', 'O(n): linear', 'O(n²): quadratic'],
    explanation: 'Time complexity describes how computational work grows with input size.',
    layout: 'comparison',
  },
  'alg.space': {
    title: 'Auxiliary space comparison',
    nodes: ['O(1): fixed extra storage', 'O(n): storage grows with input'],
    explanation: 'Auxiliary space complexity measures additional memory required by an algorithm.',
    layout: 'comparison',
  },
  'alg.linear': {
    title: 'Linear search for 7',
    nodes: ['Inspect 3: no match', 'Inspect 5: no match', 'Inspect 7: match'],
    explanation:
      'Linear search examines elements sequentially until a match is found or the sequence ends.',
    layout: 'flow',
  },
  'alg.binary': {
    title: 'Binary search for 9',
    nodes: [
      'Sorted values: 1, 3, 5, 7, 9',
      'Middle value: 5',
      'Search right half: 7, 9',
      'Locate 9',
    ],
    explanation: 'Binary search repeatedly eliminates half of the remaining sorted search range.',
    layout: 'flow',
  },
  'alg.sorting': {
    title: 'Sorting transformation',
    nodes: ['Unsorted: 4, 1, 3, 2', 'Compare and reorder', 'Sorted: 1, 2, 3, 4'],
    explanation: 'Sorting arranges elements according to a defined ordering rule.',
    layout: 'flow',
  },
  'alg.recursion': {
    title: 'Recursive factorial example',
    nodes: ['factorial(3)', '3 × factorial(2)', '3 × 2 × factorial(1)', 'Base case: 1; result: 6'],
    explanation:
      'Recursive functions solve smaller instances of a problem until reaching a base case.',
    layout: 'flow',
  },
  'alg.selection': {
    title: 'Algorithm selection criteria',
    nodes: [
      'Input characteristics',
      'Correctness requirements',
      'Time and memory costs',
      'Implementation constraints',
    ],
    explanation:
      'The appropriate algorithm depends on the problem, resources and required guarantees.',
    layout: 'comparison',
  },

  'algbr.expressions': {
    title: 'Evaluating an expression',
    nodes: ['Expression: 2x + 3', 'Substitute x = 4', '2(4) + 3', 'Result: 11'],
    explanation:
      'An expression represents a value. Substitution replaces a variable with a known value.',
    layout: 'flow',
  },
  'algbr.equations': {
    title: 'Maintaining equality',
    nodes: ['x + 3 = 7', 'Subtract 3 from both sides', 'x = 4', 'Check: 4 + 3 = 7'],
    explanation: 'Applying the same valid operation to both sides preserves equality.',
    layout: 'flow',
  },
  'algbr.linear': {
    title: 'Solving a linear equation',
    nodes: ['2x + 4 = 10', '2x = 6', 'x = 3'],
    explanation: 'Isolate the variable using inverse operations.',
    layout: 'flow',
  },
  'algbr.inequalities': {
    title: 'Inequality transformations',
    nodes: ['x + 2 > 5 gives x > 3', '-2x > 6 gives x < -3'],
    explanation: 'Multiplication or division by a negative number reverses the inequality sign.',
    layout: 'comparison',
  },
  'algbr.functions': {
    title: 'Function input and output',
    nodes: ['Input: x = 3', 'Rule: f(x) = 2x + 1', 'Output: f(3) = 7'],
    explanation: 'A function assigns exactly one output to each permitted input.',
    layout: 'flow',
  },
  'algbr.systems': {
    title: 'Solving simultaneous equations',
    nodes: ['x + y = 5', 'x - y = 1', 'Add equations: 2x = 6', 'Solution: x = 3, y = 2'],
    explanation: 'A solution must satisfy every equation in the system.',
    layout: 'flow',
  },
  'algbr.quadratics': {
    title: 'Quadratic factorization',
    nodes: ['x² - 5x + 6 = 0', '(x - 2)(x - 3) = 0', 'x = 2 or x = 3'],
    explanation: 'A factored quadratic equals zero when at least one factor equals zero.',
    layout: 'flow',
  },
  'algbr.polynomials': {
    title: 'Polynomial structure',
    nodes: ['3x²: quadratic term', '2x: linear term', '5: constant term'],
    explanation:
      'The degree of a nonzero polynomial is its highest exponent with a nonzero coefficient.',
    layout: 'comparison',
  },

  'geo.points': {
    title: 'Geometric building blocks',
    nodes: [
      'Point: a location',
      'Line: extends indefinitely',
      'Segment: two endpoints',
      'Ray: one endpoint',
    ],
    explanation: 'Points, lines, segments and rays describe basic spatial relationships.',
    layout: 'comparison',
  },
  'geo.angles': {
    title: 'Angle classification',
    nodes: ['Acute: less than 90°', 'Right: 90°', 'Obtuse: between 90° and 180°', 'Straight: 180°'],
    explanation: 'Angles measure the amount of rotation between two rays.',
    layout: 'comparison',
  },
  'geo.triangles': {
    title: 'Triangle classification',
    nodes: [
      'Equilateral: three equal sides',
      'Isosceles: at least two equal sides',
      'Scalene: no equal sides',
    ],
    explanation: 'The interior angles of a triangle in Euclidean geometry sum to 180 degrees.',
    layout: 'comparison',
  },
  'geo.perimeter': {
    title: 'Rectangle perimeter',
    nodes: ['Length = 6 cm', 'Width = 4 cm', 'P = 2(6 + 4)', 'Perimeter = 20 cm'],
    explanation: 'Perimeter measures the total distance around a two-dimensional shape.',
    layout: 'flow',
  },
  'geo.area': {
    title: 'Rectangle area',
    nodes: ['Length = 6 cm', 'Width = 4 cm', 'A = 6 × 4', 'Area = 24 cm²'],
    explanation: 'Area measures the two-dimensional space enclosed by a shape.',
    layout: 'flow',
  },
  'geo.circles': {
    title: 'Circle measurements',
    nodes: ['Radius: r', 'Diameter: 2r', 'Circumference: 2πr', 'Area: πr²'],
    explanation: 'A circle consists of points at an equal distance from its center.',
    layout: 'comparison',
  },
  'geo.pythagoras': {
    title: 'Right triangle relationship',
    nodes: ['Leg a = 3', 'Leg b = 4', 'c² = 9 + 16', 'Hypotenuse c = 5'],
    explanation: 'In a right triangle, the squared hypotenuse equals the sum of the squared legs.',
    layout: 'flow',
  },
  'geo.volume': {
    title: 'Rectangular prism volume',
    nodes: ['Length = 4 cm', 'Width = 3 cm', 'Height = 2 cm', 'Volume = 24 cm³'],
    explanation: 'Volume measures the three-dimensional space occupied by an object.',
    layout: 'flow',
  },

  'stat.data': {
    title: 'Statistical data types',
    nodes: [
      'Nominal: categories',
      'Ordinal: ordered categories',
      'Discrete: countable values',
      'Continuous: measured values',
    ],
    explanation: 'Data types determine which statistical summaries and analyses are appropriate.',
    layout: 'comparison',
  },
  'stat.mean': {
    title: 'Calculating the arithmetic mean',
    nodes: ['Values: 2, 4, 6, 8', 'Sum = 20', 'Count = 4', 'Mean = 5'],
    explanation: 'The arithmetic mean is the sum of the observations divided by their count.',
    layout: 'flow',
  },
  'stat.median': {
    title: 'Finding the middle value',
    nodes: ['Original: 9, 2, 5', 'Sorted: 2, 5, 9', 'Median = 5'],
    explanation:
      'The median is the middle ordered value, or the average of the two middle values for an even count.',
    layout: 'flow',
  },
  'stat.mode': {
    title: 'Most frequent value',
    nodes: ['Values: 2, 3, 3, 5', 'Frequency of 2: 1', 'Frequency of 3: 2', 'Mode = 3'],
    explanation: 'The mode identifies the value or values occurring most frequently.',
    layout: 'flow',
  },
  'stat.spread': {
    title: 'Comparing data variability',
    nodes: ['Dataset A: 4, 5, 6; range = 2', 'Dataset B: 1, 5, 9; range = 8'],
    explanation: 'Datasets can share the same mean while having different amounts of variability.',
    layout: 'comparison',
  },
  'stat.probability': {
    title: 'Probability of an even die result',
    nodes: [
      'Possible outcomes: 1, 2, 3, 4, 5, 6',
      'Favorable outcomes: 2, 4, 6',
      'Probability = 3/6 = 1/2',
    ],
    explanation:
      'For equally likely outcomes, probability equals favorable outcomes divided by total outcomes.',
    layout: 'flow',
  },
  'stat.sampling': {
    title: 'Population and sample',
    nodes: [
      'Define population',
      'Select a representative sample',
      'Collect observations',
      'Estimate population characteristics',
    ],
    explanation: 'Sampling uses a subset of a population to investigate its characteristics.',
    layout: 'flow',
  },
  'stat.correlation': {
    title: 'Correlation patterns',
    nodes: [
      'Positive: variables tend to increase together',
      'Negative: one tends to decrease as the other increases',
      'Near zero: little linear association',
    ],
    explanation: 'Correlation measures association. It does not by itself establish causation.',
    layout: 'comparison',
  },
}

const scienceDiagrams: Record<string, ConceptDiagramData> = {
  'phys.motion': {
    title: 'Distance, displacement and velocity',
    layout: 'comparison',
    nodes: [
      'Distance: total path length',
      'Displacement: change in position with direction',
      'Speed: distance per unit time',
      'Velocity: displacement per unit time',
    ],
    explanation:
      'A car travelling east at 10 m/s has both speed and direction. Distance and displacement are not interchangeable.',
  },

  'phys.acceleration': {
    title: 'Change in velocity over time',
    layout: 'flow',
    nodes: [
      'Initial velocity: 0 m/s',
      'Final velocity: 6 m/s',
      'Elapsed time: 2 seconds',
      'Average acceleration: 3 m/s²',
    ],
    explanation:
      'Average acceleration equals the change in velocity divided by elapsed time. Constant velocity means zero acceleration.',
  },

  'phys.forces': {
    title: 'Newton’s second law',
    layout: 'comparison',
    nodes: ['Net force: 6 N', 'Object mass: 2 kg', 'Acceleration: F / m', 'Result: 3 m/s²'],
    explanation:
      'Net force determines acceleration. Balanced forces permit either rest or constant velocity.',
  },

  'phys.energy': {
    title: 'Energy transformation during free fall',
    layout: 'flow',
    nodes: [
      'Elevated ball: gravitational potential energy',
      'Falling ball: potential energy decreases',
      'Kinetic energy increases',
      'Total mechanical energy conserved without losses',
    ],
    explanation:
      'Energy changes form rather than disappearing. When air resistance acts, some mechanical energy becomes thermal energy.',
  },

  'phys.momentum': {
    title: 'Mass, velocity and momentum',
    layout: 'comparison',
    nodes: [
      'Mass: 2 kg',
      'Velocity: 3 m/s east',
      'Momentum = mass × velocity',
      'Momentum: 6 kg·m/s east',
    ],
    explanation: 'Momentum depends on both mass and velocity and includes direction.',
  },

  'phys.waves': {
    title: 'Wave propagation',
    layout: 'flow',
    nodes: [
      'Oscillating source',
      'Disturbance propagates',
      'Energy travels through the medium',
      'Particles oscillate around equilibrium',
    ],
    explanation:
      'Mechanical waves transfer energy without requiring net transport of matter. Sound requires a material medium.',
  },

  'phys.electricity': {
    title: 'Voltage, resistance and current',
    layout: 'comparison',
    nodes: [
      'Potential difference: 6 V',
      'Resistance: 3 ohms',
      'Current = voltage / resistance',
      'Current: 2 A',
    ],
    explanation:
      'Ohm’s law relates voltage, current and resistance for an ohmic resistor under constant physical conditions.',
  },

  'phys.thermal': {
    title: 'Thermal energy transfer',
    layout: 'flow',
    nodes: [
      'Hot object',
      'Temperature difference',
      'Net thermal energy transfer to cooler surroundings',
      'Thermal equilibrium approached',
    ],
    explanation:
      'Heat is energy transferred because of a temperature difference. Temperature describes a thermal state.',
  },

  'chem.atoms': {
    title: 'Structure of a neutral carbon atom',
    layout: 'comparison',
    nodes: [
      'Nucleus: 6 protons',
      'Carbon-12 nucleus: 6 neutrons',
      'Electron cloud: 6 electrons',
      'Net electric charge: zero',
    ],
    explanation:
      'Proton count identifies the element. Electrons occupy regions around the nucleus rather than residing inside it.',
  },

  'chem.periodic': {
    title: 'Ordering elements by atomic number',
    layout: 'flow',
    nodes: [
      'Carbon: atomic number 6',
      'Nitrogen: atomic number 7',
      'Oxygen: atomic number 8',
      'Fluorine: atomic number 9',
    ],
    explanation:
      'The periodic table orders elements by increasing proton count. Groups help identify recurring chemical properties.',
  },

  'chem.bonding': {
    title: 'Ionic and covalent bonding',
    layout: 'comparison',
    nodes: [
      'Ionic: attraction between oppositely charged ions',
      'Example: sodium chloride',
      'Covalent: shared electron pairs',
      'Example: hydrogen molecule',
    ],
    explanation:
      'Ionic bonding involves electrostatic attraction between ions, whereas covalent bonding involves shared electron density.',
  },

  'chem.reactions': {
    title: 'Conservation of atoms in reactions',
    layout: 'flow',
    nodes: [
      'Reactants: 2H₂ + O₂',
      'Chemical bonds rearrange',
      'Products: 2H₂O',
      'Four hydrogen and two oxygen atoms conserved',
    ],
    explanation:
      'Balanced chemical equations preserve the number of atoms of every element. Ordinary chemical reactions rearrange atoms.',
  },

  'chem.moles': {
    title: 'Connecting mass and particle count',
    layout: 'flow',
    nodes: [
      'Mass in grams',
      'Divide by molar mass in g/mol',
      'Amount of substance in moles',
      'Multiply by Avogadro’s constant',
      'Number of specified particles',
    ],
    explanation:
      'One mole contains exactly 6.02214076 × 10²³ specified entities. Different substances have different molar masses.',
  },

  'chem.solutions': {
    title: 'Formation of a solution',
    layout: 'flow',
    nodes: [
      'Solute: sodium chloride',
      'Solvent: water',
      'Dissolved ions distribute throughout water',
      'Homogeneous solution',
    ],
    explanation:
      'A solution contains a solute distributed uniformly within a solvent. Concentration measures the amount of solute relative to solution volume or another specified quantity.',
  },

  'chem.acids': {
    title: 'Proton transfer between acid and base',
    layout: 'flow',
    nodes: [
      'Acid: HCl',
      'Base: H₂O',
      'Proton transferred from HCl to H₂O',
      'Products: H₃O⁺ and Cl⁻',
    ],
    explanation: 'In the Brønsted–Lowry model, acids donate protons and bases accept protons.',
  },

  'chem.rates': {
    title: 'Catalysed and uncatalysed reactions',
    layout: 'comparison',
    nodes: [
      'Uncatalysed pathway: higher activation energy',
      'Catalysed pathway: lower activation energy',
      'Same overall reactants and products',
      'Catalyst regenerated in the overall process',
    ],
    explanation:
      'A catalyst provides an alternative reaction pathway with lower activation energy without changing the overall equilibrium constant.',
  },

  'bio.cells': {
    title: 'Prokaryotic and eukaryotic cells',
    layout: 'comparison',
    nodes: [
      'Prokaryote: no membrane-bound nucleus',
      'Eukaryote: membrane-bound nucleus',
      'Both contain genetic material',
      'Both contain membrane, cytoplasm and ribosomes',
    ],
    explanation:
      'Cells are fundamental units of life. Bacteria are prokaryotic, while animal and plant cells are eukaryotic.',
  },

  'bio.membranes': {
    title: 'Selective membrane transport',
    layout: 'comparison',
    nodes: [
      'Simple diffusion: down concentration gradient',
      'Facilitated diffusion: membrane proteins',
      'Active transport: requires energy',
      'Selective membrane regulates movement',
    ],
    explanation:
      'Different substances cross cell membranes through different mechanisms. Oxygen can diffuse directly through the lipid bilayer.',
  },

  'bio.metabolism': {
    title: 'Metabolic pathways',
    layout: 'comparison',
    nodes: [
      'Catabolism: breaks molecules down',
      'Energy transferred into usable forms',
      'Anabolism: builds larger molecules',
      'Energy consumed in biosynthesis',
    ],
    explanation:
      'Metabolism includes all chemical reactions in an organism, including energy-releasing and energy-requiring pathways.',
  },

  'bio.dna': {
    title: 'From genetic information to functional products',
    layout: 'flow',
    nodes: [
      'DNA nucleotide sequence',
      'Gene transcribed into RNA',
      'Protein-coding RNA may be translated',
      'Functional RNA or protein product',
    ],
    explanation:
      'DNA stores hereditary information in nucleotide sequences. Some genes produce functional RNA rather than proteins.',
  },

  'bio.inheritance': {
    title: 'Inheritance of alleles',
    layout: 'comparison',
    nodes: [
      'Parent 1 genotype: Aa',
      'Parent 2 genotype: Aa',
      'Possible offspring: AA, Aa, Aa, aa',
      'Expected genotype ratio: 1:2:1',
    ],
    explanation:
      'For a simple autosomal locus under Mendelian inheritance, an offspring receives one allele from each parent. Dominance does not imply population frequency.',
  },

  'bio.evolution': {
    title: 'Natural selection across generations',
    layout: 'flow',
    nodes: [
      'Inherited variation within a population',
      'Environmental selection pressure',
      'Different reproductive success',
      'Inherited trait frequencies change over generations',
    ],
    explanation:
      'Populations evolve across generations. Individual organisms do not acquire inherited adaptations simply because they need them.',
  },

  'bio.ecology': {
    title: 'Interactions within an ecosystem',
    layout: 'comparison',
    nodes: [
      'Biotic: plants and animals',
      'Abiotic: water, sunlight and temperature',
      'Energy transfer through feeding relationships',
      'Nutrients cycle through the ecosystem',
    ],
    explanation:
      'Ecosystems contain living organisms and nonliving environmental factors that interact with one another.',
  },

  'bio.homeostasis': {
    title: 'Negative feedback in temperature regulation',
    layout: 'flow',
    nodes: [
      'Body temperature rises',
      'Temperature regulation mechanisms activated',
      'Sweating and evaporative cooling',
      'Temperature moves toward functional range',
      'Cooling response decreases',
    ],
    explanation:
      'Negative feedback counteracts disturbances and maintains internal conditions within functional ranges rather than at perfectly constant values.',
  },
}

Object.assign(conceptDiagrams, scienceDiagrams)

const remainingDiagrams: Record<string, ConceptDiagramData> = {
  'ai.basics': {
    title: 'Artificial intelligence workflow',
    layout: 'flow',
    nodes: ['Input data', 'AI system', 'Inference or decision', 'Human evaluation'],
    explanation:
      'AI systems perform tasks such as prediction, recognition and reasoning without necessarily possessing human understanding.',
  },
  'ai.rules': {
    title: 'Rule-based decision system',
    layout: 'flow',
    nodes: ['Input facts', 'Evaluate conditions', 'Apply matching rules', 'Produce decision'],
    explanation:
      'Rule-based systems follow explicitly defined logic rather than learning patterns from examples.',
  },
  'ai.learning': {
    title: 'Learning from examples',
    layout: 'flow',
    nodes: ['Training examples', 'Learning algorithm', 'Trained model', 'Prediction on new data'],
    explanation:
      'Machine learning identifies patterns in data that may generalize to previously unseen examples.',
  },
  'ai.search': {
    title: 'Searching possible solutions',
    layout: 'flow',
    nodes: [
      'Initial state',
      'Generate possible actions',
      'Evaluate candidate states',
      'Select solution',
    ],
    explanation:
      'Search algorithms explore possible states to find a solution under defined constraints.',
  },
  'ai.nlp': {
    title: 'Natural language processing',
    layout: 'flow',
    nodes: [
      'Human language',
      'Text representation',
      'Language model or rules',
      'Language-related output',
    ],
    explanation:
      'NLP enables computers to process and generate language, although outputs may contain errors.',
  },
  'ai.vision': {
    title: 'Computer vision pipeline',
    layout: 'flow',
    nodes: [
      'Image input',
      'Image representation',
      'Pattern recognition',
      'Classification or detection',
    ],
    explanation: 'Computer vision extracts information from images and video.',
  },
  'ai.generative': {
    title: 'Generative AI workflow',
    layout: 'flow',
    nodes: [
      'User prompt',
      'Trained generative model',
      'Generated content',
      'Accuracy and safety review',
    ],
    explanation:
      'Generative models produce new content based on learned patterns rather than guaranteeing factual accuracy.',
  },
  'ai.responsibility': {
    title: 'Responsible AI lifecycle',
    layout: 'flow',
    nodes: [
      'Assess intended use',
      'Evaluate bias and privacy',
      'Test reliability',
      'Monitor and maintain oversight',
    ],
    explanation:
      'Responsible AI requires ongoing evaluation of fairness, privacy, safety and human accountability.',
  },
  'ml.features': {
    title: 'Features and target variables',
    layout: 'comparison',
    nodes: [
      'Feature: house size',
      'Feature: number of rooms',
      'Target: house price',
      'Model learns relationships',
    ],
    explanation:
      'Features are model inputs. A target is the outcome a supervised model attempts to predict.',
  },
  'ml.supervised': {
    title: 'Supervised learning',
    layout: 'flow',
    nodes: ['Labeled training examples', 'Model training', 'Unseen input', 'Predicted target'],
    explanation: 'Supervised learning uses examples containing known target values.',
  },
  'ml.unsupervised': {
    title: 'Unsupervised learning',
    layout: 'flow',
    nodes: [
      'Unlabeled observations',
      'Represent similarities',
      'Discover patterns',
      'Interpret resulting groups',
    ],
    explanation: 'Unsupervised learning discovers structure without requiring target labels.',
  },
  'ml.regression': {
    title: 'Predicting numerical values',
    layout: 'comparison',
    nodes: [
      'Input: house size',
      'Input: location features',
      'Regression model',
      'Output: estimated price',
    ],
    explanation: 'Regression predicts numerical quantities rather than discrete class labels.',
  },
  'ml.classification': {
    title: 'Predicting categories',
    layout: 'flow',
    nodes: [
      'Input: email features',
      'Classification model',
      'Predicted class',
      'Spam or legitimate',
    ],
    explanation: 'Classification assigns inputs to categories using learned patterns.',
  },
  'ml.validation': {
    title: 'Independent model evaluation',
    layout: 'flow',
    nodes: [
      'Training dataset',
      'Fit model',
      'Validation dataset',
      'Final evaluation on held-out test data',
    ],
    explanation:
      'Separating training, validation and test data helps estimate generalization and avoid misleading performance.',
  },
  'ml.overfitting': {
    title: 'Underfitting and overfitting',
    layout: 'comparison',
    nodes: [
      'Underfitting: poor training and test performance',
      'Overfitting: strong training but weak test performance',
      'Good generalization: useful unseen-data performance',
    ],
    explanation:
      'Overfitting occurs when a model learns training-specific patterns that do not generalize well.',
  },
  'ml.metrics': {
    title: 'Classification evaluation metrics',
    layout: 'comparison',
    nodes: [
      'Accuracy: fraction correctly classified',
      'Precision: correct predicted positives',
      'Recall: detected actual positives',
      'F1: harmonic mean of precision and recall',
    ],
    explanation:
      'Different metrics reveal different types of prediction errors, especially when classes are imbalanced.',
  },
  'sec.cia': {
    title: 'Confidentiality integrity and availability',
    layout: 'comparison',
    nodes: [
      'Confidentiality: prevent unauthorized disclosure',
      'Integrity: protect against unauthorized modification',
      'Availability: maintain authorized access',
    ],
    explanation: 'The CIA triad describes three foundational objectives of information security.',
  },
  'sec.risks': {
    title: 'Security risk assessment',
    layout: 'flow',
    nodes: [
      'Identify assets',
      'Identify threats and vulnerabilities',
      'Estimate likelihood and impact',
      'Select risk treatment',
    ],
    explanation: 'Security risk depends on potential harm and the likelihood of relevant events.',
  },
  'sec.auth': {
    title: 'Authentication workflow',
    layout: 'flow',
    nodes: [
      'Claim identity',
      'Present authentication evidence',
      'Verify evidence',
      'Accept or reject identity claim',
    ],
    explanation: 'Authentication verifies an identity claim and is distinct from authorization.',
  },
  'sec.access': {
    title: 'Authorization and least privilege',
    layout: 'flow',
    nodes: [
      'Authenticated identity',
      'Evaluate access policy',
      'Check requested permission',
      'Allow or deny access',
    ],
    explanation: 'Least privilege grants only the permissions needed for an authorized task.',
  },
  'sec.crypto': {
    title: 'Encryption and decryption',
    layout: 'flow',
    nodes: ['Plaintext', 'Encryption with appropriate key', 'Ciphertext', 'Authorized decryption'],
    explanation:
      'Encryption protects confidentiality when suitable algorithms and key management are used.',
  },
  'sec.hashing': {
    title: 'Cryptographic hashing',
    layout: 'flow',
    nodes: [
      'Input data',
      'Cryptographic hash function',
      'Fixed-length digest',
      'Compare with trusted digest',
    ],
    explanation:
      'Hashing is designed to be one-way and can help verify integrity against a trusted reference.',
  },
  'sec.patching': {
    title: 'Secure patch management',
    layout: 'flow',
    nodes: [
      'Identify affected software',
      'Assess update priority',
      'Test and deploy update',
      'Verify installation',
    ],
    explanation:
      'Patching addresses known software defects and vulnerabilities while managing operational risk.',
  },
  'sec.incident': {
    title: 'Incident response lifecycle',
    layout: 'flow',
    nodes: ['Detect and analyze', 'Contain incident', 'Eradicate cause', 'Recover and improve'],
    explanation:
      'Incident response reduces harm, restores operations and captures lessons for future prevention.',
  },
  'nsec.boundaries': {
    title: 'Network trust boundaries',
    layout: 'stack',
    nodes: [
      'External network',
      'Controlled network boundary',
      'Internal network',
      'Protected resources',
    ],
    explanation:
      'Trust boundaries separate environments with different security assumptions and require explicit access controls.',
  },
  'nsec.firewalls': {
    title: 'Firewall traffic evaluation',
    layout: 'flow',
    nodes: [
      'Incoming or outgoing traffic',
      'Inspect relevant attributes',
      'Evaluate firewall policy',
      'Allow or block',
    ],
    explanation:
      'Firewalls enforce network traffic rules but do not eliminate every security threat.',
  },
  'nsec.segmentation': {
    title: 'Network segmentation',
    layout: 'comparison',
    nodes: [
      'User network segment',
      'Application network segment',
      'Database network segment',
      'Controlled inter-segment access',
    ],
    explanation:
      'Segmentation restricts unnecessary communication and can reduce the spread of compromise.',
  },
  'nsec.tls': {
    title: 'Protected communication with TLS',
    layout: 'flow',
    nodes: [
      'Client initiates connection',
      'Authenticate server and establish keys',
      'Encrypted authenticated channel',
      'Protected application data',
    ],
    explanation:
      'TLS protects data in transit and typically authenticates the server through certificates.',
  },
  'nsec.vpn': {
    title: 'Virtual private network tunnel',
    layout: 'flow',
    nodes: [
      'Authorized client',
      'Encrypted tunnel over untrusted network',
      'VPN gateway',
      'Permitted destination',
    ],
    explanation:
      'A VPN protects traffic within its tunnel but does not automatically secure endpoint devices.',
  },
  'nsec.monitoring': {
    title: 'Network security monitoring',
    layout: 'flow',
    nodes: [
      'Collect network telemetry',
      'Normalize and correlate events',
      'Identify suspicious patterns',
      'Investigate alerts',
    ],
    explanation:
      'Monitoring provides visibility into network behavior and supports security investigations.',
  },
  'nsec.ids': {
    title: 'Intrusion detection workflow',
    layout: 'flow',
    nodes: [
      'Observe network or host activity',
      'Analyze signatures or anomalies',
      'Generate alert',
      'Analyst investigates',
    ],
    explanation:
      'An IDS detects potentially suspicious activity. Detection does not necessarily mean automatic prevention.',
  },
  'nsec.response': {
    title: 'Network incident containment',
    layout: 'flow',
    nodes: [
      'Validate suspicious activity',
      'Identify affected assets',
      'Apply authorized containment',
      'Restore and monitor',
    ],
    explanation:
      'Containment limits incident impact while preserving evidence and supporting safe recovery.',
  },
  'cloud.models': {
    title: 'Cloud service responsibility models',
    layout: 'comparison',
    nodes: [
      'IaaS: virtual infrastructure',
      'PaaS: managed application platform',
      'SaaS: managed application',
      'Responsibilities vary by service',
    ],
    explanation:
      'Cloud service models differ in how operational responsibilities are divided between provider and customer.',
  },
  'cloud.compute': {
    title: 'Cloud computing resources',
    layout: 'flow',
    nodes: [
      'Application workload',
      'Provision compute resources',
      'Execute workload',
      'Monitor resource usage',
    ],
    explanation:
      'Cloud compute provides processing resources such as virtual machines, containers and managed execution services.',
  },
  'cloud.storage': {
    title: 'Cloud storage models',
    layout: 'comparison',
    nodes: [
      'Object storage: objects and metadata',
      'Block storage: addressable blocks',
      'File storage: shared filesystem',
    ],
    explanation: 'Storage models support different access patterns and application requirements.',
  },
  'cloud.network': {
    title: 'Virtual cloud networking',
    layout: 'stack',
    nodes: ['Virtual network', 'Subnets', 'Routing and security policies', 'Connected workloads'],
    explanation:
      'Cloud networks provide logical connectivity and traffic controls for deployed resources.',
  },
  'cloud.iam': {
    title: 'Cloud identity and access management',
    layout: 'flow',
    nodes: [
      'Identity or workload',
      'Request resource action',
      'Evaluate IAM policy',
      'Allow or deny',
    ],
    explanation: 'IAM controls who or what can perform actions on cloud resources.',
  },
  'cloud.scaling': {
    title: 'Vertical and horizontal scaling',
    layout: 'comparison',
    nodes: [
      'Vertical: increase resources per instance',
      'Horizontal: add more instances',
      'Load balancing distributes requests',
    ],
    explanation: 'Scaling adjusts available capacity to meet workload demand.',
  },
  'cloud.resilience': {
    title: 'Resilient cloud architecture',
    layout: 'flow',
    nodes: [
      'Distribute workloads',
      'Detect component failure',
      'Fail over or recover',
      'Verify service health',
    ],
    explanation: 'Resilience helps systems continue or recover service when components fail.',
  },
  'cloud.cost': {
    title: 'Cloud cost management',
    layout: 'flow',
    nodes: [
      'Measure resource usage',
      'Identify cost drivers',
      'Optimize resource allocation',
      'Monitor spending',
    ],
    explanation:
      'Cloud costs depend on service pricing and usage, so continuous monitoring supports efficient operation.',
  },
  'docker.images': {
    title: 'Container image layers',
    layout: 'stack',
    nodes: ['Base image', 'Runtime dependencies', 'Application files', 'Image configuration'],
    explanation:
      'A container image packages filesystem layers and configuration used to create containers.',
  },
  'docker.containers': {
    title: 'Image to running container',
    layout: 'flow',
    nodes: [
      'Container image',
      'Create container',
      'Start isolated process',
      'Manage container lifecycle',
    ],
    explanation:
      'A container runs isolated processes while sharing the host operating system kernel.',
  },
  'docker.dockerfile': {
    title: 'Dockerfile build process',
    layout: 'flow',
    nodes: [
      'Select base image',
      'Install dependencies',
      'Copy application files',
      'Build configured image',
    ],
    explanation: 'A Dockerfile defines instructions for constructing a container image.',
  },
  'docker.volumes': {
    title: 'Persistent container storage',
    layout: 'comparison',
    nodes: [
      'Container writable layer',
      'Mounted persistent volume',
      'Container replacement',
      'Volume data retained',
    ],
    explanation:
      'Volumes separate persistent application data from an individual container lifecycle.',
  },
  'docker.networking': {
    title: 'Container networking',
    layout: 'flow',
    nodes: [
      'Application container',
      'Container network',
      'Destination service',
      'Controlled external access',
    ],
    explanation:
      'Container networks enable communication between services and can expose selected ports to the host.',
  },
  'docker.compose': {
    title: 'Multi-container application',
    layout: 'stack',
    nodes: [
      'Compose configuration',
      'Application service',
      'Database service',
      'Shared networks and volumes',
    ],
    explanation:
      'Docker Compose defines and manages related services as a multi-container application.',
  },
  'docker.registry': {
    title: 'Container image distribution',
    layout: 'flow',
    nodes: ['Build image', 'Tag image', 'Push to registry', 'Pull and verify image'],
    explanation:
      'Registries store and distribute container images. Tags may change, while digests identify image content.',
  },
  'docker.security': {
    title: 'Container security controls',
    layout: 'comparison',
    nodes: [
      'Trusted minimal images',
      'Non-root execution',
      'Restricted capabilities',
      'Image scanning and updates',
    ],
    explanation:
      'Container security requires controls across image construction, distribution and runtime.',
  },
  'cicd.versioning': {
    title: 'Version-controlled development',
    layout: 'flow',
    nodes: ['Modify source files', 'Review changes', 'Create commit', 'Share through repository'],
    explanation: 'Version control records changes and supports reproducible collaboration.',
  },
  'cicd.ci': {
    title: 'Continuous integration pipeline',
    layout: 'flow',
    nodes: ['Code change', 'Automated build', 'Automated checks', 'Integration feedback'],
    explanation: 'Continuous integration frequently validates changes against the shared codebase.',
  },
  'cicd.builds': {
    title: 'Reproducible software build',
    layout: 'flow',
    nodes: ['Versioned source', 'Resolved dependencies', 'Build process', 'Versioned output'],
    explanation: 'Builds transform source and dependencies into executable or deployable software.',
  },
  'cicd.tests': {
    title: 'Automated test layers',
    layout: 'stack',
    nodes: ['Unit tests', 'Integration tests', 'End-to-end tests', 'Release quality checks'],
    explanation:
      'Different test layers verify individual components, interactions and complete workflows.',
  },
  'cicd.artifacts': {
    title: 'Build artifact lifecycle',
    layout: 'flow',
    nodes: [
      'Successful build',
      'Package output',
      'Store versioned artifact',
      'Retrieve for deployment',
    ],
    explanation:
      'Artifacts are build outputs that can be stored, verified and reused across environments.',
  },
  'cicd.delivery': {
    title: 'Continuous delivery',
    layout: 'flow',
    nodes: [
      'Integrated changes',
      'Automated verification',
      'Deployable release artifact',
      'Authorized production release',
    ],
    explanation:
      'Continuous delivery keeps software ready for release, while production deployment may require approval.',
  },
  'cicd.deployment': {
    title: 'Continuous deployment',
    layout: 'flow',
    nodes: [
      'Validated change',
      'Automated release policy',
      'Production deployment',
      'Health monitoring',
    ],
    explanation:
      'Continuous deployment automatically releases qualifying changes to production after required checks.',
  },
  'cicd.rollback': {
    title: 'Deployment recovery',
    layout: 'flow',
    nodes: [
      'Detect unhealthy release',
      'Select known-good version',
      'Restore service',
      'Verify recovery',
    ],
    explanation:
      'Rollback restores a previous compatible version when appropriate, although data migrations may require additional recovery steps.',
  },
  'econ.scarcity': {
    title: 'Scarcity and resource allocation',
    layout: 'flow',
    nodes: ['Limited resources', 'Competing needs', 'Choose allocation', 'Trade-offs arise'],
    explanation: 'Scarcity exists because available resources cannot satisfy every possible use.',
  },
  'econ.opportunity': {
    title: 'Opportunity cost of a decision',
    layout: 'comparison',
    nodes: [
      'Available choice A',
      'Available choice B',
      'Select one alternative',
      'Value of best forgone alternative',
    ],
    explanation:
      'Opportunity cost is the value of the next-best alternative sacrificed by a choice.',
  },
  'econ.demand': {
    title: 'Price and quantity demanded',
    layout: 'comparison',
    nodes: [
      'Higher price: generally lower quantity demanded',
      'Lower price: generally higher quantity demanded',
      'Other demand factors held constant',
    ],
    explanation:
      'The law of demand describes an inverse price-quantity relationship under otherwise unchanged conditions.',
  },
  'econ.supply': {
    title: 'Price and quantity supplied',
    layout: 'comparison',
    nodes: [
      'Higher price: generally higher quantity supplied',
      'Lower price: generally lower quantity supplied',
      'Other supply factors held constant',
    ],
    explanation:
      'The law of supply describes how producers generally offer more at higher prices under unchanged conditions.',
  },
  'econ.equilibrium': {
    title: 'Market equilibrium',
    layout: 'comparison',
    nodes: [
      'Demand: buyers\u0027 willingness to purchase',
      'Supply: sellers\u0027 willingness to sell',
      'Equilibrium: quantity demanded equals quantity supplied',
    ],
    explanation:
      'Market equilibrium occurs where supply and demand quantities are equal at a particular price.',
  },
  'econ.elasticity': {
    title: 'Responsiveness to price changes',
    layout: 'comparison',
    nodes: [
      'Price changes by a percentage',
      'Quantity demanded changes by a percentage',
      'Elasticity compares relative changes',
    ],
    explanation:
      'Price elasticity of demand measures how responsive quantity demanded is to changes in price.',
  },
  'econ.inflation': {
    title: 'Changes in the general price level',
    layout: 'flow',
    nodes: [
      'Measure representative basket prices',
      'Compare price index over time',
      'Calculate percentage change',
      'Interpret purchasing power',
    ],
    explanation:
      'Inflation is a sustained increase in the general price level rather than an increase in one isolated price.',
  },
  'econ.gdp': {
    title: 'Measuring domestic production',
    layout: 'comparison',
    nodes: ['Household consumption', 'Investment', 'Government purchases', 'Net exports'],
    explanation:
      'GDP measures the value of final goods and services produced within an economy over a specified period.',
  },
  'biz.value': {
    title: 'Customer value creation',
    layout: 'flow',
    nodes: [
      'Identify customer need',
      'Develop useful offering',
      'Deliver customer benefit',
      'Collect feedback',
    ],
    explanation: 'A value proposition explains why a customer should choose an offering.',
  },
  'biz.market': {
    title: 'Understanding a target market',
    layout: 'flow',
    nodes: [
      'Identify potential customers',
      'Research needs and alternatives',
      'Select target segment',
      'Validate demand',
    ],
    explanation:
      'Market research helps businesses understand customers, competitors and potential opportunities.',
  },
  'biz.model': {
    title: 'Business model architecture',
    layout: 'comparison',
    nodes: [
      'Customer segments',
      'Value proposition',
      'Delivery channels',
      'Revenue and cost structure',
    ],
    explanation:
      'A business model explains how an organization creates, delivers and captures value.',
  },
  'biz.revenue': {
    title: 'Business revenue generation',
    layout: 'flow',
    nodes: [
      'Offer product or service',
      'Complete customer transaction',
      'Recognize earned revenue',
      'Track sales performance',
    ],
    explanation:
      'Revenue represents income earned from business activities and is distinct from profit or cash receipts.',
  },
  'biz.costs': {
    title: 'Fixed and variable costs',
    layout: 'comparison',
    nodes: [
      'Fixed costs: relatively stable within relevant range',
      'Variable costs: change with activity',
      'Total cost: fixed plus variable costs',
    ],
    explanation:
      'Understanding cost behavior supports pricing, budgeting and operational decisions.',
  },
  'biz.profit': {
    title: 'Revenue costs and profit',
    layout: 'flow',
    nodes: ['Revenue: 1000', 'Total costs: 700', 'Revenue minus costs', 'Profit: 300'],
    explanation: 'Profit is the excess of revenue over relevant expenses for a specified period.',
  },
  'biz.cashflow': {
    title: 'Cash movement through a business',
    layout: 'flow',
    nodes: ['Opening cash balance', 'Cash inflows', 'Cash outflows', 'Closing cash balance'],
    explanation:
      'Cash flow tracks actual cash movement and can differ substantially from accounting profit.',
  },
  'biz.operations': {
    title: 'Business operations workflow',
    layout: 'flow',
    nodes: [
      'Inputs and resources',
      'Operational processes',
      'Products or services',
      'Quality and performance feedback',
    ],
    explanation:
      'Operations transform resources into outputs while managing quality, efficiency and reliability.',
  },
}

Object.assign(conceptDiagrams, remainingDiagrams)
