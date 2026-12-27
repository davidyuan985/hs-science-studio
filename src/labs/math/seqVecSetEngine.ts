// 纯 TS 计算引擎：数列递推蛛网图、平面向量/复数与区间集合逻辑（Node v24 原生 type-stripping 兼容）

export interface SequenceInput {
  p: number
  q: number
  a1: number
  count?: number
}

export interface SequenceTerm {
  n: number
  a: number
  S: number
}

export interface CobwebSegment {
  x1: number
  y1: number
  x2: number
  y2: number
  kind: 'vertical' | 'horizontal'
}

export type SequenceConvergence =
  | 'convergent'
  | 'oscillating-convergent'
  | 'constant'
  | 'divergent'
  | 'oscillating-periodic'
  | 'oscillating-divergent'
  | 'arithmetic'

export interface SequenceResult {
  p: number
  q: number
  a1: number
  isArithmetic: boolean
  fixedPoint: number | null
  convergence: SequenceConvergence
  convergenceText: string
  terms: SequenceTerm[]
  cobweb: CobwebSegment[]
}

export function simulateSequence(input: SequenceInput): SequenceResult {
  const p = input.p
  const q = input.q
  const a1 = input.a1
  const count = Math.max(4, Math.min(20, Math.round(input.count ?? 12)))
  const isArithmetic = Math.abs(p - 1) < 1e-6
  const fixedPoint = isArithmetic ? null : q / (1 - p)

  const terms: SequenceTerm[] = []
  let cur = a1
  let sum = 0
  for (let n = 1; n <= count; n++) {
    sum += cur
    terms.push({ n, a: cur, S: sum })
    cur = p * cur + q
  }

  const cobweb: CobwebSegment[] = []
  for (let i = 0; i < terms.length - 1; i++) {
    const currA = terms[i].a
    const nextA = terms[i + 1].a
    if (!Number.isFinite(currA) || !Number.isFinite(nextA)) break
    if (Math.abs(currA) > 1e4 || Math.abs(nextA) > 1e4) break
    cobweb.push({ x1: currA, y1: i === 0 ? 0 : currA, x2: currA, y2: nextA, kind: 'vertical' })
    cobweb.push({ x1: currA, y1: nextA, x2: nextA, y2: nextA, kind: 'horizontal' })
  }

  let convergence: SequenceConvergence
  let convergenceText: string
  if (isArithmetic) {
    convergence = 'arithmetic'
    convergenceText =
      Math.abs(q) < 1e-6
        ? 'p = 1, q = 0：常数列（公差 d = 0）'
        : `p = 1：等差数列，公差 d = ${q.toFixed(2)}，无有限不动点`
  } else if (fixedPoint !== null && Math.abs(a1 - fixedPoint) < 1e-6) {
    convergence = 'constant'
    convergenceText = `初值命中不动点 x* = ${fixedPoint.toFixed(2)}：恒为常数列`
  } else if (Math.abs(p) < 1) {
    if (p >= 0) {
      convergence = 'convergent'
      convergenceText = `|p| < 1 且 p ≥ 0：单调收敛于不动点 x* = ${fixedPoint!.toFixed(2)}`
    } else {
      convergence = 'oscillating-convergent'
      convergenceText = `−1 < p < 0：振荡收敛于不动点 x* = ${fixedPoint!.toFixed(2)}`
    }
  } else if (Math.abs(p + 1) < 1e-6) {
    convergence = 'oscillating-periodic'
    convergenceText = `p = −1：在 ${a1.toFixed(2)} 与 ${(p * a1 + q).toFixed(2)} 之间等幅交替振荡`
  } else if (p > 1) {
    convergence = 'divergent'
    convergenceText = `p > 1：单调发散，远离不动点 x* = ${fixedPoint!.toFixed(2)}`
  } else {
    convergence = 'oscillating-divergent'
    convergenceText = `p < −1：振荡发散，幅度按 |p|ⁿ 放大`
  }

  return {
    p,
    q,
    a1,
    isArithmetic,
    fixedPoint,
    convergence,
    convergenceText,
    terms,
    cobweb,
  }
}

export interface VectorInput {
  ax: number
  ay: number
  bx: number
  by: number
}

