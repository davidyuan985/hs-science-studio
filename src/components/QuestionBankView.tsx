import { useEffect, useMemo, useState } from 'react'
import { Text } from '../ui'
import type { ExamItem, KnowledgeLevel, SubjectId } from '../platform/schema'
import { SUBJECTS } from '../platform/subjects'
import {
  computeTierStats,
  filterBankQuestions,
  loadUnifiedQuestionBank,
  pickQuizSet,
  type BankOrigin,
  type BankQuestion,
  type QuestionStatusFilter,
  type QuestionTypeFilter,
  type QuizPreset,
} from '../platform/questionBank'
import {
  isSameAnswer,
  readExamProgress,
  recordExamAttempt,
  recordSolutionView,
  resetExamItem,
  type ExamProgressMap,
} from '../adaptive/examProgress'
import { FreeResponseView } from './FreeResponseView'
import './question-bank.css'

export type QuestionBankViewProps = {
  subject: SubjectId
  onSubjectChange: (s: SubjectId) => void
  onJumpLesson: (lessonId: string) => void
  onBack: () => void
}

type LevelFilter = 'ALL' | KnowledgeLevel
type OriginFilter = 'all' | BankOrigin
type Outcome = 'correct' | 'wrong' | null

type LocalItemState = {
  selected: number[]
  result: Outcome
  openSolution: boolean
  viewed: boolean
}

const PAGE_SIZE = 15
const EMPTY_LOCAL: LocalItemState = { selected: [], result: null, openSolution: false, viewed: false }

const SOURCE_LABEL: Record<ExamItem['sourceType'], string> = {
  gaokao: '真题',
  mock: '模拟',
  adapted: '模拟改编',
}

const STATUS_LABEL: Record<string, string> = {
  unseen: '未作答',
  review: '待巩固',
  mastered: '已过关',
}

const QUIZ_PRESETS: Array<{ id: QuizPreset; label: string }> = [
  { id: 'l1-5', label: '基础强化 5 题' },
  { id: 'l2-5', label: '中档提分 5 题' },
  { id: 'l3-3', label: '压轴冲刺 3 题' },
  { id: 'mix-10', label: '综合模拟 10 题' },
]

const PRESET_LABELS: Record<QuizPreset, string> = {
  'l1-5': '基础强化 5 题',
  'l2-5': '中档提分 5 题',
  'l3-3': '压轴冲刺 3 题',
  'mix-10': '综合模拟 10 题',
}

type MockSpec = {
  id: 'mock-5' | 'mock-10'
  label: string
  count: number
  durationSec: number
}

const MOCK_SPECS: MockSpec[] = [
  { id: 'mock-5', label: '⏱ 限时 5 题（8分钟）', count: 5, durationSec: 480 },
  { id: 'mock-10', label: '⏱ 限时 10 题（15分钟）', count: 10, durationSec: 900 },
]

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec))
  const mm = String(Math.floor(s / 60)).padStart(2, '0')
  const ss = String(s % 60).padStart(2, '0')
  return `${mm}:${ss}`
}

type MockReport = {
  total: number
  answered: number
  correct: number
  elapsedSec: number
  byModule: Array<{ moduleId: string; title: string; correct: number; total: number; pct: number }>
}

const optionLetter = (index: number) => String.fromCharCode(65 + index)

