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
}
