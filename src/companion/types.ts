import type { ErrorTagId, LabSnapshot, StudentTier } from '../platform/schema'

export type CompanionSource = {
  id: string
  locator: string
  title?: string
  kind?: 'card' | 'catalog' | 'note'
  lessonId?: string
  excerpt: string
}

export type CompanionContext = {
  lessonId?: string
  lessonTitle?: string
  tier: StudentTier
  lastWrongTag?: ErrorTagId
  quizUnanswered?: boolean
  labSnapshot?: LabSnapshot
}

export type CompanionTurn = {
  role: 'user' | 'assistant'
  content: string
  sources?: CompanionSource[]
}

export type CompanionStatus = {
  configured: boolean
  online: boolean
  model?: string | null
  knowledgeCards?: number
}

export type ExternalNote = {
  title: string
  content: string
}

export type FlashcardItem = {
  front: string
  back: string
  citation?: string
}

export type StudioQuizItem = {
  question: string
  options: string[]
  answerIndex: number
  explanation: string
  citation?: string
}

export type MindNode = {
  label: string
  detail?: string
  children?: MindNode[]
}

export type StudioResult =
  | { kind: 'flashcards'; data: { cards: FlashcardItem[] }; sources: CompanionSource[] }
  | { kind: 'quiz'; data: { questions: StudioQuizItem[] }; sources: CompanionSource[] }
  | { kind: 'mindmap'; data: { root: MindNode }; sources: CompanionSource[] }
