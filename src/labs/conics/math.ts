export type ConicCurveKind = 'ellipse' | 'hyperbola' | 'parabola'

export type LineConicMetrics = {
  curve: ConicCurveKind
  a2: number
  b2: number
  p: number
  k: number
  m: number
  /** Quadratic coefficients A x^2 + B x + C = 0 (or linear when degenerate) */
  A: number
  B: number
  C: number
  disc: number
  degenerate: boolean
  state: 'intersect' | 'tangent' | 'disjoint' | 'degenerate'
  sumRoots: number | null
  prodRoots: number | null
  roots: [number, number][]
  dx: number
  dy: number
  chordLength: number
  originDist: number
  triangleArea: number
  midpoint?: [number, number]
  tangentM?: number
}

export type ExamPreset = {
  id: string
  label: string
  curve: ConicCurveKind
  a2?: number
  b2?: number
  p?: number
  k: number
  m: number
  note: string
}

export const CONIC_EXAM_PRESETS: ExamPreset[] = [
  {
    id: '2026-18',
    label: '2026Ⅰ卷18 · 椭圆相交',
    curve: 'ellipse',
    a2: 4,
    b2: 3,
    k: 1,
    m: 0,
    note: 'x²/4 + y²/3 = 1 与 y = x（过中心弦）',
  },
  {
    id: '2026-18-tan',
    label: '2026Ⅰ卷18 · 相切临界',
    curve: 'ellipse',
    a2: 4,
    b2: 3,
    k: 1,
    m: 2.65,
    note: 'm = √7 ≈ 2.65 时 Δ ≈ 0',
  },
  {
    id: 'hyper-asym',
    label: '双曲线 · 平行渐近线',
    curve: 'hyperbola',
    a2: 4,
    b2: 4,
    k: 1,
    m: 1,
    note: 'A = b² - a²k² = 0，退化为 1 个交点',
  },
  {
    id: 'para-deg',
    label: '抛物线 · 水平退化',
    curve: 'parabola',
    p: 2,
    k: 0,
    m: 2,
    note: 'y² = 4x 与 y = 2，k = 0 只有 1 个交点',
  },
]

export function roundNum(n: number, digits = 3): number {
  const v = Number(n.toFixed(digits))
  return Object.is(v, -0) ? 0 : v
}

export function fmtTexNum(n: number, digits = 2): string {
  const v = roundNum(n, digits)
  return v < 0 ? `(${v})` : String(v)
}

export function computeLineEllipse(a2: number, b2: number, k: number, m: number): LineConicMetrics {
  const A = b2 + a2 * k * k
  const B = 2 * a2 * k * m
  const C = a2 * (m * m - b2)
  const disc = B * B - 4 * A * C
  const tangentM = Math.sqrt(b2 + a2 * k * k)
  const sumRoots = -B / A
  const prodRoots = C / A
  const eps = 1e-4

  let state: LineConicMetrics['state'] = 'disjoint'
  let roots: [number, number][] = []
  let dx = 0
  let dy = 0
  let chordLength = 0
  let midpoint: [number, number] | undefined

  if (disc > eps) {
    state = 'intersect'
    const sq = Math.sqrt(disc)
    const x1 = (-B - sq) / (2 * A)
    const x2 = (-B + sq) / (2 * A)
    roots = [
      [x1, k * x1 + m],
      [x2, k * x2 + m],
    ]
    dx = Math.abs(x2 - x1)
    dy = Math.abs(k * dx)
    chordLength = Math.sqrt(1 + k * k) * dx
    midpoint = [(x1 + x2) / 2, (roots[0][1] + roots[1][1]) / 2]
  } else if (Math.abs(disc) <= eps) {
    state = 'tangent'
    const x0 = -B / (2 * A)
    roots = [[x0, k * x0 + m]]
    midpoint = roots[0]
  }

  const originDist = Math.abs(m) / Math.sqrt(1 + k * k)
  const triangleArea = state === 'intersect' ? 0.5 * chordLength * originDist : 0

  return {
    curve: 'ellipse',
    a2,
    b2,
    p: 0,
    k,
    m,
    A,
    B,
    C,
    disc,
    degenerate: false,
    state,
    sumRoots,
    prodRoots,
    roots,
    dx,
    dy,
    chordLength,
    originDist,
    triangleArea,
    midpoint,
    tangentM,
  }
}

