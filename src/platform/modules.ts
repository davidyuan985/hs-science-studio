import { groups, mods, paths } from '../catalogData'
import { foundations } from '../foundations'
import { units } from '../units'
import { courses } from '../content'
import { parts } from '../courseParts'
import { getKnowledgeByLesson, knowledgeCards } from './knowledge'
import type { KnowledgeLevel, SubjectId } from './schema'
import { BIOLOGY_MODULES, CHEMISTRY_MODULES, PHYSICS_MODULES } from './subjectCatalog'
import { badge, progress as lessonProgress } from '../Foundation'
import { readExamProgress, summarizeExamItems } from '../adaptive/examProgress'
import { readCardMap } from '../adaptive/cardRead'

export type ModuleStatus = 'in_progress' | 'completed' | 'not_started'

export type ModuleLesson = {
  id: string
  name: string
  tip: string
  exam: string
  stage: number
  level: KnowledgeLevel
  levels: KnowledgeLevel[]
  lab: boolean
  article: boolean
  examTotal: number
  examMastered: number
  examReview: number
  status: string
  read: boolean
}

export type KnowledgeModule = {
  id: string
  title: string
  subtitle: string
  description: string
  lessons: ModuleLesson[]
  status: ModuleStatus
  currentLesson: ModuleLesson | null
  articleCount: number
  labCount: number
  readCount: number
  examTotal: number
  examMastered: number
  examReview: number
  levels: KnowledgeLevel[]
  isBridge?: boolean
}

const MODULE_META: Array<{ id: string; title: string; subtitle: string; description: string; isBridge?: boolean; match: (rawMod: string, id: string) => boolean }> = [
  {
    id: 'sets-logic',
    title: '集合与常用逻辑',
    subtitle: '必修一 · 第 1 章',
    description: '集合运算、补集与德·摩根律、含参子集空集陷阱、充要条件与量词否定。',
    match: (m, id) => m === '集合' || ['sets', 'complement', 'subset', 'logicUse'].includes(id),
  },
  {
    id: 'basics',
    title: '计算与代数基础',
    subtitle: '衔接基础 · 运算工具',
    description: '符号与分式运算、根式化简、展开因式分解与方程变形基本功。',
    isBridge: true,
    match: (m) => m === '计算基础' || m === '代数起步' || m === '几何起步' || m === '角度与弧度',
  },
  {
    id: 'sequence',
    title: '数列',
    subtitle: '选择性必修二 · 递推与求和',
    description: '等差等比通项与前 n 项和、递推转化、裂项相消与错位相减。',
    match: (m, id) => m.includes('数列') && id !== 'power' && id !== 'natural' && id !== 'input' && id !== 'rise' && id !== 'sign',
  },
  {
    id: 'functions',
    title: '函数与不等式',
    subtitle: '必修一 · 核心主线',
    description: '函数概念与性质、二次函数与一元二次不等式、指数与对数函数、基本不等式与比大小。',
    match: (m) => (m.includes('函数') && !m.includes('三角') && !m.includes('导数')) || m.includes('指数') || m.includes('不等式'),
  },
  {
    id: 'derivative',
    title: '导数及其应用',
    subtitle: '选择性必修二 · 压轴工具',
    description: '割线与切线、单调性与极值最值、公切线、参变分离与零点讨论。',
    match: (m) => m.includes('导数'),
  },
  {
    id: 'trig',
    title: '三角函数与解三角形',
    subtitle: '必修一/二 · 周期与几何',
    description: '单位圆正弦曲线、二倍角与和差公式、正余弦定理与面积综合。',
    match: (m) => m.includes('三角'),
  },
  {
    id: 'vector-complex',
    title: '平面向量与复数',
    subtitle: '必修二 · 代数几何桥梁',
    description: '坐标与向量线性运算、延长线与投影、复数四则与几何意义。',
    match: (m) => m.includes('向量') || m.includes('复数'),
  },
  {
    id: 'solid-geo',
    title: '立体几何',
    subtitle: '必修二 · 空间与法向量',
    description: '线面平行与垂直判定、空间建系法向量、二面角、距离与外接球。',
    match: (m) => m.includes('立体几何') || m.includes('空间'),
  },
  {
    id: 'conics',
    title: '解析几何与圆锥曲线',
    subtitle: '选择性必修一 · 三联动实验',
    description: '圆、椭圆、双曲线、抛物线标准方程、焦点三角形、韦达弦长与定点定值。',
    match: (m, id) => m.includes('椭圆') || m.includes('双曲线') || m.includes('抛物线') || m.includes('解析几何') || m.includes('圆锥曲线') || ['axes', 'ellipse', 'focus26', 'point24', 'corner25', 'hyper', 'standard', 'parabola', 'lineConic', 'vietaChord', 'conicFixed', 'circle'].includes(id),
  },
  {
    id: 'prob-stat',
    title: '概率与统计',
    subtitle: '必修二 / 选必三 · 建模与分布',
    description: '统计读表、古典概型、排列组合、分布列与期望、正态分布与卡方检验。',
    match: (m) => m.includes('概率') || m.includes('统计'),
  },
  {
    id: 'topics',
    title: '换元与探究专题',
    subtitle: '综合迁移 · 跨章节方法',
    description: '换元法、图像构造与综合迁移探究专题。',
    match: () => true,
  },
]

