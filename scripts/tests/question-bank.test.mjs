import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildLessonQuestions,
  computeTierStats,
  filterBankQuestions,
  mergeUnifiedQuestions,
  pickQuizSet,
} from '../../src/platform/questionBank.ts'
import { parseTheoremTokens } from '../../src/platform/freeResponseBank.ts'
import { filterMnemonics, getMnemonicsForLesson } from '../../src/platform/mnemonicBank.ts'

function mkExam(id, level, answer, prompt = `Prompt ${id}`) {
  return {
    id,
    year: 2024,
    region: '全国卷',
    sourceType: 'adapted',
    label: '2024 全国卷改编',
    level,
    prompt,
    options: ['A', 'B', 'C', 'D'],
    answer,
    steps: ['step 1'],
    conclusion: 'done',
  }
}

test('questionBank: buildLessonQuestions & mergeUnifiedQuestions deduplicate preserving lesson meta', () => {
  const cards = [
    {
      id: 'c1',
      subject: 'math',
      module: '函数',
      lessonId: 'quad',
      title: '二次函数最值',
      chapter: '函数',
      stage: 1,
      formulas: [],
      intuition: '',
      boundaries: [],
      commonMistakes: [],
      prerequisites: [],
      errorTags: [],
      example: { prompt: '', steps: [], answer: '' },
      labMode: 'math-func-trig',
      examItems: [mkExam('q1', 'L1', [0]), mkExam('q2', 'L3', [0, 2], '（多选）Q2')],
    },
  ]
  const lesson = buildLessonQuestions(cards, 'math', () => ({ id: 'functions', title: '函数与不等式' }))
  assert.equal(lesson.length, 2)
  assert.equal(lesson[0].origin, 'lesson')
  assert.equal(lesson[0].hasLab, true)
  assert.equal(lesson[0].lessonId, 'quad')

  const bank = [
    { ...mkExam('q1', 'L1', [0]), subject: 'math', moduleId: 'functions', moduleTitle: '函数与不等式', origin: 'bank' },
    { ...mkExam('q3', 'L2', [1]), subject: 'math', moduleId: 'functions', moduleTitle: '函数与不等式', origin: 'bank' },
  ]
  const merged = mergeUnifiedQuestions(lesson, bank)
  assert.equal(merged.length, 3)
  assert.equal(merged.find(q => q.id === 'q1')?.origin, 'lesson')
  assert.equal(merged.find(q => q.id === 'q3')?.origin, 'bank')
})

test('questionBank: filterBankQuestions, computeTierStats & pickQuizSet', () => {
  const items = [
    ...Array.from({ length: 6 }, (_, i) => ({
      ...mkExam(`l1-${i}`, 'L1', [0], `基础题 ${i}`),
      subject: 'chemistry',
      moduleId: 'chem-structure',
      moduleTitle: '物质结构',
      origin: i < 2 ? 'lesson' : 'bank',
    })),
    ...Array.from({ length: 6 }, (_, i) => ({
      ...mkExam(`l2-${i}`, 'L2', i === 0 ? [0, 2] : [1], `中档题 ${i}`),
      subject: 'chemistry',
      moduleId: 'chem-organic',
      moduleTitle: '有机化学',
      origin: 'bank',
    })),
    ...Array.from({ length: 4 }, (_, i) => ({
      ...mkExam(`l3-${i}`, 'L3', [2, 3], `压轴题 ${i}`),
      subject: 'chemistry',
      moduleId: 'chem-organic',
      moduleTitle: '有机化学',
      origin: 'lesson',
    })),
  ]
  const progress = { 'l1-0': { status: 'mastered' }, 'l2-0': { status: 'review' } }

  const stats = computeTierStats(items, progress)
  assert.equal(stats.total, 16)
  assert.equal(stats.mastered, 1)
  assert.equal(stats.review, 1)
  assert.equal(stats.byLevel.L1.total, 6)
  assert.equal(stats.byLevel.L2.total, 6)
  assert.equal(stats.byLevel.L3.total, 4)
  assert.equal(stats.lessonCount, 6)
  assert.equal(stats.bankCount, 10)
  assert.equal(stats.multiCount, 5)

  assert.equal(filterBankQuestions(items, { level: 'L3' }, progress).length, 4)
  assert.equal(filterBankQuestions(items, { questionType: 'multi' }, progress).length, 5)
  assert.equal(filterBankQuestions(items, { origin: 'lesson' }, progress).length, 6)
  assert.equal(filterBankQuestions(items, { status: 'review' }, progress).length, 1)
  assert.equal(filterBankQuestions(items, { query: '压轴题 2' }, progress).length, 1)

  const deterministicRng = () => 0.42
  assert.equal(pickQuizSet(items, 'l1-5', deterministicRng).length, 5)
  assert.equal(pickQuizSet(items, 'l2-5', deterministicRng).length, 5)
  assert.equal(pickQuizSet(items, 'l3-3', deterministicRng).length, 3)
  const mix = pickQuizSet(items, 'mix-10', deterministicRng)
  assert.equal(mix.length, 10)
  assert.equal(mix.filter(q => q.level === 'L1').length, 3)
  assert.equal(mix.filter(q => q.level === 'L2').length, 5)
  assert.equal(mix.filter(q => q.level === 'L3').length, 2)
})

test('freeResponseBank: parseTheoremTokens parses inline theorem links cleanly', () => {
  const segs = parseTheoremTokens('由[[thm:derivMono|导数与单调性判定]]得 $f\'(x)>0$，再由[[thm:vietaChord|韦达定理]]收尾。')
  assert.equal(segs.length, 5)
  assert.deepEqual(segs[1], { kind: 'theorem', lessonId: 'derivMono', label: '导数与单调性判定' })
  assert.deepEqual(segs[3], { kind: 'theorem', lessonId: 'vietaChord', label: '韦达定理' })
  assert.equal(segs[0].kind, 'text')
  assert.equal(segs[4].kind, 'text')
})

test('mnemonicBank: filterMnemonics & getMnemonicsForLesson match primary and related lessons', () => {
  const sample = [
    {
      id: 'm1', subject: 'math', module: '三角函数与解三角形', lessonId: 'addition', relatedLessonIds: ['wave'],
      phrase: '奇变偶不变，符号看象限', shortTag: '诱导公式', formula: '', breakdown: ['k奇变偶不变'], pitfall: '', quickCheck: { q: 'q1', a: 'a1' },
    },
    {
      id: 'm2', subject: 'biology', module: '稳态与调节', lessonId: 'bio-nerve', relatedLessonIds: [],
      phrase: '全或无', shortTag: '动作电位', formula: '', breakdown: ['阈上刺激'], pitfall: '', quickCheck: { q: 'q2', a: 'a2' },
    },
  ]
  const prog = { m1: 'known' }
  assert.equal(filterMnemonics(sample, { query: '全或无' }, prog).length, 1)
  assert.equal(filterMnemonics(sample, { status: 'known' }, prog).length, 1)
  assert.equal(filterMnemonics(sample, { status: 'review' }, prog).length, 0)
  assert.equal(getMnemonicsForLesson(sample, 'wave').length, 1)
  assert.equal(getMnemonicsForLesson(sample, 'addition')[0].id, 'm1')
})
