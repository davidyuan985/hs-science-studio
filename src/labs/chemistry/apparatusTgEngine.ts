export type TgSampleId = 'cuso4-5h2o' | 'cac2o4-h2o' | 'feso4-7h2o'

export type ApparatusExpId = 'fecl3' | 'dry-cl2'

export type ApparatusConfig = {
  purifyBeforeDry: boolean
  endDryingTube: boolean
  antiSuckBack: boolean
}

export interface TgStage {
  tempStart: number
  tempEnd: number
  residualPct: number
  formula: string
  lostGas: string
  equation: string
}

export interface TgCurveResult {
  sampleId: TgSampleId
  name: string
  molarMass: number
  tempC: number
  residualPct: number
  currentStage: TgStage
  stages: TgStage[]
  curve: Array<{ temp: number; pct: number }>
}

export interface ApparatusNode {
  id: string
  label: string
  status: 'ok' | 'error'
  detail: string
}

export interface ApparatusDiagnosis {
  isValid: boolean
  nodes: ApparatusNode[]
  issues: string[]
}

function round1(val: number): number {
  return Math.round(val * 10) / 10
}

function pctOf(mRem: number, mInit: number): number {
  return round1((mRem / mInit) * 100)
}

const TG_SAMPLES: Record<
  TgSampleId,
  { name: string; molarMass: number; stages: TgStage[] }
> = {
  'cuso4-5h2o': {
    name: '胆矾 CuSO₄·5H₂O',
    molarMass: 250,
    stages: [
      {
        tempStart: 25,
        tempEnd: 100,
        residualPct: pctOf(250, 250),
        formula: 'CuSO4·5H2O',
        lostGas: '无',
        equation: 'CuSO₄·5H₂O（常温稳定）',
      },
      {
        tempStart: 110,
        tempEnd: 140,
        residualPct: pctOf(214, 250),
        formula: 'CuSO4·3H2O',
        lostGas: '2 H₂O',
        equation: 'CuSO₄·5H₂O → CuSO₄·3H₂O + 2H₂O↑',
      },
      {
        tempStart: 150,
        tempEnd: 230,
        residualPct: pctOf(178, 250),
        formula: 'CuSO4·H2O',
        lostGas: '2 H₂O',
        equation: 'CuSO₄·3H₂O → CuSO₄·H₂O + 2H₂O↑',
      },
      {
        tempStart: 250,
        tempEnd: 620,
        residualPct: pctOf(160, 250),
        formula: 'CuSO4',
        lostGas: 'H₂O',
        equation: 'CuSO₄·H₂O → CuSO₄ + H₂O↑',
      },
      {
        tempStart: 700,
        tempEnd: 950,
        residualPct: pctOf(80, 250),
        formula: 'CuO',
        lostGas: 'SO₃（或 SO₂ + ½O₂）',
        equation: 'CuSO₄ → CuO + SO₃↑',
      },
    ],
  },
  'cac2o4-h2o': {
    name: '一水合草酸钙 CaC₂O₄·H₂O',
    molarMass: 146,
    stages: [
      {
        tempStart: 25,
        tempEnd: 150,
        residualPct: pctOf(146, 146),
        formula: 'CaC2O4·H2O',
        lostGas: '无',
        equation: 'CaC₂O₄·H₂O（常温稳定）',
      },
      {
        tempStart: 200,
        tempEnd: 420,
        residualPct: pctOf(128, 146),
        formula: 'CaC2O4',
        lostGas: 'H₂O',
        equation: 'CaC₂O₄·H₂O → CaC₂O₄ + H₂O↑',
      },
      {
        tempStart: 500,
        tempEnd: 700,
        residualPct: pctOf(100, 146),
        formula: 'CaCO3',
        lostGas: 'CO',
        equation: 'CaC₂O₄ → CaCO₃ + CO↑',
      },
      {
        tempStart: 800,
        tempEnd: 950,
        residualPct: pctOf(56, 146),
        formula: 'CaO',
        lostGas: 'CO₂',
        equation: 'CaCO₃ → CaO + CO₂↑',
      },
    ],
  },
  'feso4-7h2o': {
    name: '绿矾 FeSO₄·7H₂O（空气中焙烧）',
    molarMass: 278,
    stages: [
      {
        tempStart: 25,
        tempEnd: 100,
        residualPct: pctOf(278, 278),
        formula: 'FeSO4·7H2O',
        lostGas: '无',
        equation: 'FeSO₄·7H₂O（常温稳定）',
      },
      {
        tempStart: 140,
        tempEnd: 250,
        residualPct: pctOf(170, 278),
        formula: 'FeSO4·H2O',
        lostGas: '6 H₂O',
        equation: 'FeSO₄·7H₂O → FeSO₄·H₂O + 6H₂O↑',
      },
      {
        tempStart: 300,
        tempEnd: 520,
        residualPct: pctOf(152, 278),
        formula: 'FeSO4',
        lostGas: 'H₂O',
        equation: 'FeSO₄·H₂O → FeSO₄ + H₂O↑',
      },
      {
        tempStart: 650,
        tempEnd: 950,
        residualPct: pctOf(80, 278),
        formula: '1/2 Fe2O3',
        lostGas: 'SO₂ / SO₃',
        equation: '2FeSO₄ → Fe₂O₃ + SO₂↑ + SO₃↑',
      },
    ],
  },
}

