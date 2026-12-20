import { useState } from 'react'
import { Text } from '../ui'
import type { ExamItem, KnowledgeLevel } from '../platform/schema'
import {
  isSameAnswer,
  readExamProgress,
  recordExamAttempt,
  recordSolutionView,
  resetExamItem,
  type ExamProgressMap,
} from '../adaptive/examProgress'
import './exam-practice.css'

type Filter = 'ALL' | KnowledgeLevel
type Outcome = 'correct' | 'wrong' | null

/** 每道题在本组件内的临时交互状态（进度本身落在 examProgress 的本地存储里） */
type LocalItemState = {
  selected: number[]
  result: Outcome
  openSolution: boolean
  viewed: boolean
}

const EMPTY_LOCAL: LocalItemState = { selected: [], result: null, openSolution: false, viewed: false }
const LEVELS: KnowledgeLevel[] = ['L1', 'L2', 'L3']
const SOURCE_LABEL: Record<ExamItem['sourceType'], string> = {
  gaokao: '真题',
  mock: '模拟',
  adapted: '模拟改编',
}
const sourceLabel = (type: ExamItem['sourceType']) => SOURCE_LABEL[type] ?? '真题'
const STATUS_LABEL: Record<string, string> = {
  unseen: '未作答',
  review: '待巩固',
  mastered: '已过关',
}

const optionLetter = (index: number) => String.fromCharCode(65 + index)

/**
 * 真题 / 模拟题练习面板。
 * - 每道题都能随时「查看解析」，不锁、不要求先作答。
 * - 只用选项按钮作答：单选点一下直接判分，多选勾完再点「提交作答」。
 * - 未看解析独立答对才算「已过关」；答错或看过解析只记「待巩固」。
 */
