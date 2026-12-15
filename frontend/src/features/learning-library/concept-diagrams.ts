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
