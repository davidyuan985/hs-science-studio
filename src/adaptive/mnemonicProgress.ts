import { storage } from '../storage'
import { scheduleAutoCloudPush } from '../syncClient'

const KEY = 'mn-v1'

export type MnemonicStatus = 'known' | 'review'
export type MnemonicProgressMap = Record<string, MnemonicStatus>

export function readMnemonicProgress(): MnemonicProgressMap {
  try {
    const raw = storage.getItem(KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    return parsed as MnemonicProgressMap
  } catch {
    return {}
  }
}

export function setMnemonicStatus(id: string, status: MnemonicStatus): MnemonicProgressMap {
  const map = readMnemonicProgress()
  map[id] = status
  try {
    storage.setItem(KEY, JSON.stringify(map))
    scheduleAutoCloudPush()
  } catch {
    // ignore storage errors
  }
  return map
}

export function clearMnemonicStatus(id: string): MnemonicProgressMap {
  const map = readMnemonicProgress()
  delete map[id]
  try {
    storage.setItem(KEY, JSON.stringify(map))
    scheduleAutoCloudPush()
  } catch {
    // ignore
  }
  return map
}