export function computeLineHyperbola(a2: number, b2: number, k: number, m: number): LineConicMetrics {
  // x^2/a^2 - y^2/b^2 = 1 => b^2 x^2 - a^2 y^2 = a^2 b^2
  const A = b2 - a2 * k * k
  const B = -2 * a2 * k * m
  const C = -a2 * (m * m + b2)
  const eps = 1e-4
  const originDist = Math.abs(m) / Math.sqrt(1 + k * k)

  if (Math.abs(A) < eps) {
    const roots: [number, number][] = []
    if (Math.abs(B) > eps) {
      const x0 = -C / B
      roots.push([x0, k * x0 + m])
    }
    return {
      curve: 'hyperbola',
      a2,
      b2,
      p: 0,
      k,
      m,
      A,
      B,
      C,
      disc: B * B,
      degenerate: true,
      state: 'degenerate',
      sumRoots: null,
      prodRoots: null,
      roots,
      dx: 0,
      dy: 0,
      chordLength: 0,
      originDist,
      triangleArea: 0,
      midpoint: roots[0],
    }
  }

  const disc = B * B - 4 * A * C
  let state: LineConicMetrics['state'] = 'disjoint'
  let roots: [number, number][] = []
  let dx = 0
  let dy = 0
  let chordLength = 0
  let midpoint: [number, number] | undefined

  if (disc > eps) {
    state = 'intersect'
    const sq = Math.sqrt(disc)
    const x1 = (-B - sq) / (2 * A)
    const x2 = (-B + sq) / (2 * A)
    roots = [
      [x1, k * x1 + m],
      [x2, k * x2 + m],
    ].sort((p1, p2) => p1[0] - p2[0]) as [number, number][]
    dx = Math.abs(roots[1][0] - roots[0][0])
    dy = Math.abs(k * dx)
    chordLength = Math.sqrt(1 + k * k) * dx
    midpoint = [(roots[0][0] + roots[1][0]) / 2, (roots[0][1] + roots[1][1]) / 2]
  } else if (Math.abs(disc) <= eps) {
    state = 'tangent'
    const x0 = -B / (2 * A)
    roots = [[x0, k * x0 + m]]
    midpoint = roots[0]
  }

  return {
    curve: 'hyperbola',
    a2,
    b2,
    p: 0,
    k,
    m,
    A,
    B,
    C,
    disc,
    degenerate: false,
    state,
    sumRoots: -B / A,
    prodRoots: C / A,
    roots,
    dx,
    dy,
    chordLength,
    originDist,
    triangleArea: state === 'intersect' ? 0.5 * chordLength * originDist : 0,
    midpoint,
  }
}

export function computeLineParabola(p: number, k: number, m: number): LineConicMetrics {
  // y^2 = 2px, y = kx + m => k^2 x^2 + (2km - 2p) x + m^2 = 0
  const safeP = Math.max(0.5, p)
  const A = k * k
  const B = 2 * k * m - 2 * safeP
  const C = m * m
  const eps = 1e-4
  const originDist = Math.abs(m) / Math.sqrt(1 + k * k)

  if (Math.abs(k) < eps) {
    const x0 = (m * m) / (2 * safeP)
    const pt: [number, number] = [x0, m]
    return {
      curve: 'parabola',
      a2: 0,
      b2: 0,
      p: safeP,
      k,
      m,
      A: 0,
      B: -2 * safeP,
      C,
      disc: 0,
      degenerate: true,
      state: 'degenerate',
      sumRoots: null,
      prodRoots: null,
      roots: [pt],
      dx: 0,
      dy: 0,
      chordLength: 0,
      originDist: Math.abs(m),
      triangleArea: 0,
      midpoint: pt,
    }
  }

  const disc = B * B - 4 * A * C
  let state: LineConicMetrics['state'] = 'disjoint'
  let roots: [number, number][] = []
  let dx = 0
  let dy = 0
  let chordLength = 0
  let midpoint: [number, number] | undefined

  if (disc > eps) {
    state = 'intersect'
    const sq = Math.sqrt(disc)
    const x1 = (-B - sq) / (2 * A)
    const x2 = (-B + sq) / (2 * A)
    roots = [
      [x1, k * x1 + m],
      [x2, k * x2 + m],
    ].sort((p1, p2) => p1[0] - p2[0]) as [number, number][]
    dx = Math.abs(roots[1][0] - roots[0][0])
    dy = Math.abs(k * dx)
    chordLength = Math.sqrt(1 + k * k) * dx
    midpoint = [(roots[0][0] + roots[1][0]) / 2, (roots[0][1] + roots[1][1]) / 2]
  } else if (Math.abs(disc) <= eps) {
    state = 'tangent'
    const x0 = -B / (2 * A)
    roots = [[x0, k * x0 + m]]
    midpoint = roots[0]
  }

  return {
    curve: 'parabola',
    a2: 0,
    b2: 0,
    p: safeP,
    k,
    m,
    A,
    B,
    C,
    disc,
    degenerate: false,
    state,
    sumRoots: -B / A,
    prodRoots: C / A,
    roots,
    dx,
    dy,
    chordLength,
    originDist,
    triangleArea: state === 'intersect' ? 0.5 * chordLength * originDist : 0,
    midpoint,
  }
}

