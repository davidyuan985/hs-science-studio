export type SubjectId = 'math' | 'physics' | 'chemistry' | 'biology'

export type StudentTier = 'foundation' | 'consolidation' | 'challenge'

export type KnowledgeLevel = 'L1' | 'L2' | 'L3'

export type ExamSourceType = 'gaokao' | 'mock' | 'adapted'

export type ErrorTagId =
  | 'conic.geometry'
  | 'conic.setup'
  | 'conic.discriminant'
  | 'conic.vietaChord'
  | 'conic.invariant'
  | 'sets.operation'
  | 'sets.inclusion'
  | 'sets.logic'
  | 'func.core'
  | 'deriv.analysis'
  | 'seq.method'
  | 'trig.transform'
  | 'solid.spatial'
  | 'prob.model'
  | 'vec.algebra'
  | 'phy.kinematics'
  | 'phy.dynamics'
  | 'phy.curvilinear'
  | 'phy.conservation'
  | 'phy.waves'
  | 'phy.electric'
  | 'phy.magnetic'
  | 'phy.thermoModern'
  | 'chem.structure'
  | 'chem.equilibrium'
  | 'chem.electrolyte'
  | 'chem.electrochem'
  | 'chem.organic'
  | 'chem.inorganic'
  | 'chem.experiment'
  | 'bio.cell'
  | 'bio.cellBasis'
  | 'bio.genetics'
  | 'bio.regulation'
  | 'bio.ecology'
  | 'bio.biotech'
  | 'bio.experiment'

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

/** 教材正文块：定义 / 定理 / 二级结论 / 反例辨析 / 运算法则 / 可视化实验室 / 典型例题 */
export type LessonSection =
  | { kind: 'definition'; title: string; body: string; formulas?: string[]; level?: KnowledgeLevel }
  | { kind: 'theorem'; title: string; condition?: string; conclusion: string; proof?: string; formulas?: string[]; level?: KnowledgeLevel }
  | { kind: 'corollary'; title: string; condition?: string; conclusion: string; proof?: string; formulas?: string[]; level?: KnowledgeLevel }
  | { kind: 'counterexample'; title: string; claim: string; flaw: string; example: string; level?: KnowledgeLevel }
  | { kind: 'rule'; title: string; steps: string[]; warning?: string; level?: KnowledgeLevel }
  | { kind: 'lab'; title: string; caption?: string; level?: KnowledgeLevel }
  | { kind: 'example'; title: string; prompt: string; steps: string[]; answer: string; level?: KnowledgeLevel }

/** 真题 / 模拟题练习项（统一带选项，允许随时查看解析） */
export type ExamItem = {
  id: string
  year: number
  region: string
  sourceType: ExamSourceType
  label: string
  level: KnowledgeLevel
  prompt: string
  options: string[]
  /** 正确选项索引数组；长度为 1 表示单选，大于 1 表示多选 */
  answer: number[]
  hint?: string
  steps: string[]
  conclusion: string
}

export type LabMode =
  | 'line-ellipse'
  | 'focus-eccentricity'
  | 'fixed-invariant'
  | 'math-deriv-tangent'
  | 'math-solid-proj'
  | 'phy-projectile'
  | 'phy-lorentz'
  | 'chem-equilibrium'
  | 'bio-punnett'
  | 'phy-mechanics-lab'
  | 'phy-circuit-lab'
  | 'chem-titration-prep'
  | 'chem-apparatus-tg'
  | 'bio-micro-chroma'
  | 'bio-electrophoresis'
  | 'phy-waves-optics'
  | 'phy-modern-meter'
  | 'chem-electrochem-lab'
  | 'chem-ksp-crystal'
  | 'bio-nerve-division'
  | 'bio-ecology-metab'
  | 'math-func-trig'
  | 'math-prob-stat'
  | 'math-seq-vec-set'
  | 'chem-structure-periodic'
  | 'chem-organic-lab'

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
  /** 教材正文：按定义 → 实验 → 定理 → 二级结论 → 反例 → 法则 → 例题组织的讲解块 */
  sections?: LessonSection[]
  /** 知识层级标签：本课覆盖的深度层级（L1 基础 / L2 进阶 / L3 二级结论与综合） */
  levels?: KnowledgeLevel[]
  /** 真题与区域模拟题练习（可随时看解析，独立答对才算已过关） */
  examItems?: ExamItem[]
  labMode?: LabMode
  labPreset?: Record<string, number | string>
  externalSources?: ExternalSource[]
}

export type TheoremRef = {
  lessonId: string
  title: string
}

export type FreeResponseSubQuestion = {
  label: string
  ask: string
  points: number
  steps: string[]
  answer: string
  rubric: string[]
  theoremRefs: TheoremRef[]
}

export type FreeResponseItem = {
  id: string
  subject: SubjectId
  topic: string
  lessonId: string
  year: number
  region: string
  sourceType: ExamSourceType
  label: string
  level: KnowledgeLevel
  title: string
  totalPoints: number
  prompt: string
  subQuestions: FreeResponseSubQuestion[]
  summary: string
}

export type MnemonicItem = {
  id: string
  subject: SubjectId
  module: string
  lessonId: string
  relatedLessonIds: string[]
  phrase: string
  shortTag: string
  formula: string
  breakdown: string[]
  pitfall: string
  quickCheck: {
    q: string
    a: string
  }
}

export type LabSnapshot = {
  mode: LabMode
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