export function QuestionBankView({
  subject,
  onSubjectChange,
  onJumpLesson,
  onBack,
}: QuestionBankViewProps) {
  const [bankMode, setBankMode] = useState<'objective' | 'subjective'>('objective')
  const [questions, setQuestions] = useState<BankQuestion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  const [progress, setProgress] = useState<ExamProgressMap>(() => readExamProgress())
  const [local, setLocal] = useState<Record<string, LocalItemState>>({})

  // Browse filters
  const [level, setLevel] = useState<LevelFilter>('ALL')
  const [moduleId, setModuleId] = useState<string>('all')
  const [origin, setOrigin] = useState<OriginFilter>('all')
  const [questionType, setQuestionType] = useState<QuestionTypeFilter>('all')
  const [status, setStatus] = useState<QuestionStatusFilter>('all')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)

  // Quick quiz & timed mock mode
  const [quizPreset, setQuizPreset] = useState<QuizPreset | null>(null)
  const [quizItems, setQuizItems] = useState<BankQuestion[]>([])
  const [quizResults, setQuizResults] = useState<Record<string, { answered: boolean; independentCorrect: boolean }>>({})
  const [mockSpec, setMockSpec] = useState<MockSpec | null>(null)
  const [mockLeftSec, setMockLeftSec] = useState(0)
  const [mockSubmitted, setMockSubmitted] = useState(false)
  const [mockReport, setMockReport] = useState<MockReport | null>(null)
  const isMockPending = Boolean(mockSpec && !mockSubmitted)

  // Load subject bank lazily
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    loadUnifiedQuestionBank(subject)
      .then(items => {
        if (cancelled) return
        setQuestions(items)
        setLoading(false)
      })
      .catch(err => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : '题库加载失败，请重试。')
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [subject, reloadTick])

  // Reset subject-scoped filters & quiz session on subject change
  useEffect(() => {
    setModuleId('all')
    setLevel('ALL')
    setOrigin('all')
    setQuestionType('all')
    setStatus('all')
    setQuery('')
    setPage(1)
    setQuizPreset(null)
    setQuizItems([])
    setQuizResults({})
    setMockSpec(null)
    setMockLeftSec(0)
    setMockSubmitted(false)
    setMockReport(null)
    setProgress(readExamProgress())
  }, [subject])

  // Countdown tick for active timed mock
  useEffect(() => {
    if (!mockSpec || mockSubmitted) return
    const timer = window.setInterval(() => {
      setMockLeftSec(prev => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [mockSpec, mockSubmitted])

  // Auto-submit when countdown hits zero
  useEffect(() => {
    if (mockSpec && !mockSubmitted && mockLeftSec === 0) {
      submitMockExam()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mockLeftSec, mockSpec, mockSubmitted])

  const stats = useMemo(() => computeTierStats(questions, progress), [questions, progress])

  const moduleOptions = useMemo(() => {
    const map = new Map<string, { id: string; title: string; count: number }>()
    for (const q of questions) {
      const existing = map.get(q.moduleId)
      if (existing) existing.count++
      else map.set(q.moduleId, { id: q.moduleId, title: q.moduleTitle, count: 1 })
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count)
  }, [questions])

  const filtered = useMemo(
    () =>
      filterBankQuestions(
        questions,
        { level, moduleId, origin, questionType, status, query },
        progress,
      ),
    [questions, level, moduleId, origin, questionType, status, query, progress],
  )

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const visibleItems = useMemo(() => {
    if (quizPreset || mockSpec) return quizItems
    const start = (safePage - 1) * PAGE_SIZE
    return filtered.slice(start, start + PAGE_SIZE)
  }, [quizPreset, mockSpec, quizItems, filtered, safePage])

  const activeTierTotal = level === 'ALL' ? stats.total : stats.byLevel[level].total
  const activeTierMastered = level === 'ALL' ? stats.mastered : stats.byLevel[level].mastered
  const masteryPct = activeTierTotal > 0 ? Math.round((activeTierMastered / activeTierTotal) * 100) : 0

  const hasActiveFilter =
    level !== 'ALL'
    || moduleId !== 'all'
    || origin !== 'all'
    || questionType !== 'all'
    || status !== 'all'
    || query.trim().length > 0

  const quizAnsweredCount = quizItems.filter(q => quizResults[q.id]?.answered).length
  const quizCorrectCount = quizItems.filter(q => quizResults[q.id]?.independentCorrect).length

  const stateOf = (id: string): LocalItemState => local[id] ?? EMPTY_LOCAL

  function patchLocal(id: string, next: Partial<LocalItemState>) {
    setLocal(prev => ({ ...prev, [id]: { ...(prev[id] ?? EMPTY_LOCAL), ...next } }))
  }

  function resetFilters() {
    setLevel('ALL')
    setModuleId('all')
    setOrigin('all')
    setQuestionType('all')
    setStatus('all')
    setQuery('')
    setPage(1)
  }

  function startQuiz(preset: QuizPreset) {
    const picked = pickQuizSet(questions, preset)
    setMockSpec(null)
    setMockLeftSec(0)
    setMockSubmitted(false)
    setMockReport(null)
    setQuizPreset(preset)
    setQuizItems(picked)
    setQuizResults({})
    setLocal(prev => {
      const next = { ...prev }
      for (const q of picked) {
        next[q.id] = { ...EMPTY_LOCAL }
      }
      return next
    })
  }

  function startTimedMock(spec: MockSpec) {
    const base = pickQuizSet(questions, 'mix-10')
    const pool = base.length >= spec.count ? base : [...questions].slice(0, spec.count)
    const picked = pool.slice(0, Math.min(spec.count, pool.length))
    setQuizPreset(null)
    setMockSpec(spec)
    setMockSubmitted(false)
    setMockReport(null)
    setMockLeftSec(spec.durationSec)
    setQuizItems(picked)
    setQuizResults({})
    setLocal(prev => {
      const next = { ...prev }
      for (const q of picked) {
        next[q.id] = { ...EMPTY_LOCAL }
      }
      return next
    })
  }

  function submitMockExam() {
    if (!mockSpec || mockSubmitted) return
    let answered = 0
    let correct = 0
    let nextMap = readExamProgress()
    const modBuckets = new Map<string, { title: string; correct: number; total: number }>()
    const nextLocalPatch: Record<string, LocalItemState> = {}
    const nextQuizRes: Record<string, { answered: boolean; independentCorrect: boolean }> = {}

    for (const q of quizItems) {
      const st = stateOf(q.id)
      const hasPick = st.selected.length > 0
      const ok = hasPick && isSameAnswer(st.selected, q.answer)
      if (hasPick) {
        answered++
        nextMap = recordExamAttempt(q.id, ok, false)
      }
      if (ok) correct++
      const bucket = modBuckets.get(q.moduleId) ?? { title: q.moduleTitle, correct: 0, total: 0 }
      bucket.total++
      if (ok) bucket.correct++
      modBuckets.set(q.moduleId, bucket)
      nextLocalPatch[q.id] = { ...st, result: ok ? 'correct' : 'wrong' }
      nextQuizRes[q.id] = { answered: hasPick, independentCorrect: ok }
    }

    setProgress(nextMap)
    setLocal(prev => ({ ...prev, ...nextLocalPatch }))
    setQuizResults(nextQuizRes)
    setMockSubmitted(true)
    setMockReport({
      total: quizItems.length,
      answered,
      correct,
      elapsedSec: Math.max(0, mockSpec.durationSec - mockLeftSec),
      byModule: Array.from(modBuckets.entries()).map(([moduleId, b]) => ({
        moduleId,
        title: b.title,
        correct: b.correct,
        total: b.total,
        pct: b.total > 0 ? Math.round((b.correct / b.total) * 100) : 0,
      })).sort((a, b) => a.pct - b.pct),
    })
  }

  function revealAllMockSolutions() {
    setLocal(prev => {
      const next = { ...prev }
      for (const q of quizItems) {
        next[q.id] = { ...(next[q.id] ?? EMPTY_LOCAL), openSolution: true, viewed: true }
      }
      return next
    })
  }

  function exitQuiz() {
    setQuizPreset(null)
    setMockSpec(null)
    setMockLeftSec(0)
    setMockSubmitted(false)
    setMockReport(null)
    setQuizItems([])
    setQuizResults({})
  }

  function grade(item: BankQuestion, selected: number[]) {
    const ok = isSameAnswer(selected, item.answer)
    const viewed = stateOf(item.id).viewed || !!progress[item.id]?.viewedSolution
    const nextMap = recordExamAttempt(item.id, ok, viewed)
    setProgress(nextMap)
    patchLocal(item.id, { selected, result: ok ? 'correct' : 'wrong' })
    if (quizPreset) {
      setQuizResults(prev => ({
        ...prev,
        [item.id]: {
          answered: true,
          independentCorrect: ok && !viewed,
        },
      }))
    }
  }

  function pickOption(item: BankQuestion, index: number) {
    const st = stateOf(item.id)
    if (isMockPending) {
      const selected = item.answer.length <= 1
        ? [index]
        : st.selected.includes(index)
          ? st.selected.filter(n => n !== index)
          : [...st.selected, index]
      patchLocal(item.id, { selected, result: null })
      return
    }
    if (item.answer.length <= 1) {
      grade(item, [index])
      return
    }
    const selected = st.result
      ? [index]
      : st.selected.includes(index)
        ? st.selected.filter(n => n !== index)
        : [...st.selected, index]
    patchLocal(item.id, { selected, result: null })
  }

  function submitMulti(item: BankQuestion) {
    const st = stateOf(item.id)
    if (st.selected.length === 0) return
    grade(item, st.selected)
  }

  function toggleSolution(item: BankQuestion) {
    const st = stateOf(item.id)
    const openSolution = !st.openSolution
    patchLocal(item.id, { openSolution, viewed: st.viewed || openSolution })
    if (openSolution && progress[item.id]?.status !== 'mastered') {
      setProgress(recordSolutionView(item.id))
    }
  }

  function resetItem(item: BankQuestion) {
    setProgress(resetExamItem(item.id))
    setLocal(prev => ({ ...prev, [item.id]: { ...EMPTY_LOCAL } }))
    if (quizPreset) {
      setQuizResults(prev => {
        const next = { ...prev }
        delete next[item.id]
        return next
      })
    }
  }

  const subjectList = Object.values(SUBJECTS)

  return (
    <section className="qb" aria-label="题库系统">
      <header className="qb-head">
        <div className="qb-head-main">
          <h1 className="qb-title">题库系统</h1>
          <p className="qb-subtitle">
            {loading
              ? '正在加载当前学科题库…'
              : `共 ${stats.total} 题 · 基础 ${stats.byLevel.L1.total} / 中档 ${stats.byLevel.L2.total} / 压轴 ${stats.byLevel.L3.total} · 课程导入题已自动汇聚`}
          </p>
        </div>
        <button type="button" className="qb-back" onClick={onBack}>
          返回课程
        </button>
      </header>

      <nav className="qb-subjects" aria-label="选择学科">
        {subjectList.map(spec => (
          <button
            key={spec.id}
            type="button"
            className="qb-subject-tab"
            aria-pressed={subject === spec.id}
            onClick={() => onSubjectChange(spec.id)}
          >
            {spec.shortName}
          </button>
        ))}
      </nav>

      <div className="qb-subjects" role="tablist" aria-label="题库类型" style={{ marginTop: 0 }}>
        <button
          type="button"
          role="tab"
          aria-selected={bankMode === 'objective'}
          aria-pressed={bankMode === 'objective'}
          className="qb-subject-tab"
          onClick={() => setBankMode('objective')}
        >
          客观题库（单选 / 多选）
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={bankMode === 'subjective'}
          aria-pressed={bankMode === 'subjective'}
          className="qb-subject-tab"
          onClick={() => setBankMode('subjective')}
        >
          主观解答大题（含定理边栏注释）
        </button>
      </div>

      {bankMode === 'subjective' ? (
        <FreeResponseView subject={subject} onJumpLesson={onJumpLesson} />
      ) : error ? (
        <div className="qb-state qb-state-error" role="alert">
          <p>{error}</p>
          <button type="button" className="qb-btn-primary" onClick={() => setReloadTick(t => t + 1)}>
            重新加载
          </button>
        </div>
      ) : loading ? (
        <div className="qb-state" role="status" aria-live="polite">
          正在按需加载 {SUBJECTS[subject].name} 题库…
        </div>
      ) : (
        <>
          {/* 难度分层标签 + 掌握度进度条 */}
          <div className="qb-tier-panel">
            <div className="qb-tiers" role="group" aria-label="按难度分层筛选">
              <button
                type="button"
                className="qb-tier-tab"
                aria-pressed={!quizPreset && level === 'ALL'}
                onClick={() => {
                  exitQuiz()
                  setLevel('ALL')
                  setPage(1)
                }}
              >
                全部 <span>{stats.total}</span>
              </button>
              <button
                type="button"
                className="qb-tier-tab qb-tier-l1"
                aria-pressed={!quizPreset && level === 'L1'}
                onClick={() => {
                  exitQuiz()
                  setLevel('L1')
                  setPage(1)
                }}
              >
                基础题 L1 <span>{stats.byLevel.L1.total}</span>
              </button>
              <button
                type="button"
                className="qb-tier-tab qb-tier-l2"
                aria-pressed={!quizPreset && level === 'L2'}
                onClick={() => {
                  exitQuiz()
                  setLevel('L2')
                  setPage(1)
                }}
              >
                中档题 L2 <span>{stats.byLevel.L2.total}</span>
              </button>
              <button
                type="button"
                className="qb-tier-tab qb-tier-l3"
                aria-pressed={!quizPreset && level === 'L3'}
                onClick={() => {
                  exitQuiz()
                  setLevel('L3')
                  setPage(1)
                }}
              >
                压轴题 L3 <span>{stats.byLevel.L3.total}</span>
              </button>
            </div>

            <div className="qb-progress-row">
              <span className="qb-progress-label">
                已过关 {activeTierMastered} / {activeTierTotal}
                {stats.review > 0 ? ` · 待巩固 ${stats.review}` : ''}
              </span>
              <div className="qb-progress-track" aria-hidden="true">
                <div className="qb-progress-fill" style={{ width: `${masteryPct}%` }} />
              </div>
              <span className="qb-progress-pct">{masteryPct}%</span>
            </div>
          </div>

          {/* 快捷组卷栏 */}
          <div className="qb-quiz-bar" role="group" aria-label="快捷组卷与限时模考">
            <span className="qb-quiz-label">快捷组卷</span>
            <div className="qb-quiz-btns">
              {QUIZ_PRESETS.map(p => (
                <button
                  key={p.id}
                  type="button"
                  className={'qb-quiz-btn' + (quizPreset === p.id ? ' is-active' : '')}
                  aria-pressed={quizPreset === p.id}
                  onClick={() => startQuiz(p.id)}
                >
                  {p.label}
                </button>
              ))}
              {MOCK_SPECS.map(ms => (
                <button
                  key={ms.id}
                  type="button"
                  className={'qb-quiz-btn qb-mock-btn' + (mockSpec?.id === ms.id ? ' is-active' : '')}
                  aria-pressed={mockSpec?.id === ms.id}
                  onClick={() => startTimedMock(ms)}
                >
                  {ms.label}
                </button>
              ))}
            </div>
          </div>

          {/* 筛选栏（非组卷/模考模式显示） */}
          {!quizPreset && !mockSpec && (
            <div className="qb-filters" role="region" aria-label="题目筛选">
              <label className="qb-field">
                <span>模块</span>
                <select
                  value={moduleId}
                  onChange={e => {
                    setModuleId(e.target.value)
                    setPage(1)
                  }}
                >
                  <option value="all">全部模块（{questions.length}）</option>
                  {moduleOptions.map(mod => (
                    <option key={mod.id} value={mod.id}>
                      {mod.title}（{mod.count}）
                    </option>
                  ))}
                </select>
              </label>

              <label className="qb-field">
                <span>来源</span>
                <select
                  value={origin}
                  onChange={e => {
                    setOrigin(e.target.value as OriginFilter)
                    setPage(1)
                  }}
                >
                  <option value="all">全部来源</option>
                  <option value="lesson">课程导入题（{stats.lessonCount}）</option>
                  <option value="bank">真题与模拟（{stats.bankCount}）</option>
                </select>
              </label>

              <label className="qb-field">
                <span>题型</span>
                <select
                  value={questionType}
                  onChange={e => {
                    setQuestionType(e.target.value as QuestionTypeFilter)
                    setPage(1)
                  }}
                >
                  <option value="all">全部题型</option>
                  <option value="single">单选（{stats.total - stats.multiCount}）</option>
                  <option value="multi">多选（{stats.multiCount}）</option>
                </select>
              </label>

              <label className="qb-field">
                <span>状态</span>
                <select
                  value={status}
                  onChange={e => {
                    setStatus(e.target.value as QuestionStatusFilter)
                    setPage(1)
                  }}
                >
                  <option value="all">全部状态</option>
                  <option value="unseen">未作答</option>
                  <option value="review">错题待巩固</option>
                  <option value="mastered">已过关</option>
                </select>
              </label>

              <label className="qb-field qb-field-search">
                <span>关键词</span>
                <input
                  type="search"
                  value={query}
                  placeholder="搜题干、知识点、年份或地区…"
                  onChange={e => {
                    setQuery(e.target.value)
                    setPage(1)
                  }}
                />
              </label>

              {hasActiveFilter && (
                <button type="button" className="qb-clear-filters" onClick={resetFilters}>
                  重置筛选
                </button>
              )}
            </div>
          )}

          {/* 组卷 / 限时模考横幅与成绩单 */}
          {mockSpec ? (
            <div className="qb-mock-panel" role="status">
              <div className="qb-quiz-banner">
                <p className="qb-quiz-banner-text">
                  <strong>限时模考</strong> · {mockSpec.label} · 已选 {quizItems.filter(q => stateOf(q.id).selected.length > 0).length}/{quizItems.length}
                  {!mockSubmitted && (
                    <span className={'qb-timer' + (mockLeftSec <= 120 ? ' is-warn' : '')}>
                      剩余 {formatClock(mockLeftSec)}
                    </span>
                  )}
                </p>
                <div className="qb-quiz-banner-actions">
                  {!mockSubmitted ? (
                    <button type="button" className="qb-btn-primary" onClick={submitMockExam}>
                      交卷出分
                    </button>
                  ) : (
                    <>
                      <button type="button" className="qb-btn-subtle" onClick={revealAllMockSolutions}>
                        查看全部解析
                      </button>
                      <button type="button" className="qb-btn-subtle" onClick={() => startTimedMock(mockSpec)}>
                        再考一套
                      </button>
                    </>
                  )}
                  <button type="button" className="qb-btn-ghost" onClick={exitQuiz}>
                    退出模考
                  </button>
                </div>
              </div>
              {mockSubmitted && mockReport && (
                <div className="qb-mock-report">
                  <div className="qb-mock-score">
                    <strong>{mockReport.correct} / {mockReport.total}</strong>
                    <span>正确率 {mockReport.total > 0 ? Math.round((mockReport.correct / mockReport.total) * 100) : 0}%</span>
                    <span>已作答 {mockReport.answered} 题</span>
                    <span>用时 {formatClock(mockReport.elapsedSec)}</span>
                  </div>
                  <div className="qb-mock-mods">
                    {mockReport.byModule.map(m => (
                      <span key={m.moduleId} className={'qb-mock-mod-chip' + (m.pct < 70 ? ' is-weak' : '')}>
                        {m.title} {m.correct}/{m.total}（{m.pct}%）
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : quizPreset ? (
            <div className="qb-quiz-banner" role="status">
              <p className="qb-quiz-banner-text">
                <strong>组卷模式</strong> · {PRESET_LABELS[quizPreset]} · 已答 {quizAnsweredCount}/{quizItems.length} · 独立答对 {quizCorrectCount}
              </p>
              <div className="qb-quiz-banner-actions">
                <button type="button" className="qb-btn-subtle" onClick={() => startQuiz(quizPreset)}>
                  换一组
                </button>
                <button type="button" className="qb-btn-ghost" onClick={exitQuiz}>
                  退出组卷
                </button>
              </div>
            </div>
          ) : (
            <div className="qb-result-meta">
              <span>当前筛选结果 {filtered.length} 题</span>
              {filtered.length > PAGE_SIZE && (
                <span>第 {safePage} / {totalPages} 页</span>
              )}
            </div>
          )}

          {/* 题目列表 */}
          {visibleItems.length === 0 ? (
            <div className="qb-state">
              <p>{quizPreset ? '当前学科暂无该难度的题目。' : '没有符合当前筛选条件的题目。'}</p>
              {quizPreset ? (
                <button type="button" className="qb-btn-primary" onClick={exitQuiz}>
                  返回题库列表
                </button>
              ) : (
                hasActiveFilter && (
                  <button type="button" className="qb-btn-primary" onClick={resetFilters}>
                    重置筛选条件
                  </button>
                )
              )}
            </div>
          ) : (
            <div className="qb-list">
              {visibleItems.map((q, idx) => {
                const st = stateOf(q.id)
                const multi = q.answer.length > 1
                const itemStatus = progress[q.id]?.status ?? 'unseen'
                const graded = st.result !== null
                const answerText = q.answer
                  .map(i => `${optionLetter(i)}. ${q.options[i] ?? ''}`)
                  .join('；')
                const seqNum = (quizPreset || mockSpec) ? idx + 1 : (safePage - 1) * PAGE_SIZE + idx + 1

                return (
                  <article
                    key={q.id}
                    className={'qb-card' + (itemStatus === 'mastered' ? ' qb-card-ok' : '')}
                  >
                    <div className="qb-card-top">
                      <span className="qb-num">#{seqNum}</span>
                      <span className={'qb-src qb-src-' + q.sourceType}>
                        {SOURCE_LABEL[q.sourceType] ?? '真题'}
                      </span>
                      <span className={'qb-origin qb-origin-' + q.origin}>
                        {q.origin === 'lesson' ? '课程导入' : '题库真题'}
                      </span>
                      <i className={'qb-lvl qb-lvl-' + q.level.toLowerCase()}>{q.level}</i>
                      <span className={'qb-status qb-status-' + itemStatus}>
                        {STATUS_LABEL[itemStatus]}
                      </span>
                    </div>

                    <p className="qb-meta">
                      {q.moduleTitle} · {q.label} · {q.region} · {q.year} 年 · {multi ? '多选' : '单选'}
                    </p>

                    <p className="qb-prompt">
                      <Text text={q.prompt} />
                    </p>

                    {q.hint && (
                      <p className="qb-hint">
                        <b>提示</b>
                        <Text text={q.hint} />
                      </p>
                    )}

                    <div className="qb-options" role="group" aria-label={multi ? '多选选项' : '单选选项'}>
                      {q.options.map((opt, i) => {
                        const chosen = st.selected.includes(i)
                        const isAnswer = q.answer.includes(i)
                        let cls = 'qb-opt'
                        if (graded) {
                          if (isAnswer) cls += ' qb-opt-correct'
                          else if (chosen) cls += ' qb-opt-wrong'
                        } else if (chosen) {
                          cls += ' qb-opt-selected'
                        }
                        return (
                          <button
                            key={i}
                            type="button"
                            className={cls}
                            aria-pressed={chosen}
                            onClick={() => pickOption(q, i)}
                          >
                            <i className={'qb-mark' + (multi ? '' : ' qb-mark-single')}>
                              {chosen ? '✓' : ''}
                            </i>
                            <span className="qb-opt-label">{optionLetter(i)}.</span>
                            <span className="qb-opt-text">
                              <Text text={opt} />
                            </span>
                          </button>
                        )
                      })}
                    </div>

                    <div className="qb-actions">
                      {multi && !isMockPending && (
                        <button
                          type="button"
                          className="qb-btn-primary"
                          disabled={st.selected.length === 0}
                          onClick={() => submitMulti(q)}
                        >
                          提交作答
                        </button>
                      )}
                      {!isMockPending && (
                        <button
                          type="button"
                          className="qb-btn-subtle"
                          aria-expanded={st.openSolution}
                          aria-controls={'qb-sol-' + q.id}
                          onClick={() => toggleSolution(q)}
                        >
                          {st.openSolution ? '收起解析' : '查看解析'}
                        </button>
                      )}
                      {!isMockPending && (
                        <button type="button" className="qb-btn-ghost" onClick={() => resetItem(q)}>
                          重置本题
                        </button>
                      )}

                      {q.lessonId && (
                        <button
                          type="button"
                          className="qb-pill-lesson"
                          onClick={() => onJumpLesson(q.lessonId!)}
                        >
                          回看微课 · {q.lessonTitle || q.lessonId}
                        </button>
                      )}
                      {q.lessonId && q.hasLab && (
                        <button
                          type="button"
                          className="qb-pill-lab"
                          onClick={() => onJumpLesson(q.lessonId!)}
                        >
                          打开互动实验室
                        </button>
                      )}
                    </div>

                    {graded && (
                      <p
                        className={'qb-feedback ' + (st.result === 'correct' ? 'qb-ok' : 'qb-no')}
                        role="status"
                      >
                        {st.result === 'correct'
                          ? itemStatus === 'mastered'
                            ? '独立答对，本题已过关。'
                            : '答对了。因为看过解析，本题记为待巩固。'
                          : '这次没答对，可以先看解析，再点选项重试。'}
                      </p>
                    )}

                    <div className="qb-sol" id={'qb-sol-' + q.id} hidden={!st.openSolution}>
                      <h4 className="qb-sol-title">解析</h4>
                      <ol className="qb-steps">
                        {q.steps.map((step, i) => (
                          <li key={i}>
                            <Text text={step} />
                          </li>
                        ))}
                      </ol>
                      <p className="qb-answer">
                        <b>答案</b>
                        <Text text={answerText} />
                      </p>
                      <p className="qb-conclusion">
                        <b>结论</b>
                        <Text text={q.conclusion} />
                      </p>
                    </div>
                  </article>
                )
              })}
            </div>
          )}

          {/* 分页 */}
          {!quizPreset && !mockSpec && filtered.length > PAGE_SIZE && (
            <nav className="qb-pager" aria-label="题库分页">
              <button
                type="button"
                className="qb-btn-ghost"
                disabled={safePage <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
              >
                上一页
              </button>
              <span className="qb-pager-info">
                第 {safePage} / {totalPages} 页 · 共 {filtered.length} 题
              </span>
              <button
                type="button"
                className="qb-btn-ghost"
                disabled={safePage >= totalPages}
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              >
                下一页
              </button>
            </nav>
          )}
        </>
      )}
    </section>
  )
}

export default QuestionBankView
