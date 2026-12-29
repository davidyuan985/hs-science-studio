import { useEffect, useMemo, useState } from 'react'
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  FlaskConical,
  RotateCcw,
  Search,
  Shuffle,
} from 'lucide-react'
import { Formula, Text } from '../ui'
import type { MnemonicItem, SubjectId } from '../platform/schema'
import { SUBJECTS } from '../platform/subjects'
import {
  filterMnemonics,
  loadMnemonicsBySubject,
  type MnemonicStatusFilter,
} from '../platform/mnemonicBank'
import { getKnowledgeByLesson, loadSubjectKnowledge } from '../platform/knowledge'
import {
  clearMnemonicStatus,
  readMnemonicProgress,
  setMnemonicStatus,
  type MnemonicProgressMap,
} from '../adaptive/mnemonicProgress'
import { TheoremSidebar } from './TheoremSidebar'
import './mnemonic-bank.css'

export type MnemonicBankViewProps = {
  subject: SubjectId
  onSubjectChange: (s: SubjectId) => void
  onJumpLesson: (lessonId: string) => void
  onBack: () => void
}

type ViewMode = 'list' | 'flashcard'

const STATUS_LABEL: Record<string, string> = {
  unseen: '未标记',
  known: '已记牢',
  review: '待复习',
}

