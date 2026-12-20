import type { ErrorTagId, ErrorTagMeta } from '../platform/schema'

export const CONIC_ERROR_TAGS: Record<ErrorTagId, ErrorTagMeta> = {
  'conic.geometry': {
    id: 'conic.geometry',
    subject: 'math',
    label: '几何量与定义（a/b/c/e/p）',
    shortLabel: '定义量',
    description: '半轴、焦距 2c 与半焦距 c、椭圆/双曲线最大量、离心率公式及抛物线 p/2 混淆。',
    remedyLessonId: 'axes',
  },
  'conic.setup': {
    id: 'conic.setup',
    subject: 'math',
    label: '代点、标准型与联立消元',
    shortLabel: '列式消元',
    description: '代点漏平方、系数化分母倒置、直线代入展开漏交叉项。',
    remedyLessonId: 'point24',
  },
  'conic.discriminant': {
    id: 'conic.discriminant',
    subject: 'math',
    label: '判别式 Δ 与存在性边界',
    shortLabel: '判别式 Δ',
    description: '忘记先验 Δ>0、相交/相切/相离条件混淆或忽略二次项系数为零的退化情况。',
    remedyLessonId: 'lineConic',
  },
  'conic.vietaChord': {
    id: 'conic.vietaChord',
    subject: 'math',
    label: '韦达代换与弦长/面积公式',
    shortLabel: '韦达弦长',
    description: '两根和漏负号、弦长漏乘 √(1+k²)、差平方展开错误或面积距离抵消混乱。',
    remedyLessonId: 'vietaChord',
  },
  'conic.invariant': {
    id: 'conic.invariant',
    subject: 'math',
    label: '定点消参与定值证明翻译',
    shortLabel: '定点定值',
    description: '按参数归类符号出错、把特例猜想当作严格证明、斜率积定值公式混淆。',
    remedyLessonId: 'conicFixed',
  },
  'sets.operation': {
    id: 'sets.operation',
    subject: 'math',
    label: '集合运算与边界端点',
    shortLabel: '集合运算',
    description: '交集并集混淆、补集漏全集范围、不等式端点开闭与定义域限制遗漏。',
    remedyLessonId: 'sets',
  },
  'sets.inclusion': {
    id: 'sets.inclusion',
    subject: 'math',
    label: '子集关系与空集陷阱',
    shortLabel: '子集空集',
    description: '含参数子集忘记讨论空集、子集与真子集个数公式 2^n / 2^n-1 混淆。',
    remedyLessonId: 'subset',
  },
  'sets.logic': {
    id: 'sets.logic',
    subject: 'math',
    label: '充分必要条件与量词否定',
    shortLabel: '充要量词',
    description: '小范围推大范围方向颠倒、全称/存在量词否定时忘记同时改变量词与结论。',
    remedyLessonId: 'logicUse',
  },
}

export const LESSON_ERROR_TAGS: Record<string, ErrorTagId[]> = {
  axes: ['conic.geometry'],
  ellipse: ['conic.geometry'],
  focus26: ['conic.geometry', 'conic.setup'],
  point24: ['conic.setup', 'conic.geometry'],
  corner25: ['conic.geometry', 'conic.setup'],
  hyper: ['conic.geometry'],
  standard: ['conic.setup', 'conic.geometry'],
  parabola: ['conic.geometry', 'conic.setup'],
  lineConic: ['conic.setup', 'conic.discriminant'],
  vietaChord: ['conic.vietaChord', 'conic.discriminant'],
  conicFixed: ['conic.invariant', 'conic.vietaChord'],
  sets: ['sets.operation'],
  complement: ['sets.operation'],
  subset: ['sets.inclusion', 'sets.operation'],
  logicUse: ['sets.logic', 'sets.inclusion'],
}

export function getLessonErrorTags(lessonId: string): ErrorTagId[] {
  return LESSON_ERROR_TAGS[lessonId] || []
}
