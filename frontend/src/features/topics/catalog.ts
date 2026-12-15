import {
  Monitor,
  Code2,
  Calculator,
  FlaskConical,
  Brain,
  ShieldCheck,
  Cloud,
  ChartNoAxesCombined,
} from 'lucide-react'

import { resolveCurriculumTopic } from '../learning-library/curriculum'

export type Subject = {
  id: string
  title: string
  description: string
  status: 'available' | 'planned'
  curriculumId?: string
}

type SubjectSeed = [string, string, string]

function curriculumSubjects(subjects: SubjectSeed[]): Subject[] {
  return subjects.map(([id, title, description]) => {
    const curriculumId = resolveCurriculumTopic(id)

    return {
      id,
      title,
      description,
      status: curriculumId ? 'available' : 'planned',
      curriculumId,
    }
  })
}

export const domains = [
  {
    id: 'computing',
    title: 'IT & Computing',
    icon: Monitor,
    color: 'lavender',
    subjects: [
      {
        id: 'linux',
        title: 'Linux fundamentals',
        description: 'Operating systems, files, permissions and processes.',
        status: 'available',
        curriculumId: 'linux-fundamentals',
      },
      {
        id: 'networking',
        title: 'Networking fundamentals',
        description: 'Connectivity, protocols and network communication.',
        status: 'available',
        curriculumId: 'networking-fundamentals',
      },
    ] satisfies Subject[],
  },
  {
    id: 'computer-science',
    title: 'Computer Science',
    icon: Code2,
    color: 'sage',
    subjects: curriculumSubjects([
      ['programming', 'Programming', 'Variables, logic, functions and problem solving.'],
      ['data-structures', 'Data Structures', 'Arrays, lists, trees and graphs.'],
      ['algorithms', 'Algorithms', 'Searching, sorting and computational efficiency.'],
    ]),
  },
  {
    id: 'mathematics',
    title: 'Mathematics',
    icon: Calculator,
    color: 'honey',
    subjects: curriculumSubjects([
      ['algebra', 'Algebra', 'Expressions, equations and mathematical relationships.'],
      ['geometry', 'Geometry', 'Shapes, measurements and spatial reasoning.'],
      ['statistics', 'Statistics', 'Probability, distributions and data interpretation.'],
    ]),
  },
  {
    id: 'natural-sciences',
    title: 'Natural Sciences',
    icon: FlaskConical,
    color: 'peach',
    subjects: curriculumSubjects([
      ['physics', 'Physics', 'Motion, forces, energy and physical systems.'],
      ['chemistry', 'Chemistry', 'Atoms, molecules and chemical reactions.'],
      ['biology', 'Biology', 'Cells, organisms and living systems.'],
    ]),
  },
  {
    id: 'artificial-intelligence',
    title: 'Artificial Intelligence',
    icon: Brain,
    color: 'lavender',
    subjects: curriculumSubjects([
      ['ai-fundamentals', 'AI Fundamentals', 'Intelligent systems and core AI concepts.'],
      ['machine-learning', 'Machine Learning', 'Models, training, prediction and evaluation.'],
    ]),
  },
  {
    id: 'cybersecurity',
    title: 'Cybersecurity',
    icon: ShieldCheck,
    color: 'sage',
    subjects: curriculumSubjects([
      ['security-fundamentals', 'Security Fundamentals', 'Threats, risk and defensive principles.'],
      ['network-security', 'Network Security', 'Network protection and secure communication.'],
    ]),
  },
  {
    id: 'cloud-devops',
    title: 'Cloud & DevOps',
    icon: Cloud,
    color: 'blue',
    subjects: curriculumSubjects([
      ['cloud-computing', 'Cloud Computing', 'Cloud infrastructure and service models.'],
      ['docker', 'Docker', 'Containers, images and application isolation.'],
      ['cicd', 'CI/CD', 'Automated testing, integration and delivery.'],
    ]),
  },
  {
    id: 'business',
    title: 'Business',
    icon: ChartNoAxesCombined,
    color: 'honey',
    subjects: curriculumSubjects([
      ['economics', 'Economics', 'Markets, resources, supply and demand.'],
      ['business-fundamentals', 'Business Fundamentals', 'Organizations, operations and strategy.'],
    ]),
  },
]

export const subjects: Subject[] = domains.flatMap((domain) => domain.subjects)

export function searchDomains(query: string, domainId = 'all') {
  const normalized = query.trim().toLowerCase()

  return domains
    .filter((domain) => domainId === 'all' || domain.id === domainId)
    .map((domain) => ({
      ...domain,
      subjects: domain.subjects.filter((subject) =>
        [domain.title, subject.title, subject.description]
          .join(' ')
          .toLowerCase()
          .includes(normalized),
      ),
    }))
    .filter((domain) => domain.subjects.length > 0)
}