export function MnemonicBankView({
  subject,
  onSubjectChange,
  onJumpLesson,
  onBack,
}: MnemonicBankViewProps) {
  const [items, setItems] = useState<MnemonicItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [knowledgeReady, setKnowledgeReady] = useState(0)

  const [mode, setMode] = useState<ViewMode>('list')
  const [moduleFilter, setModuleFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<MnemonicStatusFilter>('all')
  const [query, setQuery] = useState('')
  const [progress, setProgress] = useState<MnemonicProgressMap>(() => readMnemonicProgress())

  // Flashcard state
  const [cardIndex, setCardIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [shuffleOrder, setShuffleOrder] = useState<string[] | null>(null)

  // Theorem sidebar state
  const [activeThm, setActiveThm] = useState<{ lessonId: string; titleHint: string } | null>(null)

  useEffect(() => {
    let alive = true
    setLoading(true)
    setError(null)
    setModuleFilter('all')
    setShuffleOrder(null)
    setCardIndex(0)
    setFlipped(false)
    Promise.all([loadMnemonicsBySubject(subject), loadSubjectKnowledge(subject)])
      .then(([list]) => {
        if (!alive) return
        setItems(list)
        setKnowledgeReady(v => v + 1)
        setLoading(false)
      })
      .catch(err => {
        if (!alive) return
        setError(err instanceof Error ? err.message : '加载口诀库失败')
        setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [subject])

  const modules = useMemo(() => {
    const map = new Map<string, number>()
    for (const it of items) {
      map.set(it.module, (map.get(it.module) ?? 0) + 1)
    }
    return [...map.entries()].map(([name, count]) => ({ name, count }))
  }, [items])

  const filtered = useMemo(
    () => filterMnemonics(items, { module: moduleFilter, status: statusFilter, query }, progress),
    [items, moduleFilter, statusFilter, query, progress],
  )

  const deck = useMemo(() => {
    if (!shuffleOrder) return filtered
    const rank = new Map(shuffleOrder.map((id, i) => [id, i]))
    return [...filtered].sort((a, b) => (rank.get(a.id) ?? 999) - (rank.get(b.id) ?? 999))
  }, [filtered, shuffleOrder])

  useEffect(() => {
    if (cardIndex >= deck.length) setCardIndex(0)
    setFlipped(false)
  }, [deck.length, cardIndex])

  const knownCount = items.filter(it => progress[it.id] === 'known').length
  const reviewCount = items.filter(it => progress[it.id] === 'review').length

  const markKnown = (id: string) => setProgress(setMnemonicStatus(id, 'known'))
  const markReview = (id: string) => setProgress(setMnemonicStatus(id, 'review'))
  const markClear = (id: string) => setProgress(clearMnemonicStatus(id))

  const handleShuffle = () => {
    const ids = filtered.map(it => it.id)
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      const tmp = ids[i]
      ids[i] = ids[j]
      ids[j] = tmp
    }
    setShuffleOrder(ids)
    setCardIndex(0)
    setFlipped(false)
  }

  const currentCard = deck[cardIndex]
  void knowledgeReady

  return (
    <section className="mn" aria-label="口诀速查与闪卡">
      <header className="mn-head">
        <div>
          <h1 className="mn-title">口诀速查与闪卡</h1>
          <p className="mn-subtitle">
            {loading
              ? '正在加载本学科口诀…'
              : `共 ${items.length} 条高频口诀 · 已记牢 ${knownCount} · 待复习 ${reviewCount} · 每条附逐字拆解与失效边界`}
          </p>
        </div>
        <button type="button" className="mn-back" onClick={onBack}>
          返回课程
        </button>
      </header>

      <nav className="mn-subjects" aria-label="选择学科">
        {Object.values(SUBJECTS).map(spec => (
          <button
            key={spec.id}
            type="button"
            className="mn-tab"
            aria-pressed={subject === spec.id}
            onClick={() => onSubjectChange(spec.id)}
          >
            {spec.shortName}
          </button>
        ))}
      </nav>

      <div className="mn-modes" role="tablist" aria-label="查看模式">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'list'}
          aria-pressed={mode === 'list'}
          className="mn-tab"
          onClick={() => setMode('list')}
        >
          列表速览
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'flashcard'}
          aria-pressed={mode === 'flashcard'}
          className="mn-tab"
          onClick={() => {
            setMode('flashcard')
            setFlipped(false)
          }}
        >
          遮挡闪卡自测
        </button>
      </div>

      <div className="mn-filters">
        <label className="mn-search">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={e => {
              setQuery(e.target.value)
              setCardIndex(0)
            }}
            placeholder="搜口诀或知识点，如：奇变偶不变、全或无、水解"
            aria-label="搜索口诀"
          />
        </label>
        <select
          className="mn-select"
          value={moduleFilter}
          onChange={e => {
            setModuleFilter(e.target.value)
            setCardIndex(0)
          }}
          aria-label="按模块筛选"
        >
          <option value="all">全部模块（{items.length}）</option>
          {modules.map(m => (
            <option key={m.name} value={m.name}>
              {m.name}（{m.count}）
            </option>
          ))}
        </select>
        <select
          className="mn-select"
          value={statusFilter}
          onChange={e => {
            setStatusFilter(e.target.value as MnemonicStatusFilter)
            setCardIndex(0)
          }}
          aria-label="按掌握状态筛选"
        >
          <option value="all">全部状态</option>
          <option value="unseen">未标记</option>
          <option value="review">待复习</option>
          <option value="known">已记牢</option>
        </select>
      </div>

      {error ? (
        <p className="mn-state mn-error">{error}</p>
      ) : loading ? (
        <p className="mn-state">正在加载口诀数据…</p>
      ) : filtered.length === 0 ? (
        <p className="mn-state">没有匹配的口诀，试试清空关键词或切回「全部状态」。</p>
      ) : mode === 'list' ? (
        <div className="mn-grid">
          {filtered.map(item => {
            const st = progress[item.id] ?? 'unseen'
            const linked = getKnowledgeByLesson(item.lessonId)
            return (
              <article key={item.id} className="mn-card">
                <header className="mn-card-head">
                  <div className="mn-badges">
                    <span className="mn-tag">{item.shortTag}</span>
                    <span className="mn-mod">{item.module}</span>
                    <span className={`mn-status mn-status-${st}`}>{STATUS_LABEL[st]}</span>
                  </div>
                </header>

                <h2 className="mn-phrase">{item.phrase}</h2>

                {item.formula && (
                  <div className="mn-formula">
                    <Formula value={item.formula} display />
                  </div>
                )}

                <ul className="mn-breakdown">
                  {item.breakdown.map((b, i) => (
                    <li key={i}>
                      <Text text={b} />
                    </li>
                  ))}
                </ul>

                <div className="mn-pitfall">
                  <strong>失效边界 / 踩坑：</strong>
                  <Text text={item.pitfall} />
                </div>

                {item.quickCheck && (
                  <details className="mn-check">
                    <summary>
                      快问自测：<Text text={item.quickCheck.q} />
                    </summary>
                    <p>
                      <Text text={item.quickCheck.a} />
                    </p>
                  </details>
                )}

                <footer className="mn-actions">
                  <button
                    type="button"
                    className={`mn-btn${st === 'known' ? ' is-known' : ''}`}
                    aria-pressed={st === 'known'}
                    onClick={() => (st === 'known' ? markClear(item.id) : markKnown(item.id))}
                  >
                    <Check size={14} />
                    <span>{st === 'known' ? '已记牢' : '标为记牢'}</span>
                  </button>
                  <button
                    type="button"
                    className={`mn-btn${st === 'review' ? ' is-review' : ''}`}
                    aria-pressed={st === 'review'}
                    onClick={() => (st === 'review' ? markClear(item.id) : markReview(item.id))}
                  >
                    <RotateCcw size={14} />
                    <span>{st === 'review' ? '待复习' : '标记待复习'}</span>
                  </button>
                  <button
                    type="button"
                    className="mn-btn"
                    onClick={() => setActiveThm({ lessonId: item.lessonId, titleHint: item.phrase })}
                  >
                    <BookOpen size={14} />
                    <span>原理边栏注释</span>
                  </button>
                  <button type="button" className="mn-btn" onClick={() => onJumpLesson(item.lessonId)}>
                    <span>去微课</span>
                  </button>
                  {linked?.labMode && (
                    <button type="button" className="mn-btn" onClick={() => onJumpLesson(item.lessonId)}>
                      <FlaskConical size={14} />
                      <span>打开实验室</span>
                    </button>
                  )}
                </footer>
              </article>
            )
          })}
        </div>
      ) : (
        currentCard && (
          <div className="mn-flash-wrap">
            <div className="mn-flash-bar">
              <span>
                第 <strong>{cardIndex + 1}</strong> / {deck.length} 张
              </span>
              <button type="button" className="mn-btn" onClick={handleShuffle}>
                <Shuffle size={14} />
                <span>打乱顺序</span>
              </button>
            </div>

            <article className="mn-flash-card">
              <div className="mn-badges">
                <span className="mn-tag">{currentCard.shortTag}</span>
                <span className="mn-mod">{currentCard.module}</span>
                <span className={`mn-status mn-status-${progress[currentCard.id] ?? 'unseen'}`}>
                  {STATUS_LABEL[progress[currentCard.id] ?? 'unseen']}
                </span>
              </div>

              <h2 className="mn-flash-phrase">{currentCard.phrase}</h2>

              {currentCard.quickCheck?.q && (
                <p className="mn-flash-q">
                  <strong>自测：</strong>
                  <Text text={currentCard.quickCheck.q} />
                </p>
              )}

              {!flipped ? (
                <button
                  type="button"
                  className="mn-reveal-btn"
                  onClick={() => setFlipped(true)}
                >
                  <Eye size={16} />
                  <span>翻面查看逐字拆解、边界与答案</span>
                </button>
              ) : (
                <div className="mn-flash-back">
                  {currentCard.formula && (
                    <div className="mn-formula">
                      <Formula value={currentCard.formula} display />
                    </div>
                  )}
                  <ul className="mn-breakdown">
                    {currentCard.breakdown.map((b, i) => (
                      <li key={i}>
                        <Text text={b} />
                      </li>
                    ))}
                  </ul>
                  <div className="mn-pitfall">
                    <strong>失效边界 / 踩坑：</strong>
                    <Text text={currentCard.pitfall} />
                  </div>
                  {currentCard.quickCheck?.a && (
                    <div className="mn-ans">
                      <strong>自测答案：</strong>
                      <Text text={currentCard.quickCheck.a} />
                    </div>
                  )}
                </div>
              )}

              <footer className="mn-flash-actions">
                <button
                  type="button"
                  className="mn-btn"
                  disabled={cardIndex <= 0}
                  onClick={() => {
                    setCardIndex(i => Math.max(0, i - 1))
                    setFlipped(false)
                  }}
                >
                  <ChevronLeft size={15} />
                  <span>上一张</span>
                </button>
                <button
                  type="button"
                  className={`mn-btn${progress[currentCard.id] === 'review' ? ' is-review' : ''}`}
                  onClick={() => {
                    markReview(currentCard.id)
                    if (cardIndex < deck.length - 1) {
                      setCardIndex(i => i + 1)
                      setFlipped(false)
                    }
                  }}
                >
                  <RotateCcw size={14} />
                  <span>待复习</span>
                </button>
                <button
                  type="button"
                  className={`mn-btn${progress[currentCard.id] === 'known' ? ' is-known' : ''}`}
                  onClick={() => {
                    markKnown(currentCard.id)
                    if (cardIndex < deck.length - 1) {
                      setCardIndex(i => i + 1)
                      setFlipped(false)
                    }
                  }}
                >
                  <Check size={14} />
                  <span>已记牢</span>
                </button>
                <button
                  type="button"
                  className="mn-btn"
                  onClick={() =>
                    setActiveThm({ lessonId: currentCard.lessonId, titleHint: currentCard.phrase })
                  }
                >
                  <BookOpen size={14} />
                  <span>原理边栏</span>
                </button>
                <button
                  type="button"
                  className="mn-btn"
                  disabled={cardIndex >= deck.length - 1}
                  onClick={() => {
                    setCardIndex(i => Math.min(deck.length - 1, i + 1))
                    setFlipped(false)
                  }}
                >
                  <span>下一张</span>
                  <ChevronRight size={15} />
                </button>
              </footer>
            </article>
          </div>
        )
      )}

      <TheoremSidebar
        lessonId={activeThm?.lessonId ?? null}
        titleHint={activeThm?.titleHint}
        onClose={() => setActiveThm(null)}
        onJumpLesson={onJumpLesson}
      />
    </section>
  )
}

export default MnemonicBankView
