export type DerivPresetId = 'exp-ax' | 'x-exp' | 'lnx-over-x' | 'cubic'

export type DerivPresetMeta = {
  id: DerivPresetId
  label: string
  latex: string
  derivLatex: string
  xMin: number
  xMax: number
  yMin: number
  yMax: number
  aMin: number
  aMax: number
  aStep: number
  defaultA: number
  defaultX0: number
}

export const DERIV_PRESETS: DerivPresetMeta[] = [
  {
    id: 'exp-ax',
    label: 'eˣ − ax',
    latex: 'f(x)=e^x-ax',
    derivLatex: "f'(x)=e^x-a",
    xMin: -2.2,
    xMax: 2.6,
    yMin: -4,
    yMax: 6,
    aMin: -2,
    aMax: 5,
    aStep: 0.05,
    defaultA: 2.72,
    defaultX0: 1,
  },
  {
    id: 'x-exp',
    label: 'x·eˣ − a',
    latex: 'f(x)=xe^x-a',
    derivLatex: "f'(x)=(x+1)e^x",
    xMin: -3.5,
    xMax: 1.8,
    yMin: -2.5,
    yMax: 4,
    aMin: -1.5,
    aMax: 2.5,
    aStep: 0.05,
    defaultA: 0,
    defaultX0: -1,
  },
  {
    id: 'lnx-over-x',
    label: 'ln(x)/x − a',
    latex: 'f(x)=\\frac{\\ln x}{x}-a',
    derivLatex: "f'(x)=\\frac{1-\\ln x}{x^2}",
    xMin: 0.15,
    xMax: 8,
    yMin: -1.5,
    yMax: 1.2,
    aMin: -0.4,
    aMax: 0.6,
    aStep: 0.02,
    defaultA: 0.2,
    defaultX0: 2.72,
  },
  {
    id: 'cubic',
    label: 'x³ − 3x + a',
    latex: 'f(x)=x^3-3x+a',
    derivLatex: "f'(x)=3x^2-3",
    xMin: -2.6,
    xMax: 2.6,
    yMin: -5,
    yMax: 5,
    aMin: -3.5,
    aMax: 3.5,
    aStep: 0.1,
    defaultA: 0,
    defaultX0: 1,
  },
]

export function getDerivPreset(id: DerivPresetId): DerivPresetMeta {
  return DERIV_PRESETS.find(p => p.id === id) || DERIV_PRESETS[0]
}

export function evalFunc(id: DerivPresetId, x: number, a: number): number {
  if (id === 'exp-ax') return Math.exp(x) - a * x
  if (id === 'x-exp') return x * Math.exp(x) - a
  if (id === 'lnx-over-x') return x <= 0 ? Number.NaN : Math.log(x) / x - a
  return x * x * x - 3 * x + a
}

export function evalDeriv(id: DerivPresetId, x: number, a: number): number {
  if (id === 'exp-ax') return Math.exp(x) - a
  if (id === 'x-exp') return (x + 1) * Math.exp(x)
  if (id === 'lnx-over-x') return x <= 0 ? Number.NaN : (1 - Math.log(x)) / (x * x)
  return 3 * x * x - 3
}

/** Exact analytical zero count for the 4 classic Gaokao parameter families. */
export function countZeros(id: DerivPresetId, a: number): number {
  const eps = 1e-2
  if (id === 'exp-ax') {
    if (a < 0) return 1
    if (Math.abs(a) < 1e-6) return 0
    const e = Math.E
    if (Math.abs(a - e) < eps) return 1
    return a < e ? 0 : 2
  }
  if (id === 'x-exp') {
    const minVal = -1 / Math.E
    if (a < minVal - eps) return 0
    if (Math.abs(a - minVal) <= eps) return 1
    if (a < 0) return 2
    return 1
  }
  if (id === 'lnx-over-x') {
    const maxVal = 1 / Math.E
    if (a > maxVal + eps) return 0
    if (Math.abs(a - maxVal) <= eps) return 1
    if (a > 0) return 2
    return 1
  }
  // x^3 - 3x + a: local max at -1 is 2+a, local min at 1 is -2+a
  if (Math.abs(Math.abs(a) - 2) <= eps) return 2
  return Math.abs(a) < 2 ? 3 : 1
}

export function sampleCurve(
  id: DerivPresetId,
  a: number,
  xMin: number,
  xMax: number,
  steps = 160,
): { fx: Array<{ x: number; y: number }>; dfx: Array<{ x: number; y: number }> } {
  const fx: Array<{ x: number; y: number }> = []
  const dfx: Array<{ x: number; y: number }> = []
  for (let i = 0; i <= steps; i++) {
    const x = xMin + ((xMax - xMin) * i) / steps
    const y = evalFunc(id, x, a)
    const dy = evalDeriv(id, x, a)
    if (Number.isFinite(y)) fx.push({ x, y })
    if (Number.isFinite(dy)) dfx.push({ x, y: dy })
  }
  return { fx, dfx }
}

export function tangentAt(id: DerivPresetId, x0: number, a: number) {
  const y0 = evalFunc(id, x0, a)
  const k = evalDeriv(id, x0, a)
  const b = y0 - k * x0
  return {
    x0,
    y0,
    slope: k,
    intercept: b,
    monotone: Math.abs(k) < 0.03 ? '临界/极值候选' : k > 0 ? '严格递增' : '严格递减',
    zeros: countZeros(id, a),
  }
}
