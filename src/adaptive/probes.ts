import type { ErrorTagId } from '../platform/schema'

export type DiagnosticProbe = {
  id: string
  tag: ErrorTagId
  question: string
  options: [string, string]
  correct: number
  yes: string
  no: string
  target: string
}

export const CONIC_PROBES: Record<ErrorTagId, DiagnosticProbe> = {
  'conic.geometry': {
    id: 'probe-conic-geometry',
    tag: 'conic.geometry',
    question: '横放椭圆两个焦点分别在 (−2, 0) 和 (2, 0)，半焦距 c 是多少？',
    options: ['2', '4'],
    correct: 0,
    yes: '距离量读对了。再核对题目给的是半轴还是分母平方量（a²/b²），以及双曲线里最大的是 c。',
    no: '焦距 2c 才是两焦点总距离；半焦距 c 只量从中心到一个焦点的距离，所以 c = 2。',
    target: 'axes',
  },
  'conic.setup': {
    id: 'probe-conic-setup',
    tag: 'conic.setup',
    question: '把点 (3, 1) 代入标准椭圆 x²/a² + y²/b² = 1（已知 b=2），y 这一项是多少？',
    options: ['1/2', '1/4'],
    correct: 1,
    yes: '代入平方没问题。继续检查系数化分母时是否取了倒数（例如 4x² 的分母是 1/4）。',
    no: '分母是 b² = 4，分子是 y² = 1，所以该项是 1/4 而不是 1/2。',
    target: 'point24',
  },
  'conic.discriminant': {
    id: 'probe-conic-discriminant',
    tag: 'conic.discriminant',
    question: '直线与椭圆联立得到一元二次方程，如果判别式 Δ < 0，图上有几个交点？',
    options: ['0 个（相离）', '2 个（仍可套韦达）'],
    correct: 0,
    yes: '判断准确。做弦长或定值前，记得先写 Δ > 0 确定参数存在区间。',
    no: 'Δ < 0 表示方程无实根，几何上直线已经离开椭圆，此时套韦达会算出虚数交点。',
    target: 'lineConic',
  },
  'conic.vietaChord': {
    id: 'probe-conic-vietaChord',
    tag: 'conic.vietaChord',
    question: '斜率 k = 1 的直线上两交点横坐标差 |x₁ − x₂| = 2，真实弦长 |AB| 是多少？',
    options: ['2', '2√2'],
    correct: 1,
    yes: '没有漏掉斜率因子 √(1+k²)。接下来再检查两根和 x₁+x₂ = −B/A 的负号。',
    no: '2 只是水平投影 |x₁−x₂|；斜弦是直角三角形斜边，必须乘 √(1+k²) = √2。',
    target: 'vietaChord',
  },
  'conic.invariant': {
    id: 'probe-conic-invariant',
    tag: 'conic.invariant',
    question: '含参直线 y = k(x + 2) − 1 无论 k 取何值都过哪一点？',
    options: ['(−2, −1)', '(2, −1)'],
    correct: 0,
    yes: '消参符号准确。记得写解答题时，猜出定点后仍要用韦达定理完成一般化证明。',
    no: '要消去 k 需令括号 x + 2 = 0，解得 x = −2，此时 y = −1，定点是 (−2, −1)。',
    target: 'conicFixed',
  },
}