const staticLabIds = new Set<string>(Object.keys(mods))
function hasLabForLesson(id: string): boolean {
  return staticLabIds.has(id) || !!getKnowledgeByLesson(id)?.labMode
}

function levelFromStage(stage: number): KnowledgeLevel {
  if (stage <= 1) return 'L1'
  if (stage <= 3) return 'L2'
  return 'L3'
}

function titleOf(id: string): string {
  const fromCourse = courses.find(c => c.id === id)?.title
  const fromPart = parts.find(p => p[0] === id)?.[1]
  return mods[id]?.[0] || foundations[id]?.name || units[id]?.name || fromCourse || fromPart || getKnowledgeByLesson(id)?.title || id
}

function tipOf(id: string): string {
  const u = foundations[id] || units[id]
  return mods[id]?.[1] || u?.aim || plainTip(getKnowledgeByLesson(id)?.intuition || '')
}

function examOf(id: string): string {
  const u = foundations[id] || units[id]
  return mods[id]?.[2] || u?.exam || getKnowledgeByLesson(id)?.chapter || ''
}

export function buildModules(): KnowledgeModule[] {
  const examMap = readExamProgress()
  const readMap = readCardMap()
  const buckets = new Map<string, ModuleLesson[]>()
  for (const meta of MODULE_META) buckets.set(meta.id, [])

  const seen = new Set<string>()
  const add = (id: string, rawMod: string, stage: number) => {
    if (seen.has(id)) return
    seen.add(id)
    const card = getKnowledgeByLesson(id)
    const exam = summarizeExamItems(card?.examItems, examMap)
    const prog = lessonProgress(id)
    const statusText = badge(id)
    const read = (prog.step ?? -1) >= 0 || !!prog.due || !!readMap[id] || exam.mastered > 0 || exam.review > 0
    const lvlList: KnowledgeLevel[] = card?.levels?.length
      ? card.levels
      : [levelFromStage(stage)]
    const primaryLevel: KnowledgeLevel = levelFromStage(stage)
    const entry: ModuleLesson = {
      id,
      name: titleOf(id),
      tip: tipOf(id),
      exam: examOf(id),
      stage,
      level: primaryLevel,
      levels: lvlList,
      lab: hasLabForLesson(id),
      article: (card?.sections?.length ?? 0) > 0,
      examTotal: exam.total,
      examMastered: exam.mastered,
      examReview: exam.review,
      status: statusText,
      read,
    }
    const target = MODULE_META.find(m => m.match(rawMod, id)) || MODULE_META[MODULE_META.length - 1]
    buckets.get(target.id)!.push(entry)
  }

  groups.forEach((secList, stage) => {
    for (const [rawMod, ids] of secList) {
      for (const id of ids) add(id, rawMod, stage)
    }
  })
  for (const list of paths) {
    for (const [, , ids] of list) {
      for (const id of ids) add(id, '换元与探究专题', 3)
    }
  }
  for (const card of knowledgeCards) {
    if (card.subject === 'math') add(card.lessonId, card.module, card.stage)
  }

  return MODULE_META
    .map(meta => {
      const lessons = buckets.get(meta.id) || []
      const articleCount = lessons.filter(l => l.article).length
      const labCount = lessons.filter(l => l.lab).length
      const readCount = lessons.filter(l => l.read).length
      const examTotal = lessons.reduce((n, l) => n + l.examTotal, 0)
      const examMastered = lessons.reduce((n, l) => n + l.examMastered, 0)
      const examReview = lessons.reduce((n, l) => n + l.examReview, 0)
      const levelSet = new Set<KnowledgeLevel>()
      for (const l of lessons) for (const lv of l.levels) levelSet.add(lv)
      const levels = (['L1', 'L2', 'L3'] as KnowledgeLevel[]).filter(lv => levelSet.has(lv))

      const isCompleted = lessons.length > 0 && readCount === lessons.length && (examTotal === 0 || examMastered === examTotal)
      const status: ModuleStatus = isCompleted
        ? 'completed'
        : (readCount > 0 || examMastered > 0 || examReview > 0)
          ? 'in_progress'
          : 'not_started'

      const currentLesson = lessons.find(l => l.read && l.examReview > 0)
        || lessons.find(l => l.read)
        || null

      return {
        id: meta.id,
        title: meta.title,
        subtitle: meta.subtitle,
        description: meta.description,
        lessons,
        status,
        currentLesson,
        articleCount,
        labCount,
        readCount,
        examTotal,
        examMastered,
        examReview,
        levels: levels.length ? levels : (['L1'] as KnowledgeLevel[]),
        isBridge: meta.isBridge,
      }
    })
    .filter(m => m.lessons.length > 0)
}

