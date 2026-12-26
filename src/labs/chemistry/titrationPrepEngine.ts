export type TitrationSystemId = 'strong-strong' | 'weak-acid' | 'weak-base'

export type TitrationErrorId =
  | 'normal'
  | 'read-high-end'
  | 'read-low-end'
  | 'bubble-gone'
  | 'no-rinse-burette'
  | 'rinse-flask'

export type VolumetricOpId =
  | 'normal'
  | 'look-down'
  | 'look-up'
  | 'no-wash'
  | 'hot-dilute'
  | 'add-after-shake'

export interface TitrationResult {
  system: TitrationSystemId
  label: string
  eqVolMl: number
  eqPH: number
  currentPH: number
  indicator: 'phenolphthalein' | 'methyl-orange' | 'either'
  indicatorText: string
  curve: Array<{ v: number; ph: number }>
  errBias: 'high' | 'low' | 'none'
  errTitle: string
  errReason: string
}

export interface VolumetricResult {
  V0Ml: number
  c0: number
  nActual: number
  vActualMl: number
  cActual: number
  relErrorPct: number
  bias: 'high' | 'low' | 'none'
  opLabel: string
  reason: string
  eyeAngleDeg: number
  meniscusOffsetPx: number
}

const V0_ML = 20.0
const C0 = 0.1
const CT = 0.1
const KW = 1e-14
const KA_CH3COOH = 1.75e-5
const KB_NH3 = 1.75e-5

function roundTo(val: number, digits: number): number {
  const factor = Math.pow(10, digits)
  return Math.round(val * factor) / factor
}

/**
 * 精确电荷守恒 + 二分法求解滴定体系 pH（基准：V0=20.00 mL, c0=0.10 mol/L, ct=0.10 mol/L）。
 */
export function solveTitrationPH(system: TitrationSystemId, vAddMl: number): number {
  const v = Math.max(0, Number.isFinite(vAddMl) ? vAddMl : 0)
  const totalV = V0_ML + v

  const evalF = (ph: number): number => {
    const H = Math.pow(10, -ph)
    const OH = KW / H

    if (system === 'strong-strong') {
      // NaOH 滴定 HCl: [H+] - [OH-] = (c0*V0 - ct*V)/(V0+V)
      return H - OH - (C0 * V0_ML - CT * v) / totalV
    }

    if (system === 'weak-acid') {
      // NaOH 滴定 CH3COOH: [H+] + [Na+] - [OH-] - [A-] = 0
      const Na = (CT * v) / totalV
      const cA = (C0 * V0_ML) / totalV
      const Aminus = (cA * KA_CH3COOH) / (KA_CH3COOH + H)
      return H + Na - OH - Aminus
    }

    // HCl 滴定 NH3·H2O: [H+] + [NH4+] - [OH-] - [Cl-] = 0
    const Cl = (CT * v) / totalV
    const cB = (C0 * V0_ML) / totalV
    const NH4 = (cB * KB_NH3) / (KB_NH3 + OH)
    return H + NH4 - OH - Cl
  }

  let lo = 0
  let hi = 14
  for (let i = 0; i < 72; i++) {
    const mid = (lo + hi) * 0.5
    // f(pH) 随 pH 增大单调递减
    if (evalF(mid) > 0) {
      lo = mid
    } else {
      hi = mid
    }
  }

  return (lo + hi) * 0.5
}

const SYSTEM_META: Record<
  TitrationSystemId,
  {
    label: string
    indicator: 'phenolphthalein' | 'methyl-orange' | 'either'
    indicatorText: string
  }
> = {
  'strong-strong': {
    label: 'NaOH 滴定 HCl（强碱滴强酸）',
    indicator: 'either',
    indicatorText: '突跃范围宽（≈4.3–9.7），酚酞或甲基橙均可。',
  },
  'weak-acid': {
    label: 'NaOH 滴定 CH₃COOH（强碱滴弱酸）',
    indicator: 'phenolphthalein',
    indicatorText: '等当点偏碱性（pH≈8.73），宜选酚酞（变色范围 8.2–10.0）。',
  },
  'weak-base': {
    label: 'HCl 滴定 NH₃·H₂O（强酸滴弱碱）',
    indicator: 'methyl-orange',
    indicatorText: '等当点偏酸性（pH≈5.27），宜选甲基橙（变色范围 3.1–4.4）。',
  },
}

