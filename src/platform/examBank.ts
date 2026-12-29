import type { ExamItem, SubjectId } from './schema'

export type BankMeta = {
  source: string
  sinceYear: number
  total: number
  byYear: Record<string, number>
  byTopic: Record<string, number>
}

export type LoadedBankItem = ExamItem & {
  topic: string
  sourceRepo?: string
  lessonId?: string
}

export type LoadedSubjectBank = {
  meta: BankMeta
  items: LoadedBankItem[]
}

type RawImported = {
  total: number
  source: string
  sinceYear: number
  byTopic: Record<string, number>
  byYear: Record<string, number>
  items: LoadedBankItem[]
}

const EMPTY_META: BankMeta = {
  source: '',
  sinceYear: 0,
  total: 0,
  byYear: {},
  byTopic: {},
}

const subjectCache = new Map<SubjectId, LoadedSubjectBank>()
const inFlight = new Map<SubjectId, Promise<LoadedSubjectBank>>()
const byTopicCache = new Map<string, ExamItem[]>()

async function importSubjectJson(subject: SubjectId): Promise<RawImported | null> {
  switch (subject) {
    case 'math': {
      const mod = await import('../../content/exams/gaokao-bench.json')
      return (mod.default ?? mod) as unknown as RawImported
    }
    case 'physics': {
      const mod = await import('../../content/exams/gaokao-bench-physics.json')
      return (mod.default ?? mod) as unknown as RawImported
    }
    case 'chemistry': {
      const mod = await import('../../content/exams/gaokao-bench-chemistry.json')
      return (mod.default ?? mod) as unknown as RawImported
    }
    case 'biology': {
      const mod = await import('../../content/exams/gaokao-bench-biology.json')
      return (mod.default ?? mod) as unknown as RawImported
    }
    default:
      return null
  }
}

function normalizeBank(raw: RawImported | null): LoadedSubjectBank {
  if (!raw) {
    return { meta: { ...EMPTY_META, byYear: {}, byTopic: {} }, items: [] }
  }
  const items = Array.isArray(raw.items) ? raw.items : []
  return {
    meta: {
      source: raw.source ?? '',
      sinceYear: raw.sinceYear ?? 0,
      total: raw.total ?? items.length,
      byYear: raw.byYear ?? {},
      byTopic: raw.byTopic ?? {},
    },
    items,
  }
}

function indexByTopic(items: readonly LoadedBankItem[]) {
  for (const item of items) {
    const topic = item.topic
    if (!topic) continue
    const list = byTopicCache.get(topic) ?? []
    list.push({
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
    })
    byTopicCache.set(topic, list)
  }
}

export async function loadSubjectExamBank(subject: SubjectId): Promise<LoadedSubjectBank> {
  const cached = subjectCache.get(subject)
  if (cached) return cached

  const pending = inFlight.get(subject)
  if (pending) return pending

  const promise = importSubjectJson(subject)
    .then(raw => {
      const loaded = normalizeBank(raw)
      subjectCache.set(subject, loaded)
      indexByTopic(loaded.items)
      return loaded
    })
    .finally(() => {
      inFlight.delete(subject)
    })

  inFlight.set(subject, promise)
  return promise
}

export function getCachedBankMeta(subject: SubjectId): BankMeta {
  return subjectCache.get(subject)?.meta ?? EMPTY_META
}

export function getCachedExamsByModule(moduleId: string): ExamItem[] {
  return byTopicCache.get(moduleId) ?? []
}

export const IMPORTED_BANK_META: BankMeta = {
  get source() {
    return getCachedBankMeta('math').source
  },
  get sinceYear() {
    return getCachedBankMeta('math').sinceYear
  },
  get total() {
    return getCachedBankMeta('math').total
  },
  get byYear() {
    return getCachedBankMeta('math').byYear
  },
  get byTopic() {
    return getCachedBankMeta('math').byTopic
  },
}

export function getImportedBankMeta(subject: SubjectId): BankMeta {
  return getCachedBankMeta(subject)
}

export function getImportedExamsByModule(moduleId: string): ExamItem[] {
  return getCachedExamsByModule(moduleId)
}