export function buildLineConicLatex(m: LineConicMetrics): string {
  const bStr = m.B >= 0 ? `+ ${roundNum(m.B, 2)}x` : `- ${roundNum(Math.abs(m.B), 2)}x`
  const cStr = m.C >= 0 ? `+ ${roundNum(m.C, 2)}` : `- ${roundNum(Math.abs(m.C), 2)}`
  if (m.degenerate) {
    return `${roundNum(m.B, 2)}x ${cStr} = 0`
  }
  return `${roundNum(m.A, 2)}x^2 ${bStr} ${cStr} = 0`
}

export function buildLineEllipseLatex(m: LineConicMetrics): string {
  return buildLineConicLatex(m)
}

export type FocusMetrics = {
  curve: ConicCurveKind
  a: number
  b: number
  c: number
  e: number
  p: number
  px: number
  py: number
  pf1: number
  pf2: number
  invariantValue: number
}

export function computeFocusMetrics(
  curve: ConicCurveKind,
  a: number,
  c: number,
  p: number,
  angleDeg: number,
): FocusMetrics {
  const rad = (angleDeg * Math.PI) / 180
  if (curve === 'ellipse') {
    const safeA = Math.max(2, a)
    const safeC = Math.min(safeA - 0.15, Math.max(0, c))
    const b = Math.sqrt(safeA * safeA - safeC * safeC)
    const px = safeA * Math.cos(rad)
    const py = b * Math.sin(rad)
    const pf1 = Math.hypot(px + safeC, py)
    const pf2 = Math.hypot(px - safeC, py)
    return { curve, a: safeA, b, c: safeC, e: safeC / safeA, p: 0, px, py, pf1, pf2, invariantValue: 2 * safeA }
  }
  if (curve === 'hyperbola') {
    const safeA = Math.max(1.2, a)
    const safeC = Math.max(safeA + 0.3, c)
    const b = Math.sqrt(safeC * safeC - safeA * safeA)
    const t = Math.max(-1.15, Math.min(1.15, (angleDeg / 180) * 1.15))
    const px = safeA * Math.cosh(t)
    const py = b * Math.sinh(t)
    const pf1 = Math.hypot(px + safeC, py)
    const pf2 = Math.hypot(px - safeC, py)
    return { curve, a: safeA, b, c: safeC, e: safeC / safeA, p: 0, px, py, pf1, pf2, invariantValue: 2 * safeA }
  }
  const safeP = Math.max(0.6, p)
  const y = Math.max(-4, Math.min(4, (angleDeg / 180) * 4))
  const x = (y * y) / (2 * safeP)
  const pf1 = Math.hypot(x - safeP / 2, y)
  const distDirectrix = x + safeP / 2
  return {
    curve: 'parabola',
    a: 0,
    b: 0,
    c: safeP / 2,
    e: 1,
    p: safeP,
    px: x,
    py: y,
    pf1,
    pf2: distDirectrix,
    invariantValue: 0,
  }
}

export function computeFixedLinePoint(k: number, fx: number, fy: number) {
  const intercept = fy - k * fx
  return { k, fx, fy, intercept }
}

export type SlopeProductMetrics = {
  A: [number, number]
  B: [number, number]
  P: [number, number]
  kPA: number | null
  kPB: number | null
  product: number | null
  target: number
}

export function computeSlopeProduct(a2: number, b2: number, thetaADeg: number, thetaPDeg: number): SlopeProductMetrics {
  const a = Math.sqrt(a2)
  const b = Math.sqrt(b2)
  const rA = (thetaADeg * Math.PI) / 180
  const rP = (thetaPDeg * Math.PI) / 180
  const A: [number, number] = [a * Math.cos(rA), b * Math.sin(rA)]
  const B: [number, number] = [-A[0], -A[1]]
  const P: [number, number] = [a * Math.cos(rP), b * Math.sin(rP)]
  const dx1 = P[0] - A[0]
  const dx2 = P[0] - B[0]
  const kPA = Math.abs(dx1) > 1e-4 ? (P[1] - A[1]) / dx1 : null
  const kPB = Math.abs(dx2) > 1e-4 ? (P[1] - B[1]) / dx2 : null
  const product = kPA !== null && kPB !== null ? kPA * kPB : null
  return { A, B, P, kPA, kPB, product, target: -b2 / a2 }
}
