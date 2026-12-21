import type { Question } from '../../types/api'
import type { AssessmentDraft } from './assessment-storage'

export type Confidence = 'low' | 'medium' | 'high'

export interface DiagnosticAnswer {
  questionId: string
  selectedOption: number
  confidence: Confidence
}

export interface DiagnosticAssessmentProps {
  mode?: 'preview' | 'live'
  savedDraft?: AssessmentDraft
  topicTitle: string
  questions: Question[]
  onComplete: (answers: DiagnosticAnswer[]) => void
  onExit: () => void
  onSaveStatus?: (saved: boolean) => void
}