export interface VectorResult {
  ax: number
  ay: number
  bx: number
  by: number
  dot: number
  normA: number
  normB: number
  cosTheta: number
  angleRad: number
  angleDeg: number
  projScalar: number
  projX: number
  projY: number
  polarizationLhs: number
  polarizationRhs: number
  polarizationDiff: number
  relationText: string
}

export function simulateVector(input: VectorInput): VectorResult {
  const { ax, ay, bx, by } = input
  const dot = ax * bx + ay * by
  const normA = Math.hypot(ax, ay)
  const normB = Math.hypot(bx, by)

  const hasZero = normA < 1e-9 || normB < 1e-9
  const cosTheta = hasZero ? 0 : Math.max(-1, Math.min(1, dot / (normA * normB)))
  const angleRad = hasZero ? 0 : Math.acos(cosTheta)
  const angleDeg = (angleRad * 180) / Math.PI

  const projScalar = normB < 1e-9 ? 0 : dot / normB
  const bSq = bx * bx + by * by
  const factor = bSq < 1e-12 ? 0 : dot / bSq
  const projX = factor * bx
  const projY = factor * by

  const plusSq = (ax + bx) * (ax + bx) + (ay + by) * (ay + by)
  const minusSq = (ax - bx) * (ax - bx) + (ay - by) * (ay - by)
  const polarizationLhs = plusSq - minusSq
  const polarizationRhs = 4 * dot
  const polarizationDiff = Math.abs(polarizationLhs - polarizationRhs)

  let relationText: string
  if (hasZero) {
    relationText = '含零向量（夹角无定义，数量积为 0）'
  } else if (Math.abs(dot) < 1e-6) {
    relationText = '两向量垂直 (a ⊥ b, θ = 90°)'
  } else if (Math.abs(cosTheta - 1) < 1e-4) {
    relationText = '共线同向 (θ = 0°)'
  } else if (Math.abs(cosTheta + 1) < 1e-4) {
    relationText = '共线反向 (θ = 180°)'
  } else if (dot > 0) {
    relationText = `夹角为锐角 (θ = ${angleDeg.toFixed(1)}°)`
  } else {
    relationText = `夹角为钝角 (θ = ${angleDeg.toFixed(1)}°)`
  }

  return {
    ax,
    ay,
    bx,
    by,
    dot,
    normA,
    normB,
    cosTheta,
    angleRad,
    angleDeg,
    projScalar,
    projX,
    projY,
    polarizationLhs,
    polarizationRhs,
    polarizationDiff,
    relationText,
  }
}

export interface ComplexInput {
  r1: number
  deg1: number
  r2: number
  deg2: number
}

export interface ComplexPoint {
  re: number
  im: number
  r: number
  deg: number
}

export interface ComplexResult {
  z1: ComplexPoint
  z2: ComplexPoint
  product: ComplexPoint
  modulusCheck: number
  angleSumDeg: number
}

function normalizeDeg(deg: number): number {
  let d = ((deg + 180) % 360 + 360) % 360 - 180
  if (d <= -180) d += 360
  return d
}

export function simulateComplexProduct(input: ComplexInput): ComplexResult {
  const r1 = Math.max(0, input.r1)
  const r2 = Math.max(0, input.r2)
  const rad1 = (input.deg1 * Math.PI) / 180
  const rad2 = (input.deg2 * Math.PI) / 180

  const z1Re = r1 * Math.cos(rad1)
  const z1Im = r1 * Math.sin(rad1)
  const z2Re = r2 * Math.cos(rad2)
  const z2Im = r2 * Math.sin(rad2)

  const pRe = z1Re * z2Re - z1Im * z2Im
  const pIm = z1Re * z2Im + z1Im * z2Re
  const pR = Math.hypot(pRe, pIm)
  const angleSumDeg = input.deg1 + input.deg2

  return {
    z1: { re: z1Re, im: z1Im, r: r1, deg: input.deg1 },
    z2: { re: z2Re, im: z2Im, r: r2, deg: input.deg2 },
    product: { re: pRe, im: pIm, r: pR, deg: normalizeDeg(angleSumDeg) },
    modulusCheck: r1 * r2,
    angleSumDeg,
  }
}

export interface SetInput {
  a1: number
  a2: number
  b1: number
  b2: number
}

export interface Interval {
  start: number
  end: number
  empty: boolean
  text: string
}

