// 纯 TS 计算引擎：函数、三角与指对零点（Node v24 原生 type-stripping 兼容，无 enum / 无外部依赖）

export interface Point2D {
  x: number
  y: number
}

export type QuadAxisCase = 'left' | 'mid-left' | 'mid-right' | 'right'

export interface QuadInput {
  a: number
  h: number
  k: number
  L: number
  R: number
}

export interface QuadResult {
  a: number
  h: number
  k: number
  L: number
  R: number
  axisCase: QuadAxisCase
  axisCaseText: string
  mid: number
  minPoint: Point2D
  maxPoint: Point2D
  minValue: number
  maxValue: number
  vertexInInterval: boolean
  discriminantNote: string
  sampleAll: Point2D[]
  sampleSeg: Point2D[]
}

export function evalQuad(x: number, a: number, h: number, k: number): number {
  const dx = x - h
  return a * dx * dx + k
}

export function simulateQuadInterval(input: QuadInput): QuadResult {
  const a = input.a
  const h = input.h
  const k = input.k
  const L = Math.min(input.L, input.R)
  const R = Math.max(input.L, input.R)
  const mid = (L + R) / 2
  const vertexInInterval = h >= L && h <= R

  let axisCase: QuadAxisCase
  let axisCaseText: string
  if (Math.abs(a) < 1e-9 || Math.abs(R - L) < 1e-9) {
    axisCase = 'mid-left'
    axisCaseText =
      Math.abs(a) < 1e-9
        ? '退化为常函数 (a = 0)：区间内恒为常数 k'
        : '区间退化为单点 (L = R)：最大最小值均为该点函数值'
  } else if (h <= L) {
    axisCase = 'left'
    axisCaseText = '对称轴在区间左侧 (h ≤ L)：区间内严格单调'
  } else if (Math.abs(h - mid) < 1e-9) {
    axisCase = 'mid-left'
    axisCaseText = '对称轴恰在区间中点 (h = mid)：两端点离轴等距，同时取另一端极值'
  } else if (h < mid) {
    axisCase = 'mid-left'
    axisCaseText = '对称轴在区间中点偏左 (L < h < mid)：顶点取极值，右端点离轴更远'
  } else if (h < R) {
    axisCase = 'mid-right'
    axisCaseText = '对称轴在区间中点偏右 (mid < h < R)：顶点取极值，左端点离轴更远'
  } else {
    axisCase = 'right'
    axisCaseText = '对称轴在区间右侧 (h ≥ R)：区间内严格单调'
  }

  const candidates: Point2D[] = [
    { x: L, y: evalQuad(L, a, h, k) },
    { x: R, y: evalQuad(R, a, h, k) },
  ]
  if (vertexInInterval) {
    candidates.push({ x: h, y: k })
  }

  let minPoint = candidates[0]
  let maxPoint = candidates[0]
  for (let i = 1; i < candidates.length; i++) {
    if (candidates[i].y < minPoint.y) minPoint = candidates[i]
    if (candidates[i].y > maxPoint.y) maxPoint = candidates[i]
  }

  let discriminantNote: string
  if (Math.abs(a) < 1e-9) {
    discriminantNote = `退化为常函数 f(x) = ${k.toFixed(2)}`
  } else if (a > 0) {
    discriminantNote =
      k < 0 ? '开口向上且 k < 0，全局有两个实根' : Math.abs(k) < 1e-6 ? '开口向上且与 x 轴相切（重根）' : '开口向上且 k > 0，恒大于 0'
  } else {
    discriminantNote =
      k > 0 ? '开口向下且 k > 0，全局有两个实根' : Math.abs(k) < 1e-6 ? '开口向下且与 x 轴相切（重根）' : '开口向下且 k < 0，恒小于 0'
  }

  const xMinPlot = -5
  const xMaxPlot = 5
  const stepsAll = 120
  const sampleAll: Point2D[] = []
  for (let i = 0; i <= stepsAll; i++) {
    const x = xMinPlot + ((xMaxPlot - xMinPlot) * i) / stepsAll
    sampleAll.push({ x, y: evalQuad(x, a, h, k) })
  }

  const stepsSeg = 60
  const sampleSeg: Point2D[] = []
  for (let i = 0; i <= stepsSeg; i++) {
    const x = L + ((R - L) * i) / stepsSeg
    sampleSeg.push({ x, y: evalQuad(x, a, h, k) })
  }

  return {
    a,
    h,
    k,
    L,
    R,
    axisCase,
    axisCaseText,
    mid,
    minPoint,
    maxPoint,
    minValue: minPoint.y,
    maxValue: maxPoint.y,
    vertexInInterval,
    discriminantNote,
    sampleAll,
    sampleSeg,
  }
}

