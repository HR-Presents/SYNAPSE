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
  intelligenceHealth: '/health/intelligence',

  misconceptions: (id: string) => `/misconceptions/${encodeURIComponent(id)}`,

  masteryStart: '/mastery/start',

  masteryAttempt: (sessionId: string, attemptId: string) =>
    `/mastery/${encodeURIComponent(sessionId)}/attempts/${encodeURIComponent(attemptId)}`,

  lessons: (topicId: string) => `/topics/${encodeURIComponent(topicId)}/lessons`,

  lesson: (topicId: string, conceptId: string) =>
    `/topics/${encodeURIComponent(topicId)}/lessons/${encodeURIComponent(conceptId)}`,

  masterySubmit: '/mastery/submit',

  progress: (id: string) => `/progress/${encodeURIComponent(id)}`,
} as const
