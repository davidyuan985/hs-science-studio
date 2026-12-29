import type { MnemonicItem, SubjectId } from './schema'

export type MnemonicStatusFilter = 'all' | 'unseen' | 'known' | 'review'

export type MnemonicFilters = {
  module?: string
  status?: MnemonicStatusFilter
  query?: string
}

export function filterMnemonics(
  items: readonly MnemonicItem[],
  filters: MnemonicFilters,
  progress: Record<string, string>,
): MnemonicItem[] {
  const mod = filters.module && filters.module !== 'all' ? filters.module : null
  const status = filters.status && filters.status !== 'all' ? filters.status : null
  const q = filters.query?.trim().toLowerCase() ?? ''

  return items.filter(item => {
    if (mod && item.module !== mod) return false
    if (status) {
      const cur = progress[item.id] ?? 'unseen'
      if (cur !== status) return false
    }
    if (q) {
      const hay = [
        item.phrase,
        item.shortTag,
        item.module,
        item.pitfall,
        ...item.breakdown,
        item.quickCheck?.q ?? '',
      ]
        .join(' ')
        .toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
}

export function getMnemonicsForLesson(
  items: readonly MnemonicItem[],
  lessonId: string,
): MnemonicItem[] {
  if (!lessonId) return []
  return items.filter(
    item => item.lessonId === lessonId || (item.relatedLessonIds || []).includes(lessonId),
  )
}

const cache = new Map<SubjectId, MnemonicItem[]>()
const inflight = new Map<SubjectId, Promise<MnemonicItem[]>>()

async function importSubjectMnemonics(subject: SubjectId): Promise<MnemonicItem[]> {
  switch (subject) {
    case 'math':
      return (await import('../../content/mnemonics/math.json')).default as unknown as MnemonicItem[]
    case 'physics':
      return (await import('../../content/mnemonics/physics.json')).default as unknown as MnemonicItem[]
    case 'chemistry':
      return (await import('../../content/mnemonics/chemistry.json')).default as unknown as MnemonicItem[]
    case 'biology':
      return (await import('../../content/mnemonics/biology.json')).default as unknown as MnemonicItem[]
    default:
      return []
  }
}

export async function loadMnemonicsBySubject(subject: SubjectId): Promise<MnemonicItem[]> {
  const hit = cache.get(subject)
  if (hit) return hit
  const pending = inflight.get(subject)
  if (pending) return pending
  const p = importSubjectMnemonics(subject)
    .then(list => {
      const safe = Array.isArray(list) ? list : []
      cache.set(subject, safe)
      return safe
    })
    .finally(() => {
      inflight.delete(subject)
    })
  inflight.set(subject, p)
  return p
}