export type SubsetRelation = 'equal' | 'A-in-B' | 'B-in-A' | 'disjoint' | 'overlap' | 'both-empty'

export interface SetResult {
  A: Interval
  B: Interval
  intersection: Interval
  unionIntervals: Interval[]
  complementA: string
  complementASegments: Array<{ start: number; end: number }>
  relation: SubsetRelation
  logicText: string
  emptyWarning: string | null
}

function fmtNum(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1)
}

function makeInterval(start: number, end: number): Interval {
  if (start > end + 1e-9) {
    return { start, end, empty: true, text: '∅' }
  }
  const s = Math.min(start, end)
  const e = Math.max(start, end)
  return { start: s, end: e, empty: false, text: `[${fmtNum(s)}, ${fmtNum(e)}]` }
}

export function simulateSets(input: SetInput): SetResult {
  const A = makeInterval(input.a1, input.a2)
  const B = makeInterval(input.b1, input.b2)

  let intersection: Interval
  if (A.empty || B.empty) {
    intersection = { start: 0, end: -1, empty: true, text: '∅' }
  } else {
    const is = Math.max(A.start, B.start)
    const ie = Math.min(A.end, B.end)
    intersection = makeInterval(is, ie)
  }

  let unionIntervals: Interval[] = []
  if (A.empty && B.empty) {
    unionIntervals = []
  } else if (A.empty) {
    unionIntervals = [B]
  } else if (B.empty) {
    unionIntervals = [A]
  } else if (intersection.empty) {
    unionIntervals = [A, B].sort((u, v) => u.start - v.start)
  } else {
    unionIntervals = [makeInterval(Math.min(A.start, B.start), Math.max(A.end, B.end))]
  }

  const plotMin = -6
  const plotMax = 6
  const complementA = A.empty
    ? 'ℝ'
    : `(-∞, ${fmtNum(A.start)}) ∪ (${fmtNum(A.end)}, +∞)`
  const complementASegments: Array<{ start: number; end: number }> = A.empty
    ? [{ start: plotMin, end: plotMax }]
    : [
        ...(A.start > plotMin ? [{ start: plotMin, end: A.start }] : []),
        ...(A.end < plotMax ? [{ start: A.end, end: plotMax }] : []),
      ]

  const eps = 1e-9
  let relation: SubsetRelation
  let logicText: string
  let emptyWarning: string | null = null

  if (A.empty && B.empty) {
    relation = 'both-empty'
    logicText = 'A = B = ∅：充要条件（互为子集）'
    emptyWarning = '警示：A 与 B 均为空集（左端点 > 右端点），∅ ⊆ ∅ 成立！'
  } else if (A.empty) {
    relation = 'A-in-B'
    logicText = 'A = ∅ ⊊ B：x∈A 是 x∈B 的充分不必要条件'
    emptyWarning = '警示：A 为空集！解含参子集问题 A ⊆ B 时最易漏掉 A = ∅ 的情形。'
  } else if (B.empty) {
    relation = 'B-in-A'
    logicText = 'B = ∅ ⊊ A：x∈A 是 x∈B 的必要不充分条件'
    emptyWarning = '警示：B 为空集！空集是任何集合的子集（∅ ⊊ A）。'
  } else if (Math.abs(A.start - B.start) < eps && Math.abs(A.end - B.end) < eps) {
    relation = 'equal'
    logicText = 'A = B：x∈A 是 x∈B 的充分必要条件（充要条件）'
  } else if (A.start >= B.start - eps && A.end <= B.end + eps) {
    relation = 'A-in-B'
    logicText = 'A ⊊ B：x∈A 是 x∈B 的充分不必要条件'
  } else if (B.start >= A.start - eps && B.end <= A.end + eps) {
    relation = 'B-in-A'
    logicText = 'B ⊊ A：x∈A 是 x∈B 的必要不充分条件'
  } else if (intersection.empty) {
    relation = 'disjoint'
    logicText = 'A ∩ B = ∅：互不包含，既不充分也不必要条件'
  } else {
    relation = 'overlap'
    logicText = 'A 与 B 部分重叠：互不包含，既不充分也不必要条件'
  }

  return {
    A,
    B,
    intersection,
    unionIntervals,
    complementA,
    complementASegments,
    relation,
    logicText,
    emptyWarning,
  }
}
