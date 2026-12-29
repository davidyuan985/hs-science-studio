import type { ExamItem, KnowledgeCard, KnowledgeLevel, SubjectId } from './schema'

export type BankOrigin = 'lesson' | 'bank'
export type QuestionTypeFilter = 'all' | 'single' | 'multi'
export type QuestionStatusFilter = 'all' | 'unseen' | 'review' | 'mastered'
export type QuizPreset = 'l1-5' | 'l2-5' | 'l3-3' | 'mix-10'

export type BankQuestion = ExamItem & {
  subject: SubjectId
  moduleId: string
  moduleTitle: string
  origin: BankOrigin
  lessonId?: string
  lessonTitle?: string
  hasLab?: boolean
}

export type BankFilters = {
  level?: 'ALL' | KnowledgeLevel
  moduleId?: string
  origin?: 'all' | BankOrigin
  questionType?: QuestionTypeFilter
  status?: QuestionStatusFilter
  query?: string
}

export type TierStats = {
  total: number
  byLevel: Record<KnowledgeLevel, { total: number; mastered: number; review: number }>
  mastered: number
  review: number
  lessonCount: number
  bankCount: number
  multiCount: number
}

export function buildLessonQuestions(
  cards: readonly KnowledgeCard[],
  subject: SubjectId,
  resolveModule: (card: KnowledgeCard) => { id: string; title: string },
): BankQuestion[] {
  const result: BankQuestion[] = []
  for (const card of cards) {
    if (card.subject !== subject || !card.examItems?.length) continue
    const mod = resolveModule(card)
    const hasLab = Boolean(card.labMode)
    for (const item of card.examItems) {
      result.push({
        id: item.id,
        year: item.year,
        region: item.region,
        sourceType: item.sourceType ?? 'gaokao',
        label: item.label,
        level: item.level,
        prompt: item.prompt,
        options: item.options,
        answer: item.answer,
        hint: item.hint,
        steps: item.steps,
        conclusion: item.conclusion,
        subject,
        moduleId: mod.id,
        moduleTitle: mod.title,
        origin: 'lesson',
        lessonId: card.lessonId,
        lessonTitle: card.title,
        hasLab,
      })
    }
  }
  return result
}

export function mergeUnifiedQuestions(
  lessonItems: BankQuestion[],
  bankItems: BankQuestion[],
): BankQuestion[] {
  const merged: BankQuestion[] = []
  const seen = new Set<string>()
  for (const item of lessonItems) {
    if (seen.has(item.id)) continue
    seen.add(item.id)
    merged.push(item)
  }
  for (const item of bankItems) {
    if (seen.has(item.id)) continue
    seen.add(item.id)
    merged.push(item)
  }
  return merged
}

export async function loadUnifiedQuestionBank(subject: SubjectId): Promise<BankQuestion[]> {
  const [{ loadSubjectKnowledge, getKnowledgeByLesson }, { loadSubjectExamBank }, { buildModulesFor }] = await Promise.all([
    import('./knowledge'),
    import('./examBank'),
    import('./modules'),
  ])
  const [subjectCards, bank] = await Promise.all([
    loadSubjectKnowledge(subject),
    loadSubjectExamBank(subject),
  ])
  const modules = buildModulesFor(subject)

  const moduleTitleById = new Map<string, string>()
  const moduleByLessonId = new Map<string, { id: string; title: string }>()
  const moduleByTitle = new Map<string, { id: string; title: string }>()

  for (const mod of modules) {
    moduleTitleById.set(mod.id, mod.title)
    moduleByTitle.set(mod.title, { id: mod.id, title: mod.title })
    for (const lesson of mod.lessons) {
      moduleByLessonId.set(lesson.id, { id: mod.id, title: mod.title })
    }
  }

  const lessonItems = buildLessonQuestions(subjectCards, subject, card => {
    return (
      moduleByLessonId.get(card.lessonId)
      ?? moduleByTitle.get(card.module)
      ?? { id: card.module || 'topics', title: card.module || '综合专题' }
    )
  })

  const bankItems: BankQuestion[] = bank.items.map(item => {
    const moduleId = item.topic || 'topics'
    const moduleTitle = moduleTitleById.get(moduleId) ?? moduleId
    const linkedCard = item.lessonId ? getKnowledgeByLesson(item.lessonId) : undefined
    return {
      id: item.id,
      year: item.year,
      region: item.region,
      sourceType: item.sourceType ?? 'gaokao',
      label: item.label,
      level: item.level,
      prompt: item.prompt,
      options: item.options,
      answer: item.answer,
      hint: item.hint,
      steps: item.steps,
      conclusion: item.conclusion,
      subject,
      moduleId,
      moduleTitle,
      origin: 'bank',
      lessonId: linkedCard ? linkedCard.lessonId : item.lessonId,
      lessonTitle: linkedCard?.title,
      hasLab: linkedCard ? Boolean(linkedCard.labMode) : false,
    }
  })

  return mergeUnifiedQuestions(lessonItems, bankItems)
}

