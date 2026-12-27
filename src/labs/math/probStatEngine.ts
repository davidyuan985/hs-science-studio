// 纯 TS 计算引擎：二项/正态分布、线性回归与两状态马尔可夫链（Node v24 原生 type-stripping 兼容）

export interface BinomialNormalInput {
  n: number
  p: number
  sigmaBand?: 1 | 2 | 3
}

export interface BinomialBar {
  k: number
  pmf: number
  normalPdf: number
}

export interface BinomialNormalResult {
  n: number
  p: number
  mu: number
  variance: number
  sigma: number
  bars: BinomialBar[]
  normalCurve: Array<{ x: number; y: number }>
  empiricalRule: {
    band: 1 | 2 | 3
    prob: number
    probText: string
    lower: number
    upper: number
    discreteProb: number
  }
  normalApproxNote: string
}

const EMPIRICAL_PROB: Record<1 | 2 | 3, number> = {
  1: 0.6827,
  2: 0.9545,
  3: 0.9973,
}

function logFact(m: number): number {
  let s = 0
  for (let i = 2; i <= m; i++) s += Math.log(i)
  return s
}

function normalPdf(x: number, mu: number, sigma: number): number {
  const z = (x - mu) / sigma
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI))
}

export function simulateBinomialNormal(input: BinomialNormalInput): BinomialNormalResult {
  const n = Math.max(4, Math.min(30, Math.round(input.n)))
  const p = Math.max(0.1, Math.min(0.9, input.p))
  const band: 1 | 2 | 3 = input.sigmaBand === 2 ? 2 : input.sigmaBand === 3 ? 3 : 1

  const mu = n * p
  const variance = n * p * (1 - p)
  const sigma = Math.sqrt(variance)

  const logN = logFact(n)
  const logP = Math.log(p)
  const logQ = Math.log(1 - p)

  const bars: BinomialBar[] = []
  let discreteProb = 0
  const lower = mu - band * sigma
  const upper = mu + band * sigma

  for (let k = 0; k <= n; k++) {
    const pmf = Math.exp(logN - logFact(k) - logFact(n - k) + k * logP + (n - k) * logQ)
    bars.push({
      k,
      pmf,
      normalPdf: normalPdf(k, mu, sigma),
    })
    if (k >= lower - 1e-9 && k <= upper + 1e-9) {
      discreteProb += pmf
    }
  }

  const normalCurve: Array<{ x: number; y: number }> = []
  const xMin = -0.5
  const xMax = n + 0.5
  const steps = 160
  for (let i = 0; i <= steps; i++) {
    const x = xMin + ((xMax - xMin) * i) / steps
    normalCurve.push({ x, y: normalPdf(x, mu, sigma) })
  }

  const prob = EMPIRICAL_PROB[band]
  const np = n * p
  const nq = n * (1 - p)
  const normalApproxNote =
    np >= 5 && nq >= 5
      ? `np = ${np.toFixed(1)} ≥ 5 且 n(1−p) = ${nq.toFixed(1)} ≥ 5，正态近似良好`
      : `np = ${np.toFixed(1)} 或 n(1−p) = ${nq.toFixed(1)} < 5，分布偏斜，近似误差较明显`

  return {
    n,
    p,
    mu,
    variance,
    sigma,
    bars,
    normalCurve,
    empiricalRule: {
      band,
      prob,
      probText: `${(prob * 100).toFixed(2)}%`,
      lower,
      upper,
      discreteProb,
    },
    normalApproxNote,
  }
}

export type RegressionPresetId = 'positive' | 'negative' | 'noisy'

export interface RegressionPoint {
  x: number
  y: number
}

export interface RegressionPreset {
  id: RegressionPresetId
  label: string
  description: string
  points: RegressionPoint[]
}

export const REGRESSION_PRESETS: RegressionPreset[] = [
  {
    id: 'positive',
    label: '强正相关',
    description: '学习投入与测验成绩呈显著正线性相关',
    points: [
      { x: 1, y: 2.1 },
      { x: 2, y: 3.0 },
      { x: 3, y: 4.3 },
      { x: 4, y: 5.1 },
      { x: 5, y: 6.4 },
      { x: 6, y: 7.3 },
      { x: 7, y: 8.2 },
    ],
  },
  {
    id: 'negative',
    label: '强负相关',
    description: '商品价格上升与销量下降呈显著负相关',
    points: [
      { x: 1, y: 8.8 },
      { x: 2, y: 7.6 },
      { x: 3, y: 6.5 },
      { x: 4, y: 5.4 },
      { x: 5, y: 4.1 },
      { x: 6, y: 3.2 },
      { x: 7, y: 2.0 },
    ],
  },
  {
    id: 'noisy',
    label: '弱相关噪声',
    description: '散点分布离散，残差平方和 SSE 较大',
    points: [
      { x: 1, y: 4.2 },
      { x: 2, y: 7.5 },
      { x: 3, y: 2.8 },
      { x: 4, y: 6.6 },
      { x: 5, y: 3.4 },
      { x: 6, y: 7.1 },
      { x: 7, y: 5.0 },
    ],
  },
]

