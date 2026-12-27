export type WavesOpticsExp = 'wave' | 'refraction' | 'interference'
export type WaveDir = 'right' | 'left'

export type WaveParams = {
  lambdaM: number
  periodS: number
  dir: WaveDir
  tSec: number
  probeX: number
}

export type WavePoint = {
  x: number
  y: number
}

export type WaveResult = {
  speed: number
  probeY: number
  probeDir: 'up' | 'down' | 'turn'
  points: WavePoint[]
}

export function simulateWave(params: WaveParams): WaveResult {
  const lambdaM = Math.max(1e-6, params.lambdaM)
  const periodS = Math.max(1e-6, params.periodS)
  const sign = params.dir === 'right' ? -1 : 1
  const t = params.tSec
  const omega = (2 * Math.PI) / periodS

  const probePhase = 2 * Math.PI * (t / periodS + (sign * params.probeX) / lambdaM)
  const probeY = Math.sin(probePhase)
  const dyDt = omega * Math.cos(probePhase)
  const probeDir: 'up' | 'down' | 'turn' =
    Math.abs(dyDt) < 1e-3 ? 'turn' : dyDt > 0 ? 'up' : 'down'

  const speed = lambdaM / periodS
  const steps = 100
  const maxX = 2 * lambdaM
  const points: WavePoint[] = []
  for (let i = 0; i <= steps; i++) {
    const x = (maxX * i) / steps
    const phase = 2 * Math.PI * (t / periodS + (sign * x) / lambdaM)
    points.push({ x, y: Math.sin(phase) })
  }

  return { speed, probeY, probeDir, points }
}

export type RefractionParams = {
  n: number
  angleDeg: number
}

export type RefractionResult = {
  critDeg: number
  isTIR: boolean
  refractDeg: number | null
  sinRatio: number
}

export function simulateRefraction(params: RefractionParams): RefractionResult {
  const n = Math.max(1.0001, params.n)
  const angleDeg = Math.max(0, Math.min(89.9, params.angleDeg))
  const critDeg = (Math.asin(Math.min(1, 1 / n)) * 180) / Math.PI
  const sinVal = n * Math.sin((angleDeg * Math.PI) / 180)
  const isTIR = sinVal >= 1 - 1e-9
  const refractDeg = isTIR ? null : (Math.asin(Math.min(1, sinVal)) * 180) / Math.PI

  return { critDeg, isTIR, refractDeg, sinRatio: sinVal }
}

export type DoubleSlitParams = {
  dMm: number
  lM: number
  lambdaNm: number
}

export type FringePoint = {
  k: number
  xMm: number
}

export type DoubleSlitResult = {
  deltaXMm: number
  colorHex: string
  fringes: FringePoint[]
}

function wavelengthToHex(lambdaNm: number): string {
  if (lambdaNm < 440) return '#7c3aed'
  if (lambdaNm < 485) return '#2563eb'
  if (lambdaNm < 510) return '#06b6d4'
  if (lambdaNm < 565) return '#16a34a'
  if (lambdaNm < 590) return '#eab308'
  if (lambdaNm < 625) return '#f97316'
  return '#dc2626'
}

export function simulateDoubleSlit(params: DoubleSlitParams): DoubleSlitResult {
  const dMm = Math.max(1e-6, params.dMm)
  const lM = Math.max(1e-6, params.lM)
  const lambdaNm = params.lambdaNm
  const deltaXMm = (lM * lambdaNm * 1e-3) / dMm
  const colorHex = wavelengthToHex(lambdaNm)

  const fringes: FringePoint[] = []
  for (let k = -4; k <= 4; k++) {
    fringes.push({ k, xMm: k * deltaXMm })
  }

  return { deltaXMm, colorHex, fringes }
}
