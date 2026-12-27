import { useState } from 'react'
import { CONIC_ERROR_TAGS } from './errorTags'
import { TIER_LABELS, emptyProfile, getEffectiveTier, readProfile, writeProfile, type AdaptiveProfile } from './profile'
import type { ErrorTagId } from '../platform/schema'

const TAG_LIST = Object.values(CONIC_ERROR_TAGS)

export function ProfilePanel({ onJump }: { onJump: (lessonId: string) => void }) {
  const [profile, setProfile] = useState<AdaptiveProfile>(() => readProfile())

  const totalRight = Object.values(profile.tags).reduce((s, v) => s + (v?.right || 0), 0)
  const totalWrong = Object.values(profile.tags).reduce((s, v) => s + (v?.wrong || 0), 0)
  const total = totalRight + totalWrong
  const tier = getEffectiveTier(profile, 1)

  const weakestTag: ErrorTagId | undefined = TAG_LIST
    .map(t => {
      const st = profile.tags[t.id]
      if (!st || st.right + st.wrong === 0) return null
      return { id: t.id, wrong: st.wrong, acc: st.right / (st.right + st.wrong) }
    })
    .filter((x): x is { id: ErrorTagId; wrong: number; acc: number } => !!x && x.wrong > 0)
    .sort((a, b) => a.acc - b.acc || b.wrong - a.wrong)[0]?.id

  const refresh = () => setProfile(readProfile())
  const resetStats = () => {
    const empty = emptyProfile()
    writeProfile(empty)
    setProfile(empty)
  }

  const visibleTags = TAG_LIST.filter(tag => {
    if (tag.subject === 'math') return true
    const st = profile.tags[tag.id]
    return !!st && st.right + st.wrong > 0
  })

  return (
    <details className="profile-panel" onToggle={e => { if ((e.currentTarget as HTMLDetailsElement).open) refresh() }}>
      <summary>
        我的学习画像 · <strong>{TIER_LABELS[tier].label}</strong>
        {total > 0 ? `（已记录 ${total} 次作答）` : '（做圆锥曲线自测后自动积累）'}
      </summary>
      <div className="profile-body">
        <p className="profile-tip">
          {TIER_LABELS[tier].tip}
          {profile.tierOverride ? '（当前为手动档位）' : '（当前由正确率与提示次数自动评估）'}
        </p>

        {visibleTags.map(tag => {
          const st = profile.tags[tag.id]
          const sum = (st?.right || 0) + (st?.wrong || 0)
          const pct = sum > 0 ? Math.round(((st?.right || 0) / sum) * 100) : 0
          const barColor = sum === 0
            ? 'var(--dot-idle)'
            : pct >= 75
              ? 'var(--ok)'
              : pct >= 45
                ? 'var(--warn)'
                : 'var(--bad)'
          return (
            <div key={tag.id} className="profile-tag-card">
              <div className="profile-tag-row">
                <strong>{tag.label}</strong>
                <span>{sum > 0 ? `${st?.right || 0}/${sum}（${pct}%）` : '暂无记录'}</span>
              </div>
              <div className="profile-track">
                <div className="profile-fill" style={{ width: `${sum > 0 ? pct : 0}%`, background: barColor }} />
              </div>
              {st && st.wrong > 0 && (
                <div className="profile-remedy">
                  <button type="button" className="studio-btn" onClick={() => onJump(tag.remedyLessonId)}>
                    补缺：{tag.shortLabel} →
                  </button>
                </div>
              )}
            </div>
          )
        })}

        <div className="profile-actions">
          {weakestTag && (
            <button type="button" className="studio-btn" onClick={() => onJump(CONIC_ERROR_TAGS[weakestTag].remedyLessonId)}>
              优先补最弱项：{CONIC_ERROR_TAGS[weakestTag].shortLabel} →
            </button>
          )}
          <button type="button" className="studio-btn" onClick={refresh}>刷新画像</button>
          {total > 0 && (
            <button type="button" className="studio-btn" onClick={resetStats}>清空统计</button>
          )}
        </div>
      </div>
    </details>
  )
}
