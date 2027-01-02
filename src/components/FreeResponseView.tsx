import { useEffect, useState } from 'react'
import { BookOpen, ChevronDown, ChevronUp, RotateCcw, Sparkles } from 'lucide-react'
import { Text } from '../ui'
import type { FreeResponseItem, SubjectId } from '../platform/schema'
import { loadFreeResponseBySubject, parseTheoremTokens } from '../platform/freeResponseBank'
import { loadSubjectKnowledge } from '../platform/knowledge'
import { askCompanion } from '../companion/api'
import {
  readFreeResponseProgress,
  recordFreeResponseGrade,
  resetFreeResponseGrade,
  type FreeResponseGrade,
  type FreeResponseProgressMap,
} from '../adaptive/freeResponseProgress'
import { TheoremSidebar } from './TheoremSidebar'
import './free-response.css'

type Props = {
  subject: SubjectId
  onJumpLesson: (lessonId: string) => void
}

const GRADE_LABEL: Record<FreeResponseGrade, string> = {
  full: '完全答对',
  partial: '部分得分',
  missed: '未做出',
}

function RichStepText({
  text,
  onOpenTheorem,
}: {
  text: string
  onOpenTheorem: (lessonId: string, titleHint: string) => void
}) {
  const segs = parseTheoremTokens(text)
  return (
    <>
      {segs.map((seg, i) =>
        seg.kind === 'text' ? (
          <Text key={i} text={seg.value} />
        ) : (
          <button
            key={i}
            type="button"
            className="fr-thm-link"
            onClick={() => onOpenTheorem(seg.lessonId, seg.label)}
            title={`查看定理/知识点边栏注释：${seg.label}`}
          >
            <BookOpen size={12} aria-hidden="true" />
            <span>{seg.label}</span>
          </button>
        ),
      )}
    </>
  )
}

