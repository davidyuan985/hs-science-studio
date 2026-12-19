export type LineEllipseMetrics = {
  a2: number
  b2: number
  k: number
  m: number
  /** Quadratic coefficients A x^2 + B x + C = 0 */
  A: number
  B: number
  C: number
  disc: number
  state: 'intersect' | 'tangent' | 'disjoint'
  sumRoots: number
  prodRoots: number
  roots: [number, number][]
  dx: number
  dy: number
  chordLength: number
  originDist: number
  triangleArea: number
  midpoint?: [number, number]
  tangentM: number
}

export function roundNum(n: number, digits = 3): number {
  const v = Number(n.toFixed(digits))
  return Object.is(v, -0) ? 0 : v
}

export function fmtTexNum(n: number, digits = 2): string {
  const v = roundNum(n, digits)
  return v < 0 ? `(${v})` : String(v)
}

export function computeLineEllipse(a2: number, b2: number, k: number, m: number): LineEllipseMetrics {
  // x^2/a^2 + y^2/b^2 = 1 => b^2 x^2 + a^2 y^2 = a^2 b^2
  // Substitute y = kx + m
  const A = b2 + a2 * k * k
  const B = 2 * a2 * k * m
  const C = a2 * (m * m - b2)
  const disc = B * B - 4 * A * C
  const tangentM = Math.sqrt(b2 + a2 * k * k)
  const sumRoots = -B / A
  const prodRoots = C / A
  const eps = 1e-4

  let state: LineEllipseMetrics['state'] = 'disjoint'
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
    a2,
    b2,
    k,
    m,
    A,
    B,
    C,
    disc,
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

export function buildLineEllipseLatex(m: LineEllipseMetrics): string {
  const bStr = m.B >= 0 ? `+ ${roundNum(m.B, 2)}x` : `- ${roundNum(Math.abs(m.B), 2)}x`
  const cStr = m.C >= 0 ? `+ ${roundNum(m.C, 2)}` : `- ${roundNum(Math.abs(m.C), 2)}`
  return `${roundNum(m.A, 2)}x^2 ${bStr} ${cStr} = 0`
}

export type FocusMetrics = {
  curve: 'ellipse' | 'hyperbola' | 'parabola'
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
  curve: 'ellipse' | 'hyperbola' | 'parabola',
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
  // y = k(x - fx) + fy => y = kx + (fy - k*fx)
  const intercept = fy - k * fx
  return { k, fx, fy, intercept }
}
