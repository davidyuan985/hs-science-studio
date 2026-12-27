import { useEffect, useMemo, useState } from 'react'
import { Search, ListTree, ChevronRight, ArrowLeft, BookOpen } from 'lucide-react'
import type { KnowledgeModule, ModuleLesson } from '../platform/modules'
import type { SubjectId } from '../platform/schema'
import type { SubjectRoute } from '../platform/subjectCatalog'
import { SUBJECTS } from '../platform/subjects'
import { BRAND } from '../platform/brand'
import { Text } from '../ui'
import './home-dashboard.css'

export type HomeDashboardProps = {
  subject: SubjectId
  onSubjectChange: (s: SubjectId) => void
  route: SubjectRoute | null
  modules: KnowledgeModule[]
  selectedModuleId: string | null
  onSelectModule: (id: string | null) => void
  onOpenLesson: (lessonId: string) => void
  onOpenOutline: () => void
  searchQuery: string
  onSearchChange: (q: string) => void
  hotKeys: string[]
  searchHits: Array<{ id: string; name: string; sub: string; moduleTitle: string }>
}

/** 状态筛选键（持久化到 localStorage['hd-filter']） */
type FilterKey = 'all' | 'in_progress' | 'not_started' | 'completed' | 'with_exam'

/** 课时深度层级，跟随 ModuleLesson 的定义，不额外引入类型 */
type Level = ModuleLesson['level']

const FILTER_STORAGE_KEY = 'hd-filter'
const EMPTY_PROGRESS_HINT = '从 L1 定义开始'

const FILTERS: ReadonlyArray<{ key: FilterKey; label: string }> = [
  { key: 'all', label: '全部' },
  { key: 'in_progress', label: '进行中' },
  { key: 'not_started', label: '未开始' },
  { key: 'completed', label: '已完成' },
  { key: 'with_exam', label: '含真题' },
]

const STATUS_TEXT: Record<KnowledgeModule['status'], string> = {
  in_progress: '进行中',
  completed: '已完成',
  not_started: '未开始',
}

const LEVEL_GROUPS: ReadonlyArray<{ level: Level; label: string }> = [
  { level: 'L1', label: 'L1 基础与定义' },
  { level: 'L2', label: 'L2 核心方法与真题' },
  { level: 'L3', label: 'L3 二级结论与压轴' },
]

/** 预留学科（物理 / 化学 / 生物），直接从 SUBJECTS 读取，不在组件里硬编码 */
const RESERVED_SUBJECTS = Object.values(SUBJECTS).filter(subject => !subject.enabled)

function readStoredFilter(): FilterKey {
  try {
    const saved = localStorage.getItem(FILTER_STORAGE_KEY)
    if (saved && FILTERS.some(item => item.key === saved)) return saved as FilterKey
  } catch {
    /* 本地存储不可用时回落到「全部」 */
  }
  return 'all'
}

function matchesFilter(module: KnowledgeModule, key: FilterKey): boolean {
  if (key === 'all') return true
  if (key === 'with_exam') return module.examTotal > 0
  return module.status === key
}

function percentOf(done: number, total: number): number {
  if (!(total > 0)) return 0
  return Math.max(0, Math.min(100, Math.round((done / total) * 100)))
}

