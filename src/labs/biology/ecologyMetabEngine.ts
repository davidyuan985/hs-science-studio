export type EcologyMetabSubMode = 'population' | 'photosynthesis'
export type PlantType = 'c3' | 'c4'

export interface PopulationPoint {
  t: number
  nS: number
  nJ: number
  rate: number
}

export interface PopulationResult {
  halfK: number
  maxRate: number
  tHalfK: number
  points: PopulationPoint[]
}

export interface PhotosynthesisPoint {
  light: number
  pGross: number
  pNet: number
}

export interface PhotosynthesisResult {
  pMax: number
  km: number
  pGross: number
  pNet: number
  lcp: number | null
  points: PhotosynthesisPoint[]
}

export function simulatePopulation(params: {
  K: number
  r: number
  N0: number
}): PopulationResult {
  const K = Math.max(1, params.K)
  const r = Math.max(0.01, params.r)
  const N0 = Math.max(1, params.N0)

  const halfK = K / 2
  const maxRate = (r * K) / 4
  const tHalfK = N0 < K ? Math.max(0, Math.log((K - N0) / N0) / r) : 0

  const sampleCount = 101 // t = 0.0, 0.2, ..., 20.0
  const points: PopulationPoint[] = []
  for (let i = 0; i < sampleCount; i++) {
    const t = Number((i * 0.2).toFixed(2))
    const nS = K / (1 + ((K - N0) / N0) * Math.exp(-r * t))
    const nJ = N0 * Math.exp(r * t)
    const rate = r * nS * (1 - nS / K)
    points.push({
      t,
      nS: Number(nS.toFixed(2)),
      nJ: Number(nJ.toFixed(2)),
      rate: Number(rate.toFixed(2)),
    })
  }

  return {
    halfK,
    maxRate: Number(maxRate.toFixed(2)),
    tHalfK: Number(tHalfK.toFixed(2)),
    points,
  }
}

export function simulatePhotosynthesis(params: {
  plantType: PlantType
  light: number
  respRate: number
}): PhotosynthesisResult {
  const { plantType } = params
  const light = Math.max(0, params.light)
  const respRate = Math.max(0, params.respRate)

  const pMax = plantType === 'c4' ? 38 : 24
  const km = plantType === 'c4' ? 34 : 18

  const pGross = Number(((pMax * light) / (km + light)).toFixed(2))
  const pNet = Number((pGross - respRate).toFixed(2))
  const lcp = respRate < pMax ? Number(((respRate * km) / (pMax - respRate)).toFixed(2)) : null

  const sampleCount = 76 // light = 0, 2, ..., 150
  const points: PhotosynthesisPoint[] = []
  for (let i = 0; i < sampleCount; i++) {
    const l = i * 2
    const g = (pMax * l) / (km + l)
    const n = g - respRate
    points.push({
      light: l,
      pGross: Number(g.toFixed(2)),
      pNet: Number(n.toFixed(2)),
    })
  }

  return {
    pMax,
    km,
    pGross,
    pNet,
    lcp,
    points,
  }
}