function evalResidual(stages: TgStage[], tempC: number): { pct: number; stage: TgStage } {
  const first = stages[0]
  if (tempC <= first.tempEnd) {
    return { pct: first.residualPct, stage: first }
  }

  for (let i = 0; i < stages.length - 1; i++) {
    const cur = stages[i]
    const next = stages[i + 1]
    if (tempC > cur.tempEnd && tempC < next.tempStart) {
      const span = Math.max(1, next.tempStart - cur.tempEnd)
      const u = (tempC - cur.tempEnd) / span
      // 平滑 S 型台阶过渡
      const smooth = u * u * (3 - 2 * u)
      const pct = round1(cur.residualPct + (next.residualPct - cur.residualPct) * smooth)
      return { pct, stage: u >= 0.5 ? next : cur }
    }
    if (tempC >= next.tempStart && tempC <= next.tempEnd) {
      return { pct: next.residualPct, stage: next }
    }
  }

  const last = stages[stages.length - 1]
  return { pct: last.residualPct, stage: last }
}

export function simulateTgCurve(sampleId: TgSampleId, tempC: number): TgCurveResult {
  const sample = TG_SAMPLES[sampleId]
  const clampedTemp = Math.max(25, Math.min(950, Number.isFinite(tempC) ? tempC : 25))
  const { pct, stage } = evalResidual(sample.stages, clampedTemp)

  const temps: number[] = []
  for (let t = 25; t <= 950; t += 10) temps.push(t)
  for (const s of sample.stages) {
    temps.push(s.tempStart, s.tempEnd)
  }
  const uniqueTemps = Array.from(new Set(temps)).sort((a, b) => a - b)
  const curve = uniqueTemps.map(t => ({
    temp: t,
    pct: evalResidual(sample.stages, t).pct,
  }))

  return {
    sampleId,
    name: sample.name,
    molarMass: sample.molarMass,
    tempC: clampedTemp,
    residualPct: pct,
    currentStage: stage,
    stages: sample.stages,
    curve,
  }
}

export function diagnoseApparatus(expId: ApparatusExpId, cfg: ApparatusConfig): ApparatusDiagnosis {
  const issues: string[] = []

  if (!cfg.purifyBeforeDry) {
    issues.push('先干燥后除杂会重新带入水蒸气')
  }
  if (expId === 'fecl3' && !cfg.endDryingTube) {
    issues.push('缺少末端防潮干燥管，FeCl₃ 极易潮解水解')
  }
  if (!cfg.antiSuckBack) {
    issues.push('尾气直接插入液面且无防倒吸措施，易引发倒吸')
  }

  const purifyOk = cfg.purifyBeforeDry
  const endDryOk = expId === 'fecl3' ? cfg.endDryingTube : true
  const tailOk = cfg.antiSuckBack

  const nodes: ApparatusNode[] =
    expId === 'fecl3'
      ? [
          {
            id: 'gen',
            label: '发生装置',
            status: 'ok',
            detail: 'MnO₂ + 浓盐酸(△) 制取 Cl₂',
          },
          {
            id: 'purify',
            label: purifyOk ? '除杂 → 干燥' : '干燥 → 除杂',
            status: purifyOk ? 'ok' : 'error',
            detail: purifyOk
              ? '先饱和食盐水除 HCl，再浓 H₂SO₄ 干燥'
              : '顺序颠倒，气体通过食盐水会重新带出水蒸气',
          },
          {
            id: 'react',
            label: '制备反应管',
            status: 'ok',
            detail: '炽热铁粉与干燥 Cl₂ 生成 FeCl₃ 蒸气并冷凝收集',
          },
          {
            id: 'end-dry',
            label: '末端干燥管',
            status: endDryOk ? 'ok' : 'error',
            detail: endDryOk
              ? '碱石灰/无水 CaCl₂ 阻断尾气水汽倒灌'
              : '未连接防潮干燥管，FeCl₃ 遇水汽立即潮解水解',
          },
          {
            id: 'tail',
            label: '尾气吸收',
            status: tailOk ? 'ok' : 'error',
            detail: tailOk
              ? 'NaOH 溶液配合倒置漏斗防倒吸吸收多余 Cl₂'
              : '导管直插液面且无防倒吸装置，易发生倒吸',
          },
        ]
      : [
          {
            id: 'gen',
            label: '发生装置',
            status: 'ok',
            detail: 'MnO₂ + 浓盐酸(△) 制取 Cl₂',
          },
          {
            id: 'purify',
            label: purifyOk ? '除杂 → 干燥' : '干燥 → 除杂',
            status: purifyOk ? 'ok' : 'error',
            detail: purifyOk
              ? '先饱和食盐水除 HCl，再浓 H₂SO₄ 干燥'
              : '顺序颠倒，气体重新混入水蒸气',
          },
          {
            id: 'collect',
            label: '集气瓶收集',
            status: 'ok',
            detail: '向上排空气法（长进短出）收集纯净干燥 Cl₂',
          },
          {
            id: 'tail',
            label: '尾气吸收',
            status: tailOk ? 'ok' : 'error',
            detail: tailOk
              ? 'NaOH 溶液 + 防倒吸装置吸收多余 Cl₂'
              : '尾气直插液面无防倒吸，易倒吸污染',
          },
        ]

  return {
    isValid: issues.length === 0,
    nodes,
    issues,
  }
}

export const TG_SAMPLE_BTNS: Array<{ id: TgSampleId; label: string }> = [
  { id: 'cuso4-5h2o', label: 'CuSO₄·5H₂O' },
  { id: 'cac2o4-h2o', label: 'CaC₂O₄·H₂O' },
  { id: 'feso4-7h2o', label: 'FeSO₄·7H₂O' },
]

export const APPARATUS_EXP_BTNS: Array<{ id: ApparatusExpId; label: string }> = [
  { id: 'fecl3', label: '无水 FeCl₃ 制备' },
  { id: 'dry-cl2', label: '纯净干燥 Cl₂ 制取' },
]