export function FreeResponseView({ subject, onJumpLesson }: Props) {
  const [items, setItems] = useState<FreeResponseItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [openSubs, setOpenSubs] = useState<Record<string, boolean>>({})
  const [grades, setGrades] = useState<FreeResponseProgressMap>(() => readFreeResponseProgress())
  const [activeThm, setActiveThm] = useState<{ lessonId: string; titleHint: string } | null>(null)
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [aiFeedback, setAiFeedback] = useState<Record<string, { loading: boolean; text?: string; error?: string }>>({})

  const gradeWithAi = async (item: FreeResponseItem, subIdx: number, subKey: string) => {
    const sq = item.subQuestions[subIdx]
    const studentAnswer = (drafts[subKey] || '').trim()
    if (!sq || !studentAnswer) return
    setAiFeedback(prev => ({ ...prev, [subKey]: { loading: true } }))
    const rubricText = (sq.rubric || []).map((r, i) => `${i + 1}. ${r}`).join('\n')
    const prompt = [
      '请你作为高中高考阅卷老师，严格按以下官方评分细则对学生作答进行采分点批改。',
      `【题目】${item.title}（${item.label}）`,
      `【题干摘要】${item.prompt.slice(0, 500)}`,
      `【设问】${sq.label}（满分 ${sq.points} 分）：${sq.ask}`,
      `【官方参考答案】${sq.answer}`,
      rubricText ? `【采分点细则】\n${rubricText}` : '',
      `【学生作答】${studentAnswer}`,
      '',
      '请按如下结构简洁输出：',
      `1. 预计得分：X / ${sq.points} 分`,
      '2. 已命中采分点：逐条简述',
      '3. 遗漏或偏差点：逐条指出',
      '4. 提分改写建议：2 条具体建议',
    ].filter(Boolean).join('\n')
    try {
      const res = await askCompanion({
        question: prompt,
        history: [],
        context: { lessonId: item.lessonId, lessonTitle: item.title, tier: 'consolidation' },
      })
      setAiFeedback(prev => ({ ...prev, [subKey]: { loading: false, text: res.answer || 'AI 未返回有效内容，请重试。' } }))
    } catch (err) {
      setAiFeedback(prev => ({
        ...prev,
        [subKey]: { loading: false, error: err instanceof Error ? err.message : 'AI 批改暂时不可用，请稍后重试或参考上方标准自评。' },
      }))
    }
  }

  useEffect(() => {
    let alive = true
    setLoading(true)
    setError(null)
    Promise.all([loadFreeResponseBySubject(subject), loadSubjectKnowledge(subject)])
      .then(([list]) => {
        if (!alive) return
        setItems(list)
        setLoading(false)
      })
      .catch(err => {
        if (!alive) return
        setError(err instanceof Error ? err.message : '加载解答大题失败')
        setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [subject])

  const openTheorem = (lessonId: string, titleHint: string) => {
    setActiveThm({ lessonId, titleHint })
  }

  const toggleSub = (key: string) => {
    setOpenSubs(prev => ({ ...prev, [key]: !prev[key] }))
  }

  const expandAll = (item: FreeResponseItem, next: boolean) => {
    setOpenSubs(prev => {
      const copy = { ...prev }
      item.subQuestions.forEach((sq, idx) => {
        copy[`${item.id}-${idx}-${sq.label}`] = next
      })
      return copy
    })
  }

  if (loading) {
    return <p className="fr-state">正在加载本学科主观解答大题…</p>
  }
  if (error) {
    return <p className="fr-state fr-error">{error}</p>
  }
  if (items.length === 0) {
    return <p className="fr-state">本学科暂未录入主观解答大题。</p>
  }

  const fullCount = items.filter(it => grades[it.id] === 'full').length

  return (
    <div className="fr-root">
      <div className="fr-summary-bar">
        <span>共 <strong>{items.length}</strong> 道详尽解答大题 · 点击步骤中带图标的定理可打开边栏注释或跳转微课</span>
        <span className="fr-progress-pill">完全答对 {fullCount} / {items.length}</span>
      </div>

      <div className="fr-list">
        {items.map(item => {
          const g = grades[item.id]
          const allOpen = item.subQuestions.every((sq, idx) => openSubs[`${item.id}-${idx}-${sq.label}`])
          return (
            <article key={item.id} className="fr-card">
              <header className="fr-card-head">
                <div className="fr-badges">
                  <span className="fr-lvl">{item.level}</span>
                  <span className="fr-tag">{item.label}</span>
                  <span className="fr-pts">满分 {item.totalPoints} 分</span>
                  {g && <span className={`fr-grade-badge fr-grade-${g}`}>{GRADE_LABEL[g]}</span>}
                </div>
                <div className="fr-head-actions">
                  <button
                    type="button"
                    className="fr-mini-btn"
                    onClick={() => openTheorem(item.lessonId, item.title)}
                  >
                    <BookOpen size={13} />
                    <span>核心知识点</span>
                  </button>
                  <button
                    type="button"
                    className="fr-mini-btn"
                    onClick={() => expandAll(item, !allOpen)}
                  >
                    {allOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    <span>{allOpen ? '收起全部解答' : '展开全部解答'}</span>
                  </button>
                </div>
              </header>

              <h2 className="fr-title"><Text text={item.title} /></h2>
              <p className="fr-prompt"><RichStepText text={item.prompt} onOpenTheorem={openTheorem} /></p>

              <div className="fr-subs">
                {item.subQuestions.map((sq, idx) => {
                  const key = `${item.id}-${idx}-${sq.label}`
                  const isOpen = Boolean(openSubs[key])
                  return (
                    <section key={key} className="fr-sub">
                      <div className="fr-sub-head">
                        <div className="fr-sub-ask">
                          <strong>{sq.label}</strong> <small>（{sq.points} 分）</small>
                          <RichStepText text={sq.ask} onOpenTheorem={openTheorem} />
                        </div>
                        <button
                          type="button"
                          className="fr-toggle-btn"
                          aria-expanded={isOpen}
                          onClick={() => toggleSub(key)}
                        >
                          {isOpen ? '收起详答' : '查看详尽解答'}
                        </button>
                      </div>

                      {isOpen && (
                        <div className="fr-solution">
                          <div className="fr-sol-block">
                            <h4>分步详尽推导</h4>
                            <ol className="fr-steps">
                              {sq.steps.map((st, sIdx) => (
                                <li key={sIdx}>
                                  <RichStepText text={st} onOpenTheorem={openTheorem} />
                                </li>
                              ))}
                            </ol>
                          </div>

                          <div className="fr-sol-block fr-ans-box">
                            <h4>最终结论</h4>
                            <p><RichStepText text={sq.answer} onOpenTheorem={openTheorem} /></p>
                          </div>

                          {sq.rubric?.length > 0 && (
                            <div className="fr-sol-block">
                              <h4>采分点自评标准</h4>
                              <ul className="fr-rubric">
                                {sq.rubric.map((r, rIdx) => (
                                  <li key={rIdx}><RichStepText text={r} onOpenTheorem={openTheorem} /></li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {sq.theoremRefs?.length > 0 && (
                            <div className="fr-refs">
                              <span className="fr-refs-label">涉及定理 / 知识点：</span>
                              {sq.theoremRefs.map(ref => (
                                <button
                                  key={`${key}-${ref.lessonId}-${ref.title}`}
                                  type="button"
                                  className="fr-ref-pill"
                                  onClick={() => openTheorem(ref.lessonId, ref.title)}
                                >
                                  <BookOpen size={12} />
                                  <span>{ref.title}</span>
                                </button>
                              ))}
                            </div>
                          )}

                          <div className="fr-ai-box">
                            <h4 className="fr-ai-title"><Sparkles size={14} aria-hidden="true" /> AI 按采分点批改（可选）</h4>
                            <textarea
                              className="fr-ai-input"
                              rows={3}
                              placeholder={`在此输入你对 ${sq.label} 的解题步骤或结论，提交后 AI 将对照采分点打分并指出漏点…`}
                              value={drafts[key] ?? ''}
                              onChange={e => setDrafts(prev => ({ ...prev, [key]: e.target.value }))}
                            />
                            <div className="fr-ai-actions">
                              <button
                                type="button"
                                className="fr-ai-submit"
                                disabled={Boolean(aiFeedback[key]?.loading) || !(drafts[key] ?? '').trim()}
                                onClick={() => void gradeWithAi(item, idx, key)}
                              >
                                {aiFeedback[key]?.loading ? 'AI 阅卷批改中…' : '提交给 AI 按采分点批改'}
                              </button>
                            </div>
                            {aiFeedback[key]?.error && (
                              <p className="fr-ai-error" role="alert">{aiFeedback[key]?.error}</p>
                            )}
                            {aiFeedback[key]?.text && (
                              <div className="fr-ai-result" role="status">
                                <Text text={aiFeedback[key]!.text!} />
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </section>
                  )
                })}
              </div>

              {allOpen && item.summary && (
                <div className="fr-summary">
                  <strong>复盘与易错提醒：</strong>
                  <RichStepText text={item.summary} onOpenTheorem={openTheorem} />
                </div>
              )}

              <footer className="fr-self-grade">
                <span className="fr-self-label">自评记录：</span>
                {(['full', 'partial', 'missed'] as FreeResponseGrade[]).map(levelKey => (
                  <button
                    key={levelKey}
                    type="button"
                    aria-pressed={g === levelKey}
                    className={`fr-grade-btn fr-grade-btn-${levelKey}`}
                    onClick={() => setGrades(recordFreeResponseGrade(item.id, levelKey))}
                  >
                    {GRADE_LABEL[levelKey]}
                  </button>
                ))}
                {g && (
                  <button
                    type="button"
                    className="fr-reset-btn"
                    onClick={() => setGrades(resetFreeResponseGrade(item.id))}
                    title="重置本题自评"
                  >
                    <RotateCcw size={13} />
                    <span>重置</span>
                  </button>
                )}
              </footer>
            </article>
          )
        })}
      </div>

      <TheoremSidebar
        lessonId={activeThm?.lessonId ?? null}
        titleHint={activeThm?.titleHint}
        onClose={() => setActiveThm(null)}
        onJumpLesson={onJumpLesson}
      />
    </div>
  )
}
