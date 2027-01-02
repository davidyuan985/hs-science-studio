const SYNC_BASE = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '')
const SYNC_CODE_KEY = 'ui-sync-code'
const AUTO_SYNC_KEY = 'ui-sync-auto'
const CODE_CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export type SyncStatusEventDetail = {
  state: 'idle' | 'syncing' | 'synced' | 'error'
  message?: string
  updatedAt?: number
}

let autoPushTimer: ReturnType<typeof setTimeout> | null = null

export function emitSyncStatus(detail: SyncStatusEventDetail) {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent('shijie-sync-status', { detail }))
  }
}

export function readAutoSyncEnabled(): boolean {
  try {
    return localStorage.getItem(AUTO_SYNC_KEY) === '1'
  } catch {
    return false
  }
}

export function saveAutoSyncEnabled(enabled: boolean) {
  try {
    localStorage.setItem(AUTO_SYNC_KEY, enabled ? '1' : '0')
  } catch {
    // ignore
  }
}

export function scheduleAutoCloudPush(delayMs = 4000) {
  if (typeof window === 'undefined') return
  const code = readSavedSyncCode()
  if (!code || !readAutoSyncEnabled() || !isValidSyncCode(code)) return
  if (autoPushTimer) clearTimeout(autoPushTimer)
  emitSyncStatus({ state: 'syncing', message: '准备自动同步…' })
  autoPushTimer = setTimeout(() => {
    autoPushTimer = null
    void (async () => {
      try {
        const { exportBackup } = await import('./backup')
        const raw = await exportBackup()
        const res = await pushCloudSync(code, raw)
        emitSyncStatus({ state: 'synced', updatedAt: res.updatedAt, message: '已自动同步至云端' })
      } catch (err) {
        emitSyncStatus({
          state: 'error',
          message: err instanceof Error ? err.message : '自动同步失败',
        })
      }
    })()
  }, delayMs)
}

export function normalizeSyncCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '')
}

export function isValidSyncCode(raw: string): boolean {
  const clean = raw.trim()
  return /^[A-Za-z0-9_-]{6,32}$/.test(clean)
}

export function generateSyncCode(): string {
  const bytes = new Uint8Array(8)
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256)
  }
  let out = ''
  for (let i = 0; i < 8; i++) {
    out += CODE_CHARSET[bytes[i] % CODE_CHARSET.length]
    if (i === 3) out += '-'
  }
  return out
}

export function readSavedSyncCode(): string {
  try {
    return localStorage.getItem(SYNC_CODE_KEY) || ''
  } catch {
    return ''
  }
}

export function saveSyncCode(code: string) {
  try {
    localStorage.setItem(SYNC_CODE_KEY, code.trim().toUpperCase())
  } catch {
    // ignore storage quota errors
  }
}

export function clearSavedSyncCode() {
  try {
    localStorage.removeItem(SYNC_CODE_KEY)
  } catch {
    // ignore
  }
}

export type CloudPushResult = { ok: true; updatedAt: number; bytes: number }
export type CloudPullResult = { ok: true; updatedAt: number; backup: string }

async function parseErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string }
    if (data && typeof data.error === 'string' && data.error.trim()) return data.error
  } catch {
    // ignore
  }
  return `${fallback}（HTTP ${res.status}）`
}

export async function pushCloudSync(code: string, backup: string): Promise<CloudPushResult> {
  const clean = code.trim().toUpperCase()
  if (!isValidSyncCode(clean)) {
    throw new Error('同步码须为 6–32 位字母、数字、下划线或连字符。')
  }
  const res = await fetch(`${SYNC_BASE}/api/ai/sync/push`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: clean, backup }),
  })
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, '上传云端进度失败'))
  }
  return (await res.json()) as CloudPushResult
}

export async function pullCloudSync(code: string): Promise<CloudPullResult> {
  const clean = code.trim().toUpperCase()
  if (!isValidSyncCode(clean)) {
    throw new Error('同步码须为 6–32 位字母、数字、下划线或连字符。')
  }
  const res = await fetch(`${SYNC_BASE}/api/ai/sync/pull`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: clean }),
  })
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, '拉取云端进度失败'))
  }
  return (await res.json()) as CloudPullResult
}
