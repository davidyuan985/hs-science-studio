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
      <div style={{ display: 'grid', gap: 8, marginTop: 10, fontSize: '0.84rem' }}>
        <p style={{ margin: 0 }}>
          {TIER_LABELS[tier].tip}
          {profile.tierOverride ? '（当前为手动档位）' : '（当前由正确率与提示次数自动评估）'}
        </p>

        {visibleTags.map(tag => {
          const st = profile.tags[tag.id]
          const sum = (st?.right || 0) + (st?.wrong || 0)
          const pct = sum > 0 ? Math.round(((st?.right || 0) / sum) * 100) : 0
          return (
            <div key={tag.id} className="profile-tag-card" style={{ border: '1px solid #d7e5de', borderRadius: 9, padding: '7px 10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <strong>{tag.label}</strong>
                <span>{sum > 0 ? `${st?.right || 0}/${sum}（${pct}%）` : '暂无记录'}</span>
              </div>
              <div style={{ height: 6, borderRadius: 999, background: '#dde8e2', marginTop: 5, overflow: 'hidden' }}>
                <div style={{ width: `${sum > 0 ? pct : 0}%`, height: '100%', background: sum === 0 ? '#b7cbc2' : pct >= 75 ? '#14785f' : pct >= 45 ? '#d9822b' : '#c6491a' }} />
              </div>
              {st && st.wrong > 0 && (
                <div style={{ marginTop: 5, textAlign: 'right' }}>
                  <button type="button" className="studio-btn" onClick={() => onJump(tag.remedyLessonId)}>
                    补缺：{tag.shortLabel} →
                  </button>
                </div>
              )}
            </div>
          )
        })}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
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
