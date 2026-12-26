export type MechanicsExp = 'newton2' | 'hooke' | 'pendulum'
export type FrictionOffset = 'under' | 'balanced' | 'over'

export type Newton2Params = {
  M: number
  m: number
  frictionOffset: FrictionOffset
  g?: number
}

export type Newton2Point = {
  m: number
  F: number
  aIdeal: number
  aActual: number
}

export type Newton2Result = {
  g: number
  aIdeal: number
  aActual: number
  relErrorPct: number
  deltaA0: number
  points: Newton2Point[]
}

export function simulateNewton2(params: Newton2Params): Newton2Result {
  const g = params.g ?? 9.8
  const M = Math.max(1e-6, params.M)
  const m = Math.max(0, params.m)
  const deltaA0 = params.frictionOffset === 'under' ? -0.4 : params.frictionOffset === 'over' ? 0.4 : 0
  const aIdeal = (m * g) / M
  const aActual = Math.max(0, (m * g) / (M + m) + deltaA0)
  const relErrorPct = (m / (M + m)) * 100

  const points: Newton2Point[] = []
  const mMin = 0.02
  const mMax = 0.5
  const steps = 25
  for (let i = 0; i <= steps; i++) {
    const mi = mMin + ((mMax - mMin) * i) / steps
    const Fi = mi * g
    points.push({
      m: mi,
      F: Fi,
      aIdeal: Fi / M,
      aActual: Math.max(0, Fi / (M + mi) + deltaA0),
    })
  }

  return { g, aIdeal, aActual, relErrorPct, deltaA0, points }
}

export type HookeParams = {
  k: number
  l0: number
  m: number
  g?: number
}

export type HookePoint = {
  L: number
  F: number
}

export type HookeResult = {
  g: number
  F: number
  dxCm: number
  totalLenCm: number
  points: HookePoint[]
}

export function simulateHooke(params: HookeParams): HookeResult {
  const g = params.g ?? 9.8
  const k = Math.max(1e-6, params.k)
  const l0 = Math.max(0, params.l0)
  const m = Math.max(0, params.m)
  const F = m * g
  const dxCm = (F / k) * 100
  const totalLenCm = l0 + dxCm

  const points: HookePoint[] = []
  const fMax = Math.max(12, F * 1.1)
  const steps = 12
  for (let i = 0; i <= steps; i++) {
    const fi = (fMax * i) / steps
    points.push({
      L: l0 + (fi / k) * 100,
      F: fi,
    })
  }

  return { g, F, dxCm, totalLenCm, points }
}

export type PendulumParams = {
  lCm: number
  dCm: number
  forgotRadius: boolean
  g?: number
}

export type PendulumPoint = {
  lCm: number
  T2: number
}

export type PendulumResult = {
  g: number
  trueLenM: number
  usedLenM: number
  T: number
  T2: number
  gByFormula: number
  gBySlope: number
  xInterceptCm: number
  points: PendulumPoint[]
}

export function simulatePendulum(params: PendulumParams): PendulumResult {
  const g = params.g ?? 9.8
  const lCm = Math.max(1e-6, params.lCm)
  const dCm = Math.max(0, params.dCm)
  const trueLenM = (lCm + dCm / 2) / 100
  const T = 2 * Math.PI * Math.sqrt(trueLenM / g)
  const T2 = T * T
  const usedLenM = params.forgotRadius ? lCm / 100 : trueLenM
  const gByFormula = (4 * Math.PI * Math.PI * usedLenM) / T2
  const slope = (4 * Math.PI * Math.PI) / (g * 100)
  const gBySlope = (4 * Math.PI * Math.PI) / (slope * 100)
  const xInterceptCm = -dCm / 2

  const points: PendulumPoint[] = []
  for (let lc = 30; lc <= 130; lc += 5) {
    points.push({
      lCm: lc,
      T2: slope * (lc + dCm / 2),
    })
  }

  return { g, trueLenM, usedLenM, T, T2, gByFormula, gBySlope, xInterceptCm, points }
}