export interface NikeInput {
  p: number
  xMin?: number
  xMax?: number
}

export interface NikeResult {
  p: number
  minX: number
  minY: number
  samples: Point2D[]
  asymptote: Point2D[]
  amgmText: string
}

export function simulateNike(input: NikeInput): NikeResult {
  const p = Math.max(0.25, input.p)
  const xMin = Math.max(0.15, input.xMin ?? 0.2)
  const xMax = Math.max(xMin + 1, input.xMax ?? 6)
  const minX = Math.sqrt(p)
  const minY = 2 * minX

  const samples: Point2D[] = []
  const steps = 120
  for (let i = 0; i <= steps; i++) {
    const x = xMin + ((xMax - xMin) * i) / steps
    samples.push({ x, y: x + p / x })
  }

  const asymptote: Point2D[] = [
    { x: 0, y: 0 },
    { x: xMax, y: xMax },
  ]

  return {
    p,
    minX,
    minY,
    samples,
    asymptote,
    amgmText: `x + ${p.toFixed(2)}/x ≥ 2√${p.toFixed(2)} = ${minY.toFixed(2)}，当且仅当 x = √${p.toFixed(2)} ≈ ${minX.toFixed(2)} 时取等`,
  }
}

export interface TrigInput {
  A: number
  omega: number
  phi: number
  B: number
  theta: number
}

export interface TrigResult {
  A: number
  omega: number
  phi: number
  B: number
  theta: number
  period: number
  phaseShift: number
  maxValue: number
  minValue: number
  sinTheta: number
  cosTheta: number
  circlePoint: Point2D
  waveX: number
  waveY: number
  samples: Point2D[]
}

export function simulateTrigWave(input: TrigInput): TrigResult {
  const A = input.A
  const omega = Math.max(0.25, Math.abs(input.omega))
  const phi = input.phi
  const B = input.B
  const theta = input.theta

  const period = (2 * Math.PI) / omega
  const phaseShift = -phi / omega
  const maxValue = B + Math.abs(A)
  const minValue = B - Math.abs(A)
  const cosTheta = Math.cos(theta)
  const sinTheta = Math.sin(theta)
  const waveX = (theta - phi) / omega
  const waveY = A * sinTheta + B

  const xMin = -Math.PI
  const xMax = 3 * Math.PI
  const steps = 180
  const samples: Point2D[] = []
  for (let i = 0; i <= steps; i++) {
    const x = xMin + ((xMax - xMin) * i) / steps
    samples.push({ x, y: A * Math.sin(omega * x + phi) + B })
  }

  return {
    A,
    omega,
    phi,
    B,
    theta,
    period,
    phaseShift,
    maxValue,
    minValue,
    sinTheta,
    cosTheta,
    circlePoint: { x: cosTheta, y: sinTheta },
    waveX,
    waveY,
    samples,
  }
}

export interface ExpLogInput {
  base: number
  c: number
  xMin?: number
  xMax?: number
}

export interface ExpLogResult {
  base: number
  c: number
  monotonicity: 'increasing' | 'decreasing'
  monotonicityText: string
  expSamples: Point2D[]
  logSamples: Point2D[]
  diffSamples: Point2D[]
  roots: number[]
  zeroCount: number
  zeroNote: string
}

function clampBaseAwayFromOne(raw: number): number {
  const clamped = Math.max(0.25, Math.min(3.5, raw))
  if (Math.abs(clamped - 1) < 0.08) {
    return clamped >= 1 ? 1.1 : 0.9
  }
  return clamped
}