function plainTip(raw: string, maxLen = 44): string {
  const clean = raw
    .replace(/\\(?:mathrm|text|textbf|mathbf)\{([^}]*)\}/g, '$1')
    .replace(/\\(?:frac|dfrac)\{([^}]*)\}\{([^}]*)\}/g, '$1/$2')
    .replace(/\\(?:to|rightarrow|Rightarrow)/g, '→')
    .replace(/\\(?:le|leq)/g, '≤')
    .replace(/\\(?:ge|geq)/g, '≥')
    .replace(/\\times/g, '×')
    .replace(/\\cdot/g, '·')
    .replace(/\\[,;! ]/g, '')
    .replace(/\\[a-zA-Z]+/g, '')
    .replace(/[$^{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return clean.length > maxLen ? clean.slice(0, maxLen) + '…' : clean
}

export function buildModulesFor(subject: SubjectId): KnowledgeModule[] {
  if (subject === 'math') return buildModules()
  const metaList =
    subject === 'physics'
      ? PHYSICS_MODULES
      : subject === 'chemistry'
        ? CHEMISTRY_MODULES
        : subject === 'biology'
          ? BIOLOGY_MODULES
          : []
  if (!metaList.length) return []

  const examMap = readExamProgress()
  const readMap = readCardMap()

  return metaList
    .map(meta => {
      const cards = knowledgeCards.filter(card => card.subject === subject && card.module === meta.title)
      const lessons: ModuleLesson[] = cards.map(card => {
        const exam = summarizeExamItems(card.examItems, examMap)
        const isRead = !!readMap[card.lessonId] || exam.mastered > 0 || exam.review > 0
        const lvlList: KnowledgeLevel[] = card.levels?.length ? card.levels : [levelFromStage(card.stage)]
        const tip = plainTip(card.intuition || '')
        return {
          id: card.lessonId,
          name: card.title,
          tip,
          exam: card.chapter,
          stage: card.stage,
          level: levelFromStage(card.stage),
          levels: lvlList,
          lab: !!card.labMode,
          article: (card.sections?.length ?? 0) > 0,
          examTotal: exam.total,
          examMastered: exam.mastered,
          examReview: exam.review,
          status: isRead ? '已读' : '',
          read: isRead,
        }
      })
      const articleCount = lessons.filter(l => l.article).length
      const labCount = lessons.filter(l => l.lab).length
      const readCount = lessons.filter(l => l.read).length
      const examTotal = lessons.reduce((n, l) => n + l.examTotal, 0)
      const examMastered = lessons.reduce((n, l) => n + l.examMastered, 0)
      const examReview = lessons.reduce((n, l) => n + l.examReview, 0)
      const levelSet = new Set<KnowledgeLevel>()
      for (const l of lessons) for (const lv of l.levels) levelSet.add(lv)
      const levels = (['L1', 'L2', 'L3'] as KnowledgeLevel[]).filter(lv => levelSet.has(lv))

      const isCompleted = lessons.length > 0 && readCount === lessons.length && (examTotal === 0 || examMastered === examTotal)
      const status: ModuleStatus = isCompleted
        ? 'completed'
        : (readCount > 0 || examMastered > 0 || examReview > 0)
          ? 'in_progress'
          : 'not_started'
      const currentLesson = lessons.find(l => l.read && l.examReview > 0)
        || lessons.find(l => l.read)
        || null

      return {
        id: meta.id,
        title: meta.title,
        subtitle: meta.subtitle,
        description: meta.description,
        lessons,
        status,
        currentLesson,
        articleCount,
        labCount,
        readCount,
        examTotal,
        examMastered,
        examReview,
        levels: levels.length ? levels : (['L1'] as KnowledgeLevel[]),
      }
    })
    .filter(m => m.lessons.length > 0)
}
