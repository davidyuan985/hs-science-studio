export type SubjectId = 'math' | 'physics' | 'chemistry' | 'biology'

export type StudentTier = 'foundation' | 'consolidation' | 'challenge'

export type ErrorTagId =
  | 'conic.geometry'
  | 'conic.setup'
  | 'conic.discriminant'
  | 'conic.vietaChord'
  | 'conic.invariant'

export type ErrorTagMeta = {
  id: ErrorTagId
  subject: SubjectId
  label: string
  shortLabel: string
  description: string
  remedyLessonId: string
}

export type ExternalSource = {
  id: string
  title: string
  locator?: string
  content: string
}

export type KnowledgeExample = {
  prompt: string
  steps: string[]
  answer: string
  /** Optional structured check fields consumed by scripts/verify-conics.py */
  check?: {
    kind: string
    params: Record<string, number | string>
    expected: number | string
  }
}

export type KnowledgeCard = {
  id: string
  subject: SubjectId
  module: string
  lessonId: string
  title: string
  chapter: string
  stage: 0 | 1 | 2 | 3 | 4
  formulas: string[]
  intuition: string
  boundaries: string[]
  commonMistakes: string[]
  prerequisites: string[]
  errorTags: ErrorTagId[]
  example: KnowledgeExample
  labMode?: 'line-ellipse' | 'focus-eccentricity' | 'fixed-invariant'
  labPreset?: Record<string, number | string>
  externalSources?: ExternalSource[]
}

export type LabSnapshot = {
  mode: 'line-ellipse' | 'focus-eccentricity' | 'fixed-invariant'
  lessonId: string
  params: Record<string, number | string>
  summary: string
}

export type SubjectSpec = {
  id: SubjectId
  name: string
  shortName: string
  enabled: boolean
  statusText: string
  storageScope: { subject: SubjectId; course: string }
  description: string
  plannedModules: string[]
}
