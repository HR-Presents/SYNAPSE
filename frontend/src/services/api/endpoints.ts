export const endpoints = {
  health: '/health',
  topics: '/topics',
  sessions: '/sessions',

  session: (id: string) => `/sessions/${encodeURIComponent(id)}`,

  diagnosticsStart: '/diagnostics/start',
  diagnosticsAnswer: '/diagnostics/answer',

  diagnosticsResults: (id: string) => `/diagnostics/${encodeURIComponent(id)}/results`,

  knowledgeGraph: (id: string) => `/knowledge-graph/${encodeURIComponent(id)}`,

  learningPath: (id: string) => `/learning-path/${encodeURIComponent(id)}`,

  tutorExplain: '/tutor/explain',
  masterySubmit: '/mastery/submit',

  progress: (id: string) => `/progress/${encodeURIComponent(id)}`,
} as const
