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
  'sets.operation': {
    id: 'probe-sets-operation',
    tag: 'sets.operation',
    question: '设 A = [1, 4]，B = (2, 5)，则 A ∩ B 是哪个区间？',
    options: ['(2, 4]', '[2, 4]'],
    correct: 0,
    yes: '端点开闭判断准确：交集取严，2 不在 B 中所以不能取闭。',
    no: '交集要求同时满足 A 和 B。虽然 2 ∈ A，但 2 ∉ B，所以左端点必须是开区间 (2, 4]。',
    target: 'sets',
  },
  'sets.inclusion': {
    id: 'probe-sets-inclusion',
    tag: 'sets.inclusion',
    question: '若含参集合 B 满足 B ⊆ A，首先必须讨论哪种特殊情况？',
    options: ['B = ∅（空集）', 'B = A（相等）'],
    correct: 0,
    yes: '好习惯！空集是任何集合的子集，不先讨论 B = ∅ 最容易漏解。',
    no: '含参子集的第一步永远是检查 B = ∅；空集满足 ∅ ⊆ A，漏讨论就会丢掉一截参数范围。',
    target: 'subset',
  },
  'sets.logic': {
    id: 'probe-sets-logic',
    tag: 'sets.logic',
    question: '“∀x ∈ R，x² ≥ 0”的否定应该写成什么？',
    options: ['∃x ∈ R，x² < 0', '∀x ∈ R，x² < 0'],
    correct: 0,
    yes: '量词否定掌握到位：全称 ∀ 改存在 ∃，同时把结论 ≥ 改成 <。',
    no: '量词命题的否定要“改量词 + 否结论”：∀ 必须改成 ∃，所以是 ∃x ∈ R，x² < 0。',
    target: 'logicUse',
  },
  'func.core': {
    id: 'probe-func-core',
    tag: 'func.core',
    question: '用基本不等式求 x + 4/x (x > 0) 的最小值时，必须同时检查什么？',
    options: ['等号成立条件 x = 2 在定义域内', '只要 x > 0 就一定取到最小值'],
    correct: 0,
    yes: '正确！一正二定三相等，缺了“三相等”容易得到偏小的假最值。',
    no: '必须验证等号成立条件 x = 4/x，即 x = 2 ∈ (0, +∞)，否则只能说明下界。',
    target: 'amgm',
  },
  'deriv.analysis': {
    id: 'probe-deriv-analysis',
    tag: 'deriv.analysis',
    question: '曲线 y = f(x) “过点 P 的切线”与“在点 P 处的切线”有什么区别？',
    options: ['过点 P 时 P 不一定是切点，需另设切点 x₀', '两者完全等价，都直接代入 x_P 求导'],
    correct: 0,
    yes: '概念非常清楚！过点问题先设切点 (x₀, f(x₀))，切线条数由方程解的个数决定。',
    no: '只有“在点 P 处”才能直接用 f′(x_P)；“过点 P”时 P 可能不在曲线上或不是切点，必须另设切点。',
    target: 'tangent',
  },
  'seq.method': {
    id: 'probe-seq-method',
    tag: 'seq.method',
    question: '已知前 n 项和 Sₙ 求通项 aₙ 时，用 Sₙ − Sₙ₋₁ 得到的式子对哪个 n 必须单独检验？',
    options: ['n = 1', 'n = 2'],
    correct: 0,
    yes: '好习惯！Sₙ − Sₙ₋₁ 仅在 n ≥ 2 时有效，若 n = 1 不符合必须写成分段通项。',
    no: '当 n = 1 时 S₀ 未定义，必须单独计算 a₁ = S₁ 并核对是否满足通项公式。',
    target: 'sumDiff',
  },
  'trig.transform': {
    id: 'probe-trig-transform',
    tag: 'trig.transform',
    question: '由 y = sin x 得到 y = sin(2x + π/3)，若“先伸缩后平移”，应该向左平移多少？',
    options: ['π/6', 'π/3'],
    correct: 0,
    yes: '精准！先伸缩得到 sin(2x)，再用 x + π/6 替换 x 才能得到 sin(2(x + π/6)) = sin(2x + π/3)。',
    no: '平移只作用在 x 本身上：sin(2(x + π/6)) = sin(2x + π/3)，所以应向左平移 π/6。',
    target: 'wave',
  },
}
