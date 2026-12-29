import { useEffect } from 'react'
import { X, ArrowRight, FlaskConical } from 'lucide-react'
import { Formula, Text } from '../ui'
import { getKnowledgeByLesson } from '../platform/knowledge'
import './theorem-sidebar.css'

type Props = {
  lessonId: string | null
  titleHint?: string
  onClose: () => void
  onJumpLesson: (lessonId: string) => void
}

export function TheoremSidebar({ lessonId, titleHint, onClose, onJumpLesson }: Props) {
  const card = lessonId ? getKnowledgeByLesson(lessonId) : undefined

  useEffect(() => {
    if (!lessonId) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lessonId, onClose])

  if (!lessonId) return null

  return (
    <div className="thm-mask" role="presentation" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <aside className="thm-sidebar" role="complementary" aria-label="定理与知识点注释">
        <header className="thm-head">
          <div>
            <small className="thm-kicker">定理 / 知识点边栏注释</small>
            <h3>{card ? <Text text={card.title} /> : (titleHint || lessonId)}</h3>
            {card && (
              <p className="thm-meta">
                {(card.levels ?? ['L1', 'L2', 'L3']).join(' / ')} · {card.chapter}
              </p>
            )}
          </div>
          <button type="button" className="thm-close" aria-label="关闭注释边栏" onClick={onClose}>
            <X size={18} />
          </button>
        </header>

        <div className="thm-body">
          {!card ? (
            <p className="thm-empty">暂未找到该知识点的详细卡片，可尝试点击下方按钮直接跳转。</p>
          ) : (
            <>
              {card.formulas?.length > 0 && (
                <section className="thm-sec">
                  <h4>核心公式 / 结论</h4>
                  <div className="thm-formulas">
                    {card.formulas.map((f, idx) => (
                      <div key={idx} className="thm-formula-row">
                        <Formula value={f} display />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {card.intuition && (
                <section className="thm-sec">
                  <h4>直觉理解</h4>
                  <p><Text text={card.intuition} /></p>
                </section>
              )}

              {card.boundaries?.length > 0 && (
                <section className="thm-sec">
                  <h4>适用边界与前提</h4>
                  <ul>
                    {card.boundaries.map((b, idx) => (
                      <li key={idx}><Text text={b} /></li>
                    ))}
                  </ul>
                </section>
              )}

              {card.commonMistakes?.length > 0 && (
                <section className="thm-sec">
                  <h4>高频易错提醒</h4>
                  <ul>
                    {card.commonMistakes.map((m, idx) => (
                      <li key={idx}><Text text={m} /></li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </div>

        <footer className="thm-foot">
          <button
            type="button"
            className="thm-btn thm-btn-primary"
            onClick={() => {
              onClose()
              onJumpLesson(lessonId)
            }}
          >
            <span>跳转到完整微课页</span>
            <ArrowRight size={15} />
          </button>
          {card?.labMode && (
            <button
              type="button"
              className="thm-btn"
              onClick={() => {
                onClose()
                onJumpLesson(lessonId)
              }}
            >
              <FlaskConical size={15} />
              <span>打开互动实验室</span>
            </button>
          )}
        </footer>
      </aside>
    </div>
  )
}
