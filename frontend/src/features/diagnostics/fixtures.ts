import type { Question } from '../../types/api'

const linuxQuestions: Question[] = [
  {
    id: 'preview-linux-1',
    concept_id: 'linux-filesystem',
    prompt: 'What is the purpose of the Linux root directory?',
    options: [
      'It is the starting point of the filesystem hierarchy.',
      'It stores only temporary files.',
      'It contains only user documents.',
      'It manages network connections.',
    ],
  },
  {
    id: 'preview-linux-2',
    concept_id: 'linux-permissions',
    prompt: 'What does execute permission allow on a regular file?',
    options: [
      'Renaming the file.',
      'Running the file as a program, when applicable.',
      'Changing its ownership.',
      'Reading its contents.',
    ],
  },
  {
    id: 'preview-linux-3',
    concept_id: 'linux-processes',
    prompt: 'What is a process in Linux?',
    options: [
      'A storage partition.',
      'A network address.',
      'An instance of a running program.',
      'A filesystem permission.',
    ],
  },
]

const networkingQuestions: Question[] = [
  {
    id: 'preview-network-1',
    concept_id: 'network-addressing',
    prompt: 'What is the primary purpose of an IP address?',
    options: [
      'To encrypt files.',
      'To identify a network interface for communication.',
      'To increase processor speed.',
      'To store passwords.',
    ],
  },
  {
    id: 'preview-network-2',
    concept_id: 'network-dns',
    prompt: 'What does DNS primarily do?',
    options: [
      'Compress network traffic.',
      'Assign filesystem permissions.',
      'Resolve domain names to network addresses.',
      'Encrypt every network connection.',
    ],
  },
  {
    id: 'preview-network-3',
    concept_id: 'network-transport',
    prompt: 'Which protocol provides reliable, ordered delivery of a byte stream?',
    options: ['UDP', 'ARP', 'ICMP', 'TCP'],
  },
]

export const diagnosticFixtures: Record<string, Question[]> = {
  linux: linuxQuestions,
  networking: networkingQuestions,
}
