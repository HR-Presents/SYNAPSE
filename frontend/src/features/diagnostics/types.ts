import type { Question } from '../../types/api'

export type Confidence = 'low' | 'medium' | 'high'

export interface DiagnosticAnswer {
  questionId: string
  selectedOption: number
  confidence: Confidence
}

export interface DiagnosticAssessmentProps {
  mode?: 'preview' | 'live'
  topicTitle: string
  questions: Question[]
  onComplete: (answers: DiagnosticAnswer[]) => void
  onExit: () => void
}
