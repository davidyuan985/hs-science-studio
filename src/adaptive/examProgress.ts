import { storage } from '../storage'
import { scheduleAutoCloudPush } from '../syncClient'
import type { ExamItem } from '../platform/schema'

const KEY = 'exam-v1'

export type ExamStatus = 'unseen' | 'review' | 'mastered'

export type ExamRecord = {
  status: ExamStatus
  viewedSolution: boolean
  attempts: number
  lastAt: number
}

export type ExamProgressMap = Record<string, ExamRecord>

export function readExamProgress(): ExamProgressMap {
  try {
    const raw = storage.getItem(KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    return parsed as ExamProgressMap
  } catch {
    return {}
  }
}

function writeExamProgress(map: ExamProgressMap) {
  try {
    storage.setItem(KEY, JSON.stringify(map))
    scheduleAutoCloudPush()
  } catch {
    // 浏览器禁用本地存储时静默降级
  }
}

export function recordSolutionView(itemId: string): ExamProgressMap {
  const map = readExamProgress()
  const prev = map[itemId]
  map[itemId] = {
    status: prev?.status === 'mastered' ? 'mastered' : 'review',
    viewedSolution: true,
    attempts: prev?.attempts ?? 0,
    lastAt: Date.now(),
  }
  writeExamProgress(map)
  return map
}

export function recordExamAttempt(itemId: string, correct: boolean, viewedSolutionBefore: boolean): ExamProgressMap {
  const map = readExamProgress()
  const prev = map[itemId]
  const saw = viewedSolutionBefore || !!prev?.viewedSolution
  const status: ExamStatus = correct && !saw ? 'mastered' : 'review'
  map[itemId] = {
    status,
    viewedSolution: saw,
    attempts: (prev?.attempts ?? 0) + 1,
    lastAt: Date.now(),
  }
  writeExamProgress(map)
  return map
}

export function resetExamItem(itemId: string): ExamProgressMap {
  const map = readExamProgress()
  delete map[itemId]
  writeExamProgress(map)
  return map
}

export function summarizeExamItems(items: ExamItem[] | undefined, map: ExamProgressMap = readExamProgress()) {
  const list = items ?? []
  let mastered = 0
  let review = 0
  for (const item of list) {
    const st = map[item.id]?.status
    if (st === 'mastered') mastered++
    else if (st === 'review') review++
  }
  return { total: list.length, mastered, review }
}

export function isSameAnswer(selected: number[], answer: number[]): boolean {
  if (selected.length !== answer.length) return false
  const a = [...selected].sort((x, y) => x - y)
  const b = [...answer].sort((x, y) => x - y)
  return a.every((v, i) => v === b[i])
}
