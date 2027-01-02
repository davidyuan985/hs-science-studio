import type { CompanionContext, CompanionSource, CompanionStatus, CompanionTurn, ExternalNote, StudioResult } from './types'

const BASE_PREFIX = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '')
const AI_BASE = (import.meta.env.VITE_AI_API_BASE as string | undefined)?.replace(/\/+$/, '') || BASE_PREFIX

export async function fetchCompanionStatus(): Promise<CompanionStatus> {
  if (import.meta.env.MODE === 'portable') {
    return { configured: false, online: false }
  }
  try {
    const res = await fetch(`${AI_BASE}/api/ai/status`, { method: 'GET' })
    if (!res.ok) return { configured: false, online: false }
    const data = await res.json()
    return {
      online: true,
      configured: Boolean(data.configured),
      model: data.model ?? null,
      knowledgeCards: data.knowledgeCards ?? 0,
    }
  } catch {
    return { configured: false, online: false }
  }
}

export async function askCompanion(params: {
  question: string
  history: CompanionTurn[]
  context: CompanionContext
  externalNotes?: ExternalNote[]
}): Promise<{ answer: string; sources: CompanionSource[] }> {
  const res = await fetch(`${AI_BASE}/api/ai/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      question: params.question,
      history: params.history.slice(-4).map(t => ({ role: t.role, content: t.content })),
      context: params.context,
      externalNotes: params.externalNotes || [],
    }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error || 'AI 学伴暂时不可用')
  }
  return {
    answer: String(data.answer || ''),
    sources: Array.isArray(data.sources) ? data.sources : [],
  }
}

export async function generateStudioArtifact(params: {
  kind: 'flashcards' | 'quiz' | 'mindmap'
  context: CompanionContext
  externalNotes?: ExternalNote[]
}): Promise<StudioResult> {
  const res = await fetch(`${AI_BASE}/api/ai/studio`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error || '学习工具生成失败')
  }
  return data as StudioResult
}