const TITRATION_ERRORS: Record<
  TitrationErrorId,
  { bias: 'high' | 'low' | 'none'; title: string; reason: string }
> = {
  normal: {
    bias: 'none',
    title: '标准规范操作',
    reason: '滴定管已润洗、无气泡，平视凹液面最低处读数，锥形瓶仅用蒸馏水洗净，结果无系统误差。',
  },
  'read-high-end': {
    bias: 'high',
    title: '终点仰视读数',
    reason: '酸/碱式滴定管 0 刻度在上方，终点仰视读数时视线斜向上偏，读出的 V(标准) 偏大，待测液浓度偏高。',
  },
  'read-low-end': {
    bias: 'low',
    title: '终点俯视读数',
    reason: '滴定管 0 刻度在上方，终点俯视读数时视线斜向下偏，读出的 V(标准) 偏小，待测液浓度偏低。',
  },
  'bubble-gone': {
    bias: 'high',
    title: '滴定前尖嘴有气泡，终点消失',
    reason: '气泡逸出占据的体积被误计为消耗的标准液体积，导致读取的 V(标准) 偏大，测定结果偏高。',
  },
  'no-rinse-burette': {
    bias: 'high',
    title: '滴定管未用标准液润洗',
    reason: '内壁残留蒸馏水稀释了标准液，到达等当点需消耗更大体积的标准液，测定结果偏高。',
  },
  'rinse-flask': {
    bias: 'high',
    title: '锥形瓶用待测液润洗',
    reason: '锥形瓶内壁额外残留了待测溶质，使实际待测物质的量增多，耗用标准液体积偏大，结果偏高。',
  },
}

function buildCurve(system: TitrationSystemId): Array<{ v: number; ph: number }> {
  const volumes: number[] = []
  for (let v = 0; v < 18; v += 1) volumes.push(v)
  for (let i = 0; i <= 20; i++) volumes.push(roundTo(18 + i * 0.2, 2))
  // 等当点附近再加密
  for (const extra of [19.7, 19.85, 19.9, 19.95, 19.98, 20.0, 20.02, 20.05, 20.1, 20.15, 20.3]) {
    volumes.push(extra)
  }
  for (let v = 23; v <= 40; v += 1) volumes.push(v)

  const uniqueSorted = Array.from(new Set(volumes)).sort((a, b) => a - b)
  return uniqueSorted.map(v => ({
    v,
    ph: roundTo(solveTitrationPH(system, v), 3),
  }))
}

export function simulateTitration(
  system: TitrationSystemId,
  vAddMl: number,
  errId: TitrationErrorId = 'normal',
): TitrationResult {
  const clampedV = Math.max(0, Math.min(40, Number.isFinite(vAddMl) ? vAddMl : 0))
  const meta = SYSTEM_META[system]
  const err = TITRATION_ERRORS[errId]
  const eqVolMl = (C0 * V0_ML) / CT
  return {
    system,
    label: meta.label,
    eqVolMl,
    eqPH: roundTo(solveTitrationPH(system, eqVolMl), 2),
    currentPH: roundTo(solveTitrationPH(system, clampedV), 2),
    indicator: meta.indicator,
    indicatorText: meta.indicatorText,
    curve: buildCurve(system),
    errBias: err.bias,
    errTitle: err.title,
    errReason: err.reason,
  }
}

