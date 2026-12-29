import { useEffect, useState } from 'react'
import { Formula, Text } from '../ui'
import type { MnemonicItem, SubjectId } from '../platform/schema'
import { getMnemonicsForLesson, loadMnemonicsBySubject } from '../platform/mnemonicBank'
import './mnemonic-bank.css'

export function LessonMnemonics({ subject, lessonId }: { subject: SubjectId; lessonId: string }) {
  const [matched, setMatched] = useState<MnemonicItem[]>([])
  const [openId, setOpenId] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    setOpenId(null)
    void loadMnemonicsBySubject(subject)
      .then(all => {
        if (!alive) return
        setMatched(getMnemonicsForLesson(all, lessonId))
      })
      .catch(() => {
        if (alive) setMatched([])
      })
    return () => {
      alive = false
    }
  }, [subject, lessonId])

  if (matched.length === 0) return null

  const active = matched.find(m => m.id === openId) ?? null

  return (
    <div className="lm-strip" aria-label="本课速记口诀">
      <div className="lm-head">本课速记口诀（点击展开拆解与边界）</div>
      <div className="lm-pills">
        {matched.map(m => (
          <button
            key={m.id}
            type="button"
            className="lm-pill"
            aria-expanded={openId === m.id}
            onClick={() => setOpenId(prev => (prev === m.id ? null : m.id))}
          >
            {m.phrase}
          </button>
        ))}
      </div>
      {active && (
        <div className="lm-detail">
          {active.formula && (
            <div className="mn-formula">
              <Formula value={active.formula} display />
            </div>
          )}
          <ul className="mn-breakdown">
            {active.breakdown.map((b, i) => (
              <li key={i}>
                <Text text={b} />
              </li>
            ))}
          </ul>
          <div className="mn-pitfall">
            <strong>失效边界：</strong>
            <Text text={active.pitfall} />
          </div>
          {active.quickCheck && (
            <p style={{ margin: 0 }}>
              <strong>快问自测：</strong>
              <Text text={active.quickCheck.q} /> → <Text text={active.quickCheck.a} />
            </p>
          )}
        </div>
      )}
    </div>
  )
}