export function filterBankQuestions(
  items: readonly BankQuestion[],
  filters: BankFilters,
  progress: Record<string, { status: string }>,
): BankQuestion[] {
  const level = filters.level && filters.level !== 'ALL' ? filters.level : null
  const moduleId = filters.moduleId && filters.moduleId !== 'all' ? filters.moduleId : null
  const origin = filters.origin && filters.origin !== 'all' ? filters.origin : null
  const qType = filters.questionType && filters.questionType !== 'all' ? filters.questionType : null
  const status = filters.status && filters.status !== 'all' ? filters.status : null
  const keyword = filters.query?.trim().toLowerCase() ?? ''

  return items.filter(item => {
    if (level && item.level !== level) return false
    if (moduleId && item.moduleId !== moduleId) return false
    if (origin && item.origin !== origin) return false
    if (qType === 'single' && item.answer.length > 1) return false
    if (qType === 'multi' && item.answer.length <= 1) return false
    if (status) {
      const st = progress[item.id]?.status ?? 'unseen'
      if (st !== status) return false
    }
    if (keyword) {
      const haystack = [
        item.prompt,
        item.label,
        item.region,
        item.moduleTitle,
        item.lessonTitle ?? '',
        String(item.year),
        ...item.options,
      ]
        .join(' ')
        .toLowerCase()
      if (!haystack.includes(keyword)) return false
    }
    return true
  })
}

function shuffle<T>(source: readonly T[], rng: () => number): T[] {
  const arr = [...source]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = arr[i]
    arr[i] = arr[j]
    arr[j] = tmp
  }
  return arr
}

export function pickQuizSet(
  items: readonly BankQuestion[],
  preset: QuizPreset,
  rng: () => number = Math.random,
): BankQuestion[] {
  if (items.length === 0) return []

  if (preset === 'l1-5') {
    return shuffle(items.filter(item => item.level === 'L1'), rng).slice(0, 5)
  }
  if (preset === 'l2-5') {
    return shuffle(items.filter(item => item.level === 'L2'), rng).slice(0, 5)
  }
  if (preset === 'l3-3') {
    return shuffle(items.filter(item => item.level === 'L3'), rng).slice(0, 3)
  }

  // mix-10: 3 L1 + 5 L2 + 2 L3, filling from remaining items if any tier is short
  const targetTotal = 10
  const l1 = shuffle(items.filter(item => item.level === 'L1'), rng)
  const l2 = shuffle(items.filter(item => item.level === 'L2'), rng)
  const l3 = shuffle(items.filter(item => item.level === 'L3'), rng)

  const picked: BankQuestion[] = []
  const used = new Set<string>()
  const take = (pool: BankQuestion[], count: number) => {
    for (const item of pool) {
      if (picked.length >= targetTotal || count <= 0) break
      if (used.has(item.id)) continue
      used.add(item.id)
      picked.push(item)
      count--
    }
  }

  take(l1, 3)
  take(l2, 5)
  take(l3, 2)

  if (picked.length < targetTotal) {
    const remaining = shuffle(items.filter(item => !used.has(item.id)), rng)
    take(remaining, targetTotal - picked.length)
  }

  return picked
}

export function computeTierStats(
  items: readonly BankQuestion[],
  progress: Record<string, { status: string }>,
): TierStats {
  const byLevel: Record<KnowledgeLevel, { total: number; mastered: number; review: number }> = {
    L1: { total: 0, mastered: 0, review: 0 },
    L2: { total: 0, mastered: 0, review: 0 },
    L3: { total: 0, mastered: 0, review: 0 },
  }
  let mastered = 0
  let review = 0
  let lessonCount = 0
  let bankCount = 0
  let multiCount = 0

  for (const item of items) {
    const bucket = byLevel[item.level] ?? byLevel.L2
    bucket.total++
    const st = progress[item.id]?.status
    if (st === 'mastered') {
      mastered++
      bucket.mastered++
    } else if (st === 'review') {
      review++
      bucket.review++
    }
    if (item.origin === 'lesson') lessonCount++
    else bankCount++
    if (item.answer.length > 1) multiCount++
  }

  return {
    total: items.length,
    byLevel,
    mastered,
    review,
    lessonCount,
    bankCount,
    multiCount,
  }
}
