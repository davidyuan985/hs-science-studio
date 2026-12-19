import { storage } from '../storage'
import type { ErrorTagId, StudentTier } from '../platform/schema'

export const ADAPTIVE_STORAGE_KEY = 'adaptive-v1'

export type TagStats = {
  right: number
  wrong: number
  hints: number
  lastAt: number
}

export type AdaptiveProfile = {
  tierOverride?: StudentTier
  tags: Partial<Record<ErrorTagId, TagStats>>
  lastWrongTag?: ErrorTagId
  lastLessonId?: string
  helperOpens: number
}

export const TIER_LABELS: Record<StudentTier, { label: string; short: string; tip: string }> = {
  foundation: {
    label: '基础补缺',
    short: '基础',
    tip: '默认展开关键提示与辅助图，优先把定义量与第一步列式稳住。',
  },
  consolidation: {
    label: '中档巩固',
    short: '巩固',
    tip: '提示按需展开，错后弹出对应错因探针，适合独立打磨常规步骤。',
  },
  challenge: {
    label: '进阶突破',
    short: '进阶',
    tip: '收起脚手架提示，聚焦联立消参、边界讨论与严格代数推导。',
  },
}

export const emptyProfile = (): AdaptiveProfile => ({
  tags: {},
  helperOpens: 0,
})

export function readProfile(): AdaptiveProfile {
  try {
    const raw = storage.getItem(ADAPTIVE_STORAGE_KEY)
    if (!raw) return emptyProfile()
    const parsed = JSON.parse(raw) as AdaptiveProfile
    if (!parsed || typeof parsed !== 'object' || !parsed.tags || typeof parsed.tags !== 'object') {
      return emptyProfile()
    }
    return {
      tierOverride: parsed.tierOverride,
      tags: parsed.tags,
      lastWrongTag: parsed.lastWrongTag,
      lastLessonId: parsed.lastLessonId,
      helperOpens: typeof parsed.helperOpens === 'number' ? parsed.helperOpens : 0,
    }
  } catch {
    return emptyProfile()
  }
}

export function writeProfile(profile: AdaptiveProfile): boolean {
  try {
    storage.setItem(ADAPTIVE_STORAGE_KEY, JSON.stringify(profile))
    return true
  } catch {
    return false
  }
}

export function computeAutoTier(profile: AdaptiveProfile, lessonStage: number): StudentTier {
  const entries = Object.values(profile.tags).filter((v): v is TagStats => !!v)
  const right = entries.reduce((sum, item) => sum + item.right, 0)
  const wrong = entries.reduce((sum, item) => sum + item.wrong, 0)
  const total = right + wrong
  if (total === 0) {
    if (lessonStage <= 1) return 'foundation'
    if (lessonStage >= 4) return 'challenge'
    return 'consolidation'
  }
  const accuracy = right / total
  if (accuracy < 0.55 || (wrong >= 2 && accuracy < 0.7)) return 'foundation'
  if (total >= 3 && accuracy >= 0.82 && profile.helperOpens <= 1) return 'challenge'
  return 'consolidation'
}

export function getEffectiveTier(profile: AdaptiveProfile, lessonStage: number): StudentTier {
  return profile.tierOverride ?? computeAutoTier(profile, lessonStage)
}

export function recordAttempt(
  lessonId: string,
  tags: ErrorTagId[],
  correct: boolean,
  usedHints = 0,
): AdaptiveProfile {
  const profile = readProfile()
  const now = Date.now()
  const nextTags = { ...profile.tags }
  for (const tag of tags) {
    const prev = nextTags[tag] ?? { right: 0, wrong: 0, hints: 0, lastAt: now }
    nextTags[tag] = {
      right: prev.right + (correct ? 1 : 0),
      wrong: prev.wrong + (correct ? 0 : 1),
      hints: prev.hints + usedHints,
      lastAt: now,
    }
  }
  const updated: AdaptiveProfile = {
    ...profile,
    tags: nextTags,
    lastLessonId: lessonId,
    lastWrongTag: correct ? profile.lastWrongTag : (tags[0] ?? profile.lastWrongTag),
  }
  writeProfile(updated)
  return updated
}

export function recordProbeResult(tag: ErrorTagId, correct: boolean): AdaptiveProfile {
  const profile = readProfile()
  const now = Date.now()
  const prev = profile.tags[tag] ?? { right: 0, wrong: 0, hints: 0, lastAt: now }
  const updated: AdaptiveProfile = {
    ...profile,
    tags: {
      ...profile.tags,
      [tag]: {
        ...prev,
        right: prev.right + (correct ? 1 : 0),
        wrong: prev.wrong + (correct ? 0 : 1),
        lastAt: now,
      },
    },
    lastWrongTag: correct ? profile.lastWrongTag : tag,
  }
  writeProfile(updated)
  return updated
}

export function recordHelperOpen(): AdaptiveProfile {
  const profile = readProfile()
  const updated: AdaptiveProfile = { ...profile, helperOpens: profile.helperOpens + 1 }
  writeProfile(updated)
  return updated
}

export function setTierOverride(tier?: StudentTier): AdaptiveProfile {
  const profile = readProfile()
  const updated: AdaptiveProfile = { ...profile }
  if (tier) updated.tierOverride = tier
  else delete updated.tierOverride
  writeProfile(updated)
  return updated
}
