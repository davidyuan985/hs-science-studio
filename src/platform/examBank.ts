import gkb from '../../content/exams/gaokao-bench.json'
import type { ExamItem } from './schema'

type RawImported = {
  total: number
  source: string
  sinceYear: number
  byTopic: Record<string, number>
  byYear: Record<string, number>
  items: Array<ExamItem & { topic: string; sourceRepo?: string }>
}

const data = gkb as unknown as RawImported

export const IMPORTED_BANK_META = {
  source: data.source,
  sinceYear: data.sinceYear,
  total: data.total,
  byYear: data.byYear,
  byTopic: data.byTopic,
}

const byTopic = new Map<string, ExamItem[]>()
for (const item of data.items) {
  const list = byTopic.get(item.topic) ?? []
  list.push({
    id: item.id,
    year: item.year,
    region: item.region,
    sourceType: 'gaokao',
    label: item.label,
    level: item.level,
    prompt: item.prompt,
    options: item.options,
    answer: item.answer,
    steps: item.steps,
    conclusion: item.conclusion,
  })
  byTopic.set(item.topic, list)
}

export function getImportedExamsByModule(moduleId: string): ExamItem[] {
  return byTopic.get(moduleId) ?? []
}