export function HomeDashboard({
  subject,
  onSubjectChange,
  route,
  modules,
  selectedModuleId,
  onSelectModule,
  onOpenLesson,
  onOpenOutline,
  searchQuery,
  onSearchChange,
  hotKeys,
  searchHits,
}: HomeDashboardProps) {
  const [filter, setFilter] = useState<FilterKey>(readStoredFilter)

  useEffect(() => {
    try {
      localStorage.setItem(FILTER_STORAGE_KEY, filter)
    } catch {
      /* 存不进去不影响本次浏览 */
    }
  }, [filter])

  const coreModules = useMemo(
    () => modules.filter(module => !module.isBridge),
    [modules],
  )

  const bridgeModules = useMemo(
    () => modules.filter(module => !!module.isBridge),
    [modules],
  )

  const stats = useMemo(
    () => ({
      modules: coreModules.length,
      active: coreModules.filter(module => module.status === 'in_progress').length,
      examMastered: coreModules.reduce((sum, module) => sum + module.examMastered, 0),
      examTotal: coreModules.reduce((sum, module) => sum + module.examTotal, 0),
      articles: coreModules.reduce((sum, module) => sum + module.articleCount, 0),
      labs: coreModules.reduce((sum, module) => sum + module.labCount, 0),
    }),
    [coreModules],
  )

  const counts = useMemo(() => {
    const next: Record<FilterKey, number> = {
      all: coreModules.length,
      in_progress: 0,
      not_started: 0,
      completed: 0,
      with_exam: 0,
    }
    for (const module of coreModules) {
      if (module.status === 'in_progress') next.in_progress += 1
      if (module.status === 'not_started') next.not_started += 1
      if (module.status === 'completed') next.completed += 1
      if (module.examTotal > 0) next.with_exam += 1
    }
    return next
  }, [coreModules])

  const visible = useMemo(
    () => coreModules.filter(module => matchesFilter(module, filter)),
    [coreModules, filter],
  )

  const selected = selectedModuleId
    ? modules.find(module => module.id === selectedModuleId) ?? null
    : null

  const levelGroups = useMemo(() => {
    const lessons = selected?.lessons ?? []
    return LEVEL_GROUPS.map(group => ({
      ...group,
      lessons: lessons.filter(lesson => lesson.level === group.level),
    })).filter(group => group.lessons.length > 0)
  }, [selected])

  const query = searchQuery.trim()
  const activeSubject = SUBJECTS[subject]

  /* ───────────── 态 2：模块内页 ───────────── */
  if (selected) {
    return (
      <div className="hd">
        <div className="hd-inner">
          <button type="button" className="hd-back" onClick={() => onSelectModule(null)}>
            <ArrowLeft size={17} aria-hidden="true" />
            返回全部模块
          </button>

          <header className="hd-detail-head">
            <p className="hd-detail-kicker">
              <BookOpen size={16} aria-hidden="true" />
              {activeSubject.name} · 知识模块
            </p>
            <h2 className="hd-detail-title">{selected.title}</h2>
            <p className="hd-detail-sub">{selected.subtitle}</p>
            <p className="hd-detail-desc">{selected.description}</p>
          </header>

          <ul className="hd-detail-stats" aria-label="模块统计">
            <li className="hd-dstat">
              <b>{selected.lessons.length}</b>
              <span>总节数</span>
            </li>
            <li className="hd-dstat">
              <b>{selected.articleCount}</b>
              <span>正文</span>
            </li>
            <li className="hd-dstat">
              <b>{selected.labCount}</b>
              <span>实验室</span>
            </li>
            <li className="hd-dstat">
              <b>
                {selected.examTotal > 0
                  ? `${selected.examMastered}/${selected.examTotal}`
                  : '—'}
              </b>
              <span>真题过关</span>
            </li>
          </ul>

          <p className="hd-status" role="status">
            共 {selected.lessons.length} 节，已学 {selected.readCount} 节
            {selected.examTotal > 0
              ? `，真题过关 ${selected.examMastered}/${selected.examTotal}`
              : ''}
          </p>

          {levelGroups.length === 0 && (
            <p className="hd-empty">这个模块暂时没有可学习的课时，换一个模块看看。</p>
          )}

          {levelGroups.map(group => (
            <section className="hd-level" key={group.level} aria-label={group.label}>
              <h3 className="hd-level-title">
                {group.label}
                <span className="hd-level-count">{group.lessons.length} 节</span>
              </h3>
              <ul className="hd-lessons">
                {group.lessons.map(lesson => (
                  <li key={lesson.id}>
                    <button
                      type="button"
                      className="hd-lesson"
                      data-lesson={lesson.id}
                      onClick={() => onOpenLesson(lesson.id)}
                    >
                      <span className="hd-lesson-main">
                        <span className="hd-lesson-name"><Text text={lesson.name} /></span>
                        {lesson.tip && <span className="hd-lesson-tip"><Text text={lesson.tip} /></span>}
                        {lesson.exam && <span className="hd-lesson-exam">{lesson.exam}</span>}
                        <span className="hd-lesson-tags">
                          {lesson.article && <i className="hd-tag hd-tag--text">正文</i>}
                          {lesson.lab && <i className="hd-tag hd-tag--lab">实验室</i>}
                          {lesson.examTotal > 0 && (
                            <i className="hd-tag hd-tag--exam">
                              真题 {lesson.examMastered}/{lesson.examTotal}
                            </i>
                          )}
                          {lesson.status && (
                            <i className="hd-tag hd-tag--status">{lesson.status}</i>
                          )}
                        </span>
                      </span>
                      <ChevronRight size={17} aria-hidden="true" className="hd-lesson-go" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    )
  }

  /* ───────────── 态 1：首页总览 ───────────── */
  return (
    <div className="hd">
      <div className="hd-inner">
        <header className="hd-hero">
          <nav className="hd-subjects" aria-label="切换学科">
            {Object.values(SUBJECTS).map(item => (
              <button
                key={item.id}
                type="button"
                className="hd-subject-tab"
                data-subject={item.id}
                aria-pressed={subject === item.id}
                disabled={!item.enabled}
                onClick={() => { if (item.enabled) onSubjectChange(item.id) }}
              >
                {item.shortName}
                {!item.enabled && <small className="hd-subject-soon">下一轮</small>}
              </button>
            ))}
          </nav>
          <p className="hd-brand-sub">{BRAND.subtitle}</p>
          <h2 className="hd-brand-name">{BRAND.name}</h2>
          <div className="hd-route">
            {route && (
              <>
                <span className="hd-route-label">推荐路线：</span>
                <button
                  type="button"
                  className="hd-route-btn"
                  disabled={!modules.some(m => m.id === route.firstModuleId)}
                  onClick={() => onSelectModule(route.firstModuleId)}
                >
                  {route.firstLabel}
                </button>
                <span className="hd-arrow" aria-hidden="true">→</span>
                <button
                  type="button"
                  className="hd-route-btn"
                  disabled={!modules.some(m => m.id === route.secondModuleId)}
                  onClick={() => onSelectModule(route.secondModuleId)}
                >
                  {route.secondLabel}
                </button>
              </>
            )}
            <button type="button" className="hd-hero-outline" onClick={onOpenOutline}>
              <ListTree size={17} aria-hidden="true" />
              全书总目录
            </button>
          </div>
        </header>

        <section className="hd-stats" aria-label="学习概览">
          <div className="hd-stat">
            <b className="hd-stat-value">{stats.modules}</b>
            <span className="hd-stat-label">知识模块</span>
          </div>
          <div className="hd-stat">
            <b className="hd-stat-value">{stats.active}</b>
            <span className="hd-stat-label">进行中模块</span>
          </div>
          <div className="hd-stat">
            <b className="hd-stat-value">
              {stats.examMastered}/{stats.examTotal}
            </b>
            <span className="hd-stat-label">已过关真题</span>
          </div>
          <div className="hd-stat">
            <b className="hd-stat-value">{stats.articles}</b>
            <span className="hd-stat-label">正文课时</span>
            <span className="hd-stat-sub">实验室 {stats.labs} 节</span>
          </div>
        </section>

        <section className="hd-search" role="search" aria-label="搜索课时">
          <div className="hd-searchbox">
            <Search size={17} aria-hidden="true" className="hd-search-icon" />
            <input
              className="hd-search-input"
              type="search"
              value={searchQuery}
              onChange={event => onSearchChange(event.target.value)}
              placeholder="搜索课时、模块或关键词，如：椭圆、韦达、导数"
              aria-label="搜索课时"
            />
            {searchQuery !== '' && (
              <button
                type="button"
                className="hd-search-clear"
                aria-label="清空搜索"
                onClick={() => onSearchChange('')}
              >
                ×
              </button>
            )}
          </div>

          {hotKeys.length > 0 && (
            <div className="hd-chips" role="group" aria-label="快捷搜索词">
              {hotKeys.map(key => (
                <button
                  key={key}
                  type="button"
                  className="hd-chip"
                  aria-pressed={searchQuery === key}
                  onClick={() => onSearchChange(key)}
                >
                  {key}
                </button>
              ))}
            </div>
          )}

          {query !== '' && (
            <ul className="hd-hits">
              {searchHits.length === 0 ? (
                <li className="hd-hits-empty">没有匹配的课时，换个关键词试试。</li>
              ) : (
                searchHits.map(hit => (
                  <li key={hit.id}>
                    <button
                      type="button"
                      className="hd-hit"
                      data-hit={hit.id}
                      onClick={() => onOpenLesson(hit.id)}
                    >
                      <span className="hd-hit-main">
                        <b className="hd-hit-name"><Text text={hit.name} /></b>
                        {hit.sub && <small className="hd-hit-sub"><Text text={hit.sub} /></small>}
                        {hit.moduleTitle && (
                          <small className="hd-hit-module">{hit.moduleTitle}</small>
                        )}
                      </span>
                      <ChevronRight size={17} aria-hidden="true" />
                    </button>
                  </li>
                ))
              )}
            </ul>
          )}
        </section>

        <div className="hd-filters" role="group" aria-label="按状态筛选知识模块">
          {FILTERS.map(item => (
            <button
              key={item.key}
              type="button"
              className="hd-filter"
              data-filter={item.key}
              aria-pressed={filter === item.key}
              onClick={() => setFilter(item.key)}
            >
              {item.label}
              <span className="hd-filter-count">{counts[item.key]}</span>
            </button>
          ))}
        </div>

        <p className="hd-status" role="status">
          共 {coreModules.length} 个高中核心模块，当前显示 {visible.length} 个
        </p>

        <section className="hd-grid-wrap" aria-label="知识模块">
          <h3 className="hd-section-title">{activeSubject.name} · 知识模块</h3>
          {visible.length === 0 ? (
            <p className="hd-empty">这个筛选下还没有模块，切回「全部」看看。</p>
          ) : (
            <div className="hd-grid">
              {visible.map(module => {
                const percent = percentOf(module.readCount, module.lessons.length)
                return (
                  <button
                    key={module.id}
                    type="button"
                    className="hd-card"
                    data-module={module.id}
                    data-status={module.status}
                    onClick={() => onSelectModule(module.id)}
                  >
                    <span className="hd-card-head">
                      <b className="hd-card-title">{module.title}</b>
                      <span className="hd-badge" data-status={module.status}>
                        <i className="hd-dot" aria-hidden="true" />
                        {STATUS_TEXT[module.status]}
                      </span>
                    </span>

                    <span className="hd-card-current">
                      <small className="hd-card-label">当前进度</small>
                      <span className="hd-card-value">
                        {module.currentLesson ? <Text text={module.currentLesson.name} /> : EMPTY_PROGRESS_HINT}
                      </span>
                    </span>

                    <span className="hd-tags">
                      {module.levels.map(level => (
                        <i key={level} className="hd-tag hd-tag--lv" data-lv={level}>
                          {level}
                        </i>
                      ))}
                      {module.articleCount > 0 && (
                        <i className="hd-tag hd-tag--text">正文 {module.articleCount}</i>
                      )}
                      {module.labCount > 0 && (
                        <i className="hd-tag hd-tag--lab">实验 {module.labCount}</i>
                      )}
                      {module.examTotal > 0 && (
                        <i className="hd-tag hd-tag--exam">真题 {module.examTotal}</i>
                      )}
                    </span>

                    <span className="hd-progress">
                      <span className="hd-progress-track" aria-hidden="true">
                        <span className="hd-progress-bar" style={{ width: `${percent}%` }} />
                      </span>
                      <span className="hd-progress-meta">
                        <span>
                          已学 {module.readCount} / {module.lessons.length} 节
                          {module.examTotal > 0
                            ? ` · 真题 ${module.examMastered}/${module.examTotal}`
                            : ''}
                        </span>
                        <span className="hd-go" aria-hidden="true">
                          →
                        </span>
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </section>

        {subject === 'math' && bridgeModules.length > 0 && (
          <details className="hd-reserved">
            <summary>
              可选衔接：计算与代数基础（{bridgeModules.reduce((n, m) => n + m.lessons.length, 0)} 节初中运算工具，默认折叠）
            </summary>
            <div className="hd-grid" style={{ marginTop: 12 }}>
              {bridgeModules.map(module => {
                const percent = percentOf(module.readCount, module.lessons.length)
                return (
                  <button
                    key={module.id}
                    type="button"
                    className="hd-card"
                    data-module={module.id}
                    data-status={module.status}
                    onClick={() => onSelectModule(module.id)}
                  >
                    <span className="hd-card-head">
                      <b className="hd-card-title">{module.title}</b>
                      <span className="hd-badge" data-status={module.status}>
                        <i className="hd-dot" aria-hidden="true" />
                        {STATUS_TEXT[module.status]}
                      </span>
                    </span>
                    <span className="hd-card-current">
                      <small className="hd-card-label">适用场景</small>
                      <span className="hd-card-value">{module.description}</span>
                    </span>
                    <span className="hd-progress">
                      <span className="hd-progress-track" aria-hidden="true">
                        <span className="hd-progress-bar" style={{ width: `${percent}%` }} />
                      </span>
                      <span className="hd-progress-meta">
                        <span>已学 {module.readCount} / {module.lessons.length} 节</span>
                        <span className="hd-go" aria-hidden="true">→</span>
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          </details>
        )}

        {RESERVED_SUBJECTS.length > 0 && (
          <details className="hd-reserved">
            <summary>
              预留学科：{RESERVED_SUBJECTS.map(subject => subject.shortName).join(' / ')}
            </summary>
            <ul className="hd-reserved-list">
              {RESERVED_SUBJECTS.map(subject => (
                <li key={subject.id} className="hd-reserved-item">
                  <b>{subject.name}</b>
                  <span className="hd-reserved-status">{subject.statusText}</span>
                  <small>{subject.description}</small>
                  <span className="hd-tags">
                    {subject.plannedModules.map(item => (
                      <i key={item} className="hd-tag hd-tag--plan">
                        {item}
                      </i>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </div>
  )
}

export default HomeDashboard
