import { storage } from '../storage'
import { scheduleAutoCloudPush } from '../syncClient'

const KEY = 'fr-v1'

export type FreeResponseGrade = 'full' | 'partial' | 'missed'
export type FreeResponseProgressMap = Record<string, FreeResponseGrade>

export function readFreeResponseProgress(): FreeResponseProgressMap {
  try {
    const raw = storage.getItem(KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    return parsed as FreeResponseProgressMap
  } catch {
    return {}
  }
}

export function recordFreeResponseGrade(id: string, grade: FreeResponseGrade): FreeResponseProgressMap {
  const map = readFreeResponseProgress()
  map[id] = grade
  try {
    storage.setItem(KEY, JSON.stringify(map))
    scheduleAutoCloudPush()
  } catch {
    // ignore storage quota errors
  }
  return map
}

export function resetFreeResponseGrade(id: string): FreeResponseProgressMap {
  const map = readFreeResponseProgress()
  delete map[id]
  try {
    storage.setItem(KEY, JSON.stringify(map))
    scheduleAutoCloudPush()
  } catch {
    // ignore
  }
  return map
}
