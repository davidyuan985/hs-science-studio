import gkbMath from '../../content/exams/gaokao-bench.json'
import gkbPhysics from '../../content/exams/gaokao-bench-physics.json'
import type { ExamItem, SubjectId } from './schema'

type RawImported = {
  total: number
  source: string
  sinceYear: number
  byTopic: Record<string, number>
  byYear: Record<string, number>
  items: Array<ExamItem & { topic: string; sourceRepo?: string }>
}

const mathData = gkbMath as unknown as RawImported
const physicsData = gkbPhysics as unknown as RawImported

export const IMPORTED_BANK_META = {
  source: mathData.source,
  sinceYear: mathData.sinceYear,
  total: mathData.total,
  byYear: mathData.byYear,
  byTopic: mathData.byTopic,
}

export function getImportedBankMeta(subject: SubjectId) {
  const data = subject === 'physics' ? physicsData : mathData
  return {
    source: data.source,
    sinceYear: data.sinceYear,
    total: data.total,
    byYear: data.byYear,
    byTopic: data.byTopic,
  }
}

const byTopic = new Map<string, ExamItem[]>()
for (const data of [mathData, physicsData]) {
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
}

export function getImportedExamsByModule(moduleId: string): ExamItem[] {
  return byTopic.get(moduleId) ?? []
}
