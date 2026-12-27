export type ModernMeterExp = 'multimeter' | 'photoelectric' | 'gas'
export type MetalId = 'cs' | 'na' | 'zn' | 'w'

export type OhmmeterParams = {
  rangeMult: 1 | 10 | 100 | 1000
  rxOhm: number
}

export type OhmmeterResult = {
  rMid: number
  deflectFrac: number
  scaleRead: number
  zone: 'too-big' | 'good' | 'too-small'
  advice: string
}

export function simulateOhmmeter(params: OhmmeterParams): OhmmeterResult {
  const rxOhm = Math.max(0, params.rxOhm)
  const rMid = 15 * params.rangeMult
  const deflectFrac = rMid / (rMid + rxOhm)
  const scaleRead = rxOhm / params.rangeMult

  let zone: 'too-big' | 'good' | 'too-small'
  let advice: string
  if (deflectFrac < 0.2) {
    zone = 'too-big'
    advice = '指针偏左（读数偏大），请换用更大倍率挡并重新欧姆调零'
  } else if (deflectFrac > 0.8) {
    zone = 'too-small'
    advice = '指针偏右（读数偏小），请换用更小倍率挡并重新欧姆调零'
  } else {
    zone = 'good'
    advice = '指针处于中值附近，刻度较均匀，读数最准确'
  }

  return { rMid, deflectFrac, scaleRead, zone, advice }
}

const H_EV_S = 4.1356677e-15

const METAL_TABLE: Record<MetalId, { name: string; workFnEv: number }> = {
  cs: { name: '铯', workFnEv: 1.9 },
  na: { name: '钠', workFnEv: 2.3 },
  zn: { name: '锌', workFnEv: 3.3 },
  w: { name: '钨', workFnEv: 4.5 },
}

export type PhotoelectricParams = {
  metalId: MetalId
  freq14: number
}

export type PhotoelectricPoint = {
  freq14: number
  ekMaxEv: number
}

export type PhotoelectricResult = {
  metalName: string
  workFnEv: number
  nu0_14: number
  emitted: boolean
  ekMaxEv: number
  ucVolt: number
  linePoints: PhotoelectricPoint[]
}

export function simulatePhotoelectric(params: PhotoelectricParams): PhotoelectricResult {
  const metal = METAL_TABLE[params.metalId]
  const workFnEv = metal.workFnEv
  const nu0_14 = workFnEv / H_EV_S / 1e14
  const emitted = params.freq14 >= nu0_14
  const ekMaxEv = emitted ? Math.max(0, H_EV_S * params.freq14 * 1e14 - workFnEv) : 0
  const ucVolt = ekMaxEv

  const linePoints: PhotoelectricPoint[] = []
  const maxFreq = 15
  for (let f = 0; f <= maxFreq; f += 0.5) {
    linePoints.push({
      freq14: f,
      ekMaxEv: H_EV_S * f * 1e14 - workFnEv,
    })
  }

  return {
    metalName: metal.name,
    workFnEv,
    nu0_14,
    emitted,
    ekMaxEv,
    ucVolt,
    linePoints,
  }
}

export type IdealGasParams = {
  tempK: number
  volL: number
  nMol?: number
}

export type PVPoint = {
  v: number
  p: number
}

export type IdealGasResult = {
  nMol: number
  pKPa: number
  curveCur: PVPoint[]
  curveRef300: PVPoint[]
}

export function simulateIdealGas(params: IdealGasParams): IdealGasResult {
  const R = 8.314
  const nMol = Math.max(1e-6, params.nMol ?? 1)
  const tempK = Math.max(1, params.tempK)
  const volL = Math.max(1e-6, params.volL)
  const pKPa = (nMol * R * tempK) / volL

  const curveCur: PVPoint[] = []
  const curveRef300: PVPoint[] = []
  for (let v = 5; v <= 50; v += 1) {
    curveCur.push({ v, p: (nMol * R * tempK) / v })
    curveRef300.push({ v, p: (nMol * R * 300) / v })
  }

  return { nMol, pKPa, curveCur, curveRef300 }
}
