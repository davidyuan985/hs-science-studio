import { storage } from '../storage'

const STORAGE_KEY = 'card-read-v1'

export function readCardMap(): Record<string, number> {
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    return parsed as Record<string, number>
  } catch {
    return {}
  }
}

export function markCardRead(lessonId: string): void {
  if (!lessonId) return
  try {
    const map = readCardMap()
    map[lessonId] = Date.now()
    storage.setItem(STORAGE_KEY, JSON.stringify(map))
  } catch {
    /* ignore storage quota / privacy mode errors */
  }
}
