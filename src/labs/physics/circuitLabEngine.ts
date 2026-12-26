export type CircuitExp = 'vi-method' | 'emf-r'
export type WireMode = 'inner' | 'outer'

export type VIMethodParams = {
  Rx: number
  RA: number
  RV: number
}

export type VIMethodResult = {
  rCrit: number
  recommended: WireMode
  rInner: number
  errInnerPct: number
  rOuter: number
  errOuterPct: number
}

export function simulateVIMethod(params: VIMethodParams): VIMethodResult {
  const Rx = Math.max(1e-6, params.Rx)
  const RA = Math.max(0, params.RA)
  const RV = Math.max(1e-6, params.RV)
  const rCrit = Math.sqrt(RA * RV)
  const recommended: WireMode = Rx >= rCrit ? 'inner' : 'outer'
  const rInner = Rx + RA
  const errInnerPct = (RA / Rx) * 100
  const rOuter = (Rx * RV) / (Rx + RV)
  const errOuterPct = -(Rx / (Rx + RV)) * 100

  return { rCrit, recommended, rInner, errInnerPct, rOuter, errOuterPct }
}

export type EmfRParams = {
  E: number
  r: number
  RA: number
  RV: number
  mode: WireMode
}

export type UIPoint = {
  I: number
  U: number
}

export type EmfRResult = {
  eMeas: number
  rMeas: number
  eBias: 'accurate' | 'low'
  rBias: 'high' | 'low'
  iShortTrue: number
  iShortMeas: number
  trueLine: UIPoint[]
  measLine: UIPoint[]
}

export function simulateEmfR(params: EmfRParams): EmfRResult {
  const E = Math.max(1e-6, params.E)
  const r = Math.max(1e-6, params.r)
  const RA = Math.max(0, params.RA)
  const RV = Math.max(1e-6, params.RV)

  const isOuter = params.mode === 'outer'
  const eMeas = isOuter ? (E * RV) / (RV + r) : E
  const rMeas = isOuter ? (r * RV) / (r + RV) : r + RA
  const eBias: 'accurate' | 'low' = isOuter ? 'low' : 'accurate'
  const rBias: 'high' | 'low' = isOuter ? 'low' : 'high'

  const iShortTrue = E / r
  const iShortMeas = eMeas / rMeas

  const steps = 10
  const trueLine: UIPoint[] = []
  const measLine: UIPoint[] = []
  for (let i = 0; i <= steps; i++) {
    const it = (iShortTrue * i) / steps
    trueLine.push({ I: it, U: Math.max(0, E - r * it) })
    const im = (iShortMeas * i) / steps
    measLine.push({ I: im, U: Math.max(0, eMeas - rMeas * im) })
  }

  return { eMeas, rMeas, eBias, rBias, iShortTrue, iShortMeas, trueLine, measLine }
}