export function ExamPractice({
  items,
  title = '真题与模拟精选',
  onProgressChange,
}: {
  items: ExamItem[]
  title?: string
  onProgressChange?: () => void
}) {
  const [progress, setProgress] = useState<ExamProgressMap>(() => readExamProgress())
  const [filter, setFilter] = useState<Filter>('ALL')
  const [local, setLocal] = useState<Record<string, LocalItemState>>({})

  if (items.length === 0) return null

  const levels = LEVELS.filter(lv => items.some(item => item.level === lv))
  // 题目集合变化后，若当前筛选层级已不存在则回落到「全部」
  const activeFilter: Filter = filter !== 'ALL' && levels.includes(filter) ? filter : 'ALL'
  const visible = activeFilter === 'ALL' ? items : items.filter(item => item.level === activeFilter)
  // 过关统计按整份题组计（N = items.length），筛选只切换下方列表，不改动进度总数
  const mastered = items.filter(item => progress[item.id]?.status === 'mastered').length
  const review = items.filter(item => progress[item.id]?.status === 'review').length

  const stateOf = (id: string): LocalItemState => local[id] ?? EMPTY_LOCAL

  function commit(map: ExamProgressMap) {
    setProgress(map)
    onProgressChange?.()
  }

  function patch(id: string, next: Partial<LocalItemState>) {
    setLocal(prev => ({ ...prev, [id]: { ...(prev[id] ?? EMPTY_LOCAL), ...next } }))
  }

  /** 判分并落盘：未看解析答对 → mastered；答错或看过解析 → review */
  function grade(item: ExamItem, selected: number[]) {
    const ok = isSameAnswer(selected, item.answer)
    const viewed = stateOf(item.id).viewed || !!progress[item.id]?.viewedSolution
    commit(recordExamAttempt(item.id, ok, viewed))
    patch(item.id, { selected, result: ok ? 'correct' : 'wrong' })
  }

  function pickOption(item: ExamItem, index: number) {
    const st = stateOf(item.id)
    if (item.answer.length <= 1) {
      grade(item, [index])
      return
    }
    const selected = st.result
      ? [index]
      : st.selected.includes(index)
        ? st.selected.filter(n => n !== index)
        : [...st.selected, index]
    patch(item.id, { selected, result: null })
  }

  function submitMulti(item: ExamItem) {
    const st = stateOf(item.id)
    if (st.selected.length === 0) return
    grade(item, st.selected)
  }

  /** 始终可用的解析开关：展开即记一次「看过解析」（已过关的题目不降级） */
  function toggleSolution(item: ExamItem) {
    const st = stateOf(item.id)
    const openSolution = !st.openSolution
    patch(item.id, { openSolution, viewed: st.viewed || openSolution })
    if (openSolution && progress[item.id]?.status !== 'mastered') {
      commit(recordSolutionView(item.id))
    }
  }

  function resetItem(item: ExamItem) {
    commit(resetExamItem(item.id))
    setLocal(prev => ({ ...prev, [item.id]: { ...EMPTY_LOCAL } }))
  }

  return (
    <section className="ep" aria-label={title}>
      <div className="ep-head">
        <h2 className="ep-title">{title}</h2>
        <p className="ep-stat" role="status">
          已过关 {mastered} / {items.length} · 待巩固 {review}
        </p>
      </div>

      <div className="ep-filters" role="group" aria-label="按深度筛选题目">
        <button
          type="button"
          className="ep-filter"
          aria-pressed={activeFilter === 'ALL'}
          onClick={() => setFilter('ALL')}
        >
          全部
        </button>
        {levels.map(lv => (
          <button
            key={lv}
            type="button"
            className="ep-filter"
            aria-pressed={activeFilter === lv}
            onClick={() => setFilter(lv)}
          >
            {lv}
          </button>
        ))}
      </div>

      <div className="ep-list">
        {visible.map(item => {
          const st = stateOf(item.id)
          const multi = item.answer.length > 1
          const status = progress[item.id]?.status ?? 'unseen'
          const graded = st.result !== null
          const answerText = item.answer
            .map(i => `${optionLetter(i)}. ${item.options[i] ?? ''}`)
            .join('；')

          return (
            <article
              key={item.id}
              className={'ep-item' + (status === 'mastered' ? ' ep-item-ok' : '')}
            >
              <div className="ep-item-top">
                <span className={'ep-src ep-src-' + item.sourceType}>
                  {sourceLabel(item.sourceType)}
                </span>
                <i className={'ep-lvl ep-lvl-' + item.level.toLowerCase()}>{item.level}</i>
                <span className={'ep-badge ep-badge-' + status}>{STATUS_LABEL[status]}</span>
              </div>

              <p className="ep-meta">
                {item.label} · {item.region} · {item.year} 年 · {multi ? '多选' : '单选'}
              </p>
              <p className="ep-prompt">
                <Text text={item.prompt} />
              </p>
              {item.hint && (
                <p className="ep-hint">
                  <b>提示</b>
                  <Text text={item.hint} />
                </p>
              )}

              <div className="ep-options" role="group" aria-label={multi ? '多选选项' : '单选选项'}>
                {item.options.map((option, i) => {
                  const chosen = st.selected.includes(i)
                  const isAnswer = item.answer.includes(i)
                  let cls = 'ep-opt'
                  if (graded) {
                    if (isAnswer) cls += ' ep-opt-correct'
                    else if (chosen) cls += ' ep-opt-wrong'
                  } else if (chosen) {
                    cls += ' ep-opt-selected'
                  }
                  return (
                    <button
                      key={i}
                      type="button"
                      className={cls}
                      aria-pressed={chosen}
                      onClick={() => pickOption(item, i)}
                    >
                      <i className={'ep-mark' + (multi ? '' : ' ep-mark-single')}>
                        {chosen ? '✓' : ''}
                      </i>
                      <span className="ep-opt-text">
                        <Text text={option} />
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className="ep-actions">
                {multi && (
                  <button
                    type="button"
                    className="ep-submit"
                    disabled={st.selected.length === 0}
                    onClick={() => submitMulti(item)}
                  >
                    提交作答
                  </button>
                )}
                <button
                  type="button"
                  className="ep-sol-btn"
                  aria-expanded={st.openSolution}
                  aria-controls={'ep-sol-' + item.id}
                  onClick={() => toggleSolution(item)}
                >
                  {st.openSolution ? '收起解析' : '查看解析'}
                </button>
                <button type="button" className="ep-reset" onClick={() => resetItem(item)}>
                  重置本题
                </button>
              </div>

              {graded && (
                <p className={'ep-feedback ' + (st.result === 'correct' ? 'ep-ok' : 'ep-no')} role="status">
                  {st.result === 'correct'
                    ? status === 'mastered'
                      ? '独立答对，本题已过关。'
                      : '答对了。因为看过解析，本题记为待巩固。'
                    : '这次没答对，可以先看解析，再点选项重试。'}
                </p>
              )}

              {/* 解析面板常驻 DOM，只切 visible 状态，保证 aria-controls 始终指向存在的节点 */}
              <div className="ep-sol" id={'ep-sol-' + item.id} hidden={!st.openSolution}>
                <h4 className="ep-sol-title">解析</h4>
                <ol className="ep-steps">
                  {item.steps.map((step, i) => (
                    <li key={i}>
                      <Text text={step} />
                    </li>
                  ))}
                </ol>
                <p className="ep-answer">
                  <b>答案</b>
                  <Text text={answerText} />
                </p>
                <p className="ep-conclusion">
                  <b>结论</b>
                  <Text text={item.conclusion} />
                </p>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

export default ExamPractice