export interface ResidualItem {
  x: number
  y: number
  yHat: number
  residual: number
}

export interface RegressionResult {
  points: RegressionPoint[]
  xBar: number
  yBar: number
  slope: number
  intercept: number
  r: number
  rSquared: number
  sse: number
  residuals: ResidualItem[]
  fitText: string
}

export function simulateRegression(points: RegressionPoint[]): RegressionResult {
  const n = points.length
  if (n === 0) {
    return {
      points: [],
      xBar: 0,
      yBar: 0,
      slope: 0,
      intercept: 0,
      r: 0,
      rSquared: 0,
      sse: 0,
      residuals: [],
      fitText: '无样本点',
    }
  }

  let sumX = 0
  let sumY = 0
  for (let i = 0; i < n; i++) {
    sumX += points[i].x
    sumY += points[i].y
  }
  const xBar = sumX / n
  const yBar = sumY / n

  let sxx = 0
  let syy = 0
  let sxy = 0
  for (let i = 0; i < n; i++) {
    const dx = points[i].x - xBar
    const dy = points[i].y - yBar
    sxx += dx * dx
    syy += dy * dy
    sxy += dx * dy
  }

  const slope = sxx < 1e-12 ? 0 : sxy / sxx
  const intercept = yBar - slope * xBar
  const r = sxx < 1e-12 || syy < 1e-12 ? 0 : sxy / Math.sqrt(sxx * syy)
  const rSquared = r * r

  let sse = 0
  const residuals: ResidualItem[] = points.map(pt => {
    const yHat = slope * pt.x + intercept
    const residual = pt.y - yHat
    sse += residual * residual
    return { x: pt.x, y: pt.y, yHat, residual }
  })

  const absR = Math.abs(r)
  const strength = absR >= 0.85 ? '强' : absR >= 0.5 ? '中等' : '弱'
  const dir = r >= 0 ? '正' : '负'
  const fitText = absR < 0.1 ? '几乎无线性相关' : `${strength}${dir}线性相关（R² = ${rSquared.toFixed(3)}）`

  return {
    points,
    xBar,
    yBar,
    slope,
    intercept,
    r,
    rSquared,
    sse,
    residuals,
    fitText,
  }
}

export interface MarkovInput {
  p12: number
  p21: number
  p0State1: number
  steps?: number
}

export interface MarkovStep {
  n: number
  p1: number
  p2: number
}

export interface MarkovResult {
  p12: number
  p21: number
  p11: number
  p22: number
  p0State1: number
  steps: MarkovStep[]
  pi1: number
  pi2: number
  lambda2: number
  convergedStep: number
  ergodic: boolean
}

export function simulateMarkov(input: MarkovInput): MarkovResult {
  const p12 = Math.max(0.05, Math.min(0.95, input.p12))
  const p21 = Math.max(0.05, Math.min(0.95, input.p21))
  const p11 = 1 - p12
  const p22 = 1 - p21
  const p0State1 = Math.max(0, Math.min(1, input.p0State1))
  const totalSteps = Math.max(5, Math.min(30, Math.round(input.steps ?? 15)))

  const denom = p12 + p21
  const pi1 = denom > 0 ? p21 / denom : 0.5
  const pi2 = 1 - pi1
  const lambda2 = 1 - p12 - p21
  const ergodic = p12 > 0 && p21 > 0 && Math.abs(lambda2) < 1

  const steps: MarkovStep[] = []
  let curP1 = p0State1
  let convergedStep = totalSteps
  let found = false

  for (let n = 0; n <= totalSteps; n++) {
    steps.push({ n, p1: curP1, p2: 1 - curP1 })
    if (!found && Math.abs(curP1 - pi1) < 0.005) {
      convergedStep = n
      found = true
    }
    curP1 = curP1 * p11 + (1 - curP1) * p21
  }

  return {
    p12,
    p21,
    p11,
    p22,
    p0State1,
    steps,
    pi1,
    pi2,
    lambda2,
    convergedStep,
    ergodic,
  }
}