export function simulateVolumetric(params: {
  V0Ml: number
  c0: number
  op: VolumetricOpId
}): VolumetricResult {
  const V0Ml = Math.max(10, Number.isFinite(params.V0Ml) ? params.V0Ml : 250)
  const c0 = Math.max(0.01, Number.isFinite(params.c0) ? params.c0 : 0.1)
  const n0 = c0 * (V0Ml / 1000)

  let nActual = n0
  let vActualMl = V0Ml
  let opLabel = '规范平视定容'
  let reason = '洗涤液全部转入容量瓶，冷却至室温后平视刻度线使凹液面最低处恰好相切，浓度准确。'
  let eyeAngleDeg = 0
  let meniscusOffsetPx = 0

  switch (params.op) {
    case 'look-down':
      vActualMl = V0Ml * 0.98
      opLabel = '俯视刻度线定容'
      reason = '俯视时视线斜向下穿过刻度线与凹液面，液面实际尚未到达刻度线，V 偏小（0.98 V₀）→ c 偏高。'
      eyeAngleDeg = 22
      meniscusOffsetPx = 10
      break
    case 'look-up':
      vActualMl = V0Ml * 1.02
      opLabel = '仰视刻度线定容'
      reason = '仰视时视线斜向上穿过刻度线与凹液面，液面实际已超过刻度线，V 偏大（1.02 V₀）→ c 偏低。'
      eyeAngleDeg = -22
      meniscusOffsetPx = -10
      break
    case 'no-wash':
      nActual = n0 * 0.95
      opLabel = '未洗涤烧杯与玻璃棒'
      reason = '部分溶质残留在烧杯内壁与玻璃棒上，移入容量瓶的溶质 n 偏小（0.95 n₀）→ c 偏低。'
      eyeAngleDeg = 0
      meniscusOffsetPx = 0
      break
    case 'hot-dilute':
      vActualMl = V0Ml * 0.975
      opLabel = '未冷却至室温即定容'
      reason = '热溶液体积膨胀，趁热定容后恢复室温液面收缩下降，实际 V 偏小（0.975 V₀）→ c 偏高。'
      eyeAngleDeg = 0
      meniscusOffsetPx = 12
      break
    case 'add-after-shake':
      vActualMl = V0Ml * 1.025
      opLabel = '摇匀后见液面下降又补水'
      reason = '摇匀后瓶颈壁附着少量溶液导致液面略低于刻度线属正常现象，补加水使 V 偏大（1.025 V₀）→ c 偏低。'
      eyeAngleDeg = 0
      meniscusOffsetPx = -12
      break
    case 'normal':
    default:
      break
  }

  const cActual = nActual / (vActualMl / 1000)
  const relErrorPct = ((cActual - c0) / c0) * 100
  const bias: 'high' | 'low' | 'none' =
    Math.abs(relErrorPct) < 1e-9 ? 'none' : relErrorPct > 0 ? 'high' : 'low'

  return {
    V0Ml,
    c0,
    nActual: roundTo(nActual, 6),
    vActualMl: roundTo(vActualMl, 2),
    cActual: roundTo(cActual, 4),
    relErrorPct: roundTo(relErrorPct, 2),
    bias,
    opLabel,
    reason,
    eyeAngleDeg,
    meniscusOffsetPx,
  }
}

export const TITRATION_SYSTEMS: Array<{ id: TitrationSystemId; short: string }> = [
  { id: 'strong-strong', short: 'HCl + NaOH' },
  { id: 'weak-acid', short: 'CH₃COOH + NaOH' },
  { id: 'weak-base', short: 'NH₃·H₂O + HCl' },
]

export const TITRATION_ERROR_BTNS: Array<{ id: TitrationErrorId; label: string }> = [
  { id: 'normal', label: '规范操作' },
  { id: 'read-high-end', label: '终点仰视' },
  { id: 'read-low-end', label: '终点俯视' },
  { id: 'bubble-gone', label: '气泡消失' },
  { id: 'no-rinse-burette', label: '滴定管未润洗' },
  { id: 'rinse-flask', label: '锥形瓶润洗' },
]

export const VOLUMETRIC_OP_BTNS: Array<{ id: VolumetricOpId; label: string }> = [
  { id: 'normal', label: '平视定容' },
  { id: 'look-down', label: '俯视定容' },
  { id: 'look-up', label: '仰视定容' },
  { id: 'no-wash', label: '未洗烧杯' },
  { id: 'hot-dilute', label: '趁热定容' },
  { id: 'add-after-shake', label: '摇匀后补水' },
]