function bisectRoot(f: (x: number) => number, left: number, right: number): number {
  let lo = left
  let hi = right
  let fLo = f(lo)
  for (let i = 0; i < 60; i++) {
    const mid = 0.5 * (lo + hi)
    const fMid = f(mid)
    if (Math.abs(fMid) < 1e-11 || hi - lo < 1e-10) return mid
    if ((fLo < 0 && fMid < 0) || (fLo > 0 && fMid > 0)) {
      lo = mid
      fLo = fMid
    } else {
      hi = mid
    }
  }
  return 0.5 * (lo + hi)
}

export function simulateExpLog(input: ExpLogInput): ExpLogResult {
  const base = clampBaseAwayFromOne(input.base)
  const c = input.c
  const lnA = Math.log(base)
  const increasing = base > 1

  const xMin = input.xMin ?? -3
  const xMax = input.xMax ?? 4.5
  const steps = 120

  const expSamples: Point2D[] = []
  const diffSamples: Point2D[] = []
  for (let i = 0; i <= steps; i++) {
    const x = xMin + ((xMax - xMin) * i) / steps
    const ex = Math.pow(base, x)
    expSamples.push({ x, y: ex })
    diffSamples.push({ x, y: ex - x - c })
  }

  const logSamples: Point2D[] = []
  const logMin = 0.06
  const logMax = 5.5
  for (let i = 0; i <= steps; i++) {
    const x = logMin + ((logMax - logMin) * i) / steps
    logSamples.push({ x, y: Math.log(x) / lnA })
  }

  // Find all real roots of g(x) = base^x - x - c = 0
  const g = (x: number) => Math.pow(base, x) - x - c
  const roots: number[] = []
  const addRoot = (r: number) => {
    if (!Number.isFinite(r)) return
    if (roots.every(existing => Math.abs(existing - r) > 1e-3)) {
      roots.push(r)
    }
  }

  const loBound = -12
  const hiBound = 16
  if (!increasing) {
    // 0 < a < 1: g'(x) = a^x ln(a) - 1 < 0 strictly decreasing => exactly 1 root
    let lo = loBound
    let hi = hiBound
    const minLo = Math.min(-60, -c - 20)
    const maxHi = Math.max(60, -c + 20)
    while (g(lo) < 0 && lo > minLo) lo -= 10
    while (g(hi) > 0 && hi < maxHi) hi += 10
    if (g(lo) >= 0 && g(hi) <= 0) {
      addRoot(bisectRoot(g, lo, hi))
    }
  } else {
    // a > 1: g''(x) > 0 strictly convex, unique global minimum at x* = -ln(ln(a)) / ln(a)
    const xStar = -Math.log(lnA) / lnA
    const gStar = g(xStar)
    const tol = 1e-9

    if (Math.abs(gStar) <= tol) {
      addRoot(xStar)
    } else if (gStar < 0) {
      // Left root in (-∞, xStar)
      let left = Math.min(loBound, xStar - 2)
      while (g(left) < 0 && left > xStar - 100) left -= 10
      if (g(left) >= 0) addRoot(bisectRoot(g, left, xStar))

      // Right root in (xStar, +∞)
      let right = Math.max(hiBound, xStar + 2)
      while (g(right) < 0 && right < xStar + 100) right += 10
      if (g(right) >= 0) addRoot(bisectRoot(g, xStar, right))
    }
  }

  roots.sort((u, v) => u - v)
  const zeroCount = roots.length

  let zeroNote: string
  if (!increasing) {
    zeroNote = `0 < a < 1 时 g(x) = aˣ − x − c 严格递减，恒有且仅有 1 个实根`
  } else if (zeroCount === 0) {
    zeroNote = `a > 1 时 g(x) 在驻点 x* 处取最小值且 > 0，无实根`
  } else if (zeroCount === 1) {
    zeroNote = `直线 y = x + c 与 y = aˣ 相切，恰好 1 个重根`
  } else {
    zeroNote = `直线 y = x + c 与 y = aˣ 相交于 2 点，共 2 个实根`
  }

  return {
    base,
    c,
    monotonicity: increasing ? 'increasing' : 'decreasing',
    monotonicityText: increasing ? '严格递增 (a > 1)' : '严格递减 (0 < a < 1)',
    expSamples,
    logSamples,
    diffSamples,
    roots,
    zeroCount,
    zeroNote,
  }
}
