import type { FreeResponseItem, SubjectId } from './schema'

export type ParsedSegment =
  | { kind: 'text'; value: string }
  | { kind: 'theorem'; lessonId: string; label: string }

/**
 * 解析正文中的内联定理注释标记：[[thm:<lessonId>|<显示名>]]
 * 纯函数、零运行时导入，兼容 Node v24 原生 TS 单测。
 */
export function parseTheoremTokens(input: string): ParsedSegment[] {
  const out: ParsedSegment[] = []
  const re = /\[\[thm:([A-Za-z0-9_-]+)\|([^\]]+)\]\]/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(input))) {
    if (m.index > last) {
      out.push({ kind: 'text', value: input.slice(last, m.index) })
    }
    out.push({ kind: 'theorem', lessonId: m[1].trim(), label: m[2].trim() })
    last = m.index + m[0].length
  }
  if (last < input.length) {
    out.push({ kind: 'text', value: input.slice(last) })
  }
  return out
}

const cache = new Map<SubjectId, FreeResponseItem[]>()
const inflight = new Map<SubjectId, Promise<FreeResponseItem[]>>()

async function importSubjectFreeResponse(subject: SubjectId): Promise<FreeResponseItem[]> {
  switch (subject) {
    case 'math':
      return (await import('../../content/exams/free-response-math.json')).default as unknown as FreeResponseItem[]
    case 'physics':
      return (await import('../../content/exams/free-response-physics.json')).default as unknown as FreeResponseItem[]
    case 'chemistry':
      return (await import('../../content/exams/free-response-chemistry.json')).default as unknown as FreeResponseItem[]
    case 'biology':
      return (await import('../../content/exams/free-response-biology.json')).default as unknown as FreeResponseItem[]
    default:
      return []
  }
}

export async function loadFreeResponseBySubject(subject: SubjectId): Promise<FreeResponseItem[]> {
  const hit = cache.get(subject)
  if (hit) return hit
  const pending = inflight.get(subject)
  if (pending) return pending
  const p = importSubjectFreeResponse(subject)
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
