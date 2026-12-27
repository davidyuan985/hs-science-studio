export type NerveDivisionSubMode = 'nerve' | 'division'
export type StimulusLevel = 'sub' | 'supra' | 'strong'
export type DivisionMode = 'mitosis' | 'meiosis'

export interface ActionPotentialPoint {
  t: number
  mv: number
}

export interface ActionPotentialResult {
  restMv: number
  fired: boolean
  peakMv: number
  afterHyperMv: number
  ionNote: string
  points: ActionPotentialPoint[]
}

export interface DivisionStage {
  label: string
  nuclearDNA: number
  chromosomes: number
  chromatids: number
  dnaPerChrom: number
  note: string
}

export interface CellDivisionResult {
  stages: DivisionStage[]
  current: DivisionStage
}

function easeCosine(u: number): number {
  const c = Math.max(0, Math.min(1, u))
  return 0.5 * (1 - Math.cos(Math.PI * c))
}

function interpAnchors(t: number, anchors: Array<[number, number]>): number {
  if (t <= anchors[0][0]) return anchors[0][1]
  for (let i = 0; i < anchors.length - 1; i++) {
    const [t0, v0] = anchors[i]
    const [t1, v1] = anchors[i + 1]
    if (t <= t1) {
      const span = t1 - t0
      const u = span > 0 ? (t - t0) / span : 1
      return v0 + (v1 - v0) * easeCosine(u)
    }
  }
  return anchors[anchors.length - 1][1]
}

export function simulateActionPotential(params: {
  extNaRatio: number
  stimulusLevel: StimulusLevel
}): ActionPotentialResult {
  const restMv = -70
  const afterHyperMv = -78
  const safeRatio = Math.max(0.25, params.extNaRatio)
  const { stimulusLevel } = params

  const sampleCount = 101 // t = 0.0, 0.1, ..., 10.0 ms

  if (stimulusLevel === 'sub') {
    const peakMv = -62
    const anchors: Array<[number, number]> = [
      [0.0, restMv],
      [1.4, restMv],
      [2.5, peakMv],
      [5.0, restMv],
      [10.0, restMv],
    ]
    const points: ActionPotentialPoint[] = []
    for (let i = 0; i < sampleCount; i++) {
      const t = Number((i * 0.1).toFixed(1))
      const mv = Number(interpAnchors(t, anchors).toFixed(2))
      points.push({ t, mv })
    }
    return {
      restMv,
      fired: false,
      peakMv,
      afterHyperMv,
      ionNote:
        '阈下刺激仅使少量 Na⁺ 通道短暂开放，引起局部微弱去极化（最高 -62 mV），未达阈电位（-55 mV），不触发动作电位，随后迅速恢复静息电位（-70 mV）。',
      points,
    }
  }

  // 全或无原则：阈上刺激与强刺激的峰值严格相同，仅由胞外 Na+ 浓度决定
  const peakMv = Math.round(35 + 26 * Math.log(safeRatio))
  const anchors: Array<[number, number]> =
    stimulusLevel === 'supra'
      ? [
          [0.0, restMv],
          [1.4, restMv],
          [2.1, -55],
          [3.0, peakMv],
          [4.3, restMv],
          [5.2, afterHyperMv],
          [9.6, restMv],
          [10.0, restMv],
        ]
      : [
          [0.0, restMv],
          [1.2, restMv],
          [1.7, -55],
          [2.6, peakMv],
          [3.9, restMv],
          [4.8, afterHyperMv],
          [9.2, restMv],
          [10.0, restMv],
        ]

  const points: ActionPotentialPoint[] = []
  for (let i = 0; i < sampleCount; i++) {
    const t = Number((i * 0.1).toFixed(1))
    const mv = Number(interpAnchors(t, anchors).toFixed(2))
    points.push({ t, mv })
  }

  const stimTag = stimulusLevel === 'strong' ? '强刺激（潜伏期更短）' : '阈上刺激'
  return {
    restMv,
    fired: true,
    peakMv,
    afterHyperMv,
    ionNote:
      `${stimTag}达到阈电位后触发“全或无”动作电位：去极化/反极化由 Na⁺ 顺浓度梯度经通道协助扩散内流形成，` +
      `峰值仅由胞外 Na⁺ 浓度决定（当前 ${safeRatio.toFixed(2)}×，峰值 ${peakMv} mV）；` +
      `复极化与后超极化（${afterHyperMv} mV）由 K⁺ 通道开放外流形成，最终靠 Na⁺-K⁺ 泵主动运输恢复静息分布。`,
    points,
  }
}

const MITOSIS_STAGES: DivisionStage[] = [
  {
    label: '间期 G1',
    nuclearDNA: 4,
    chromosomes: 4,
    chromatids: 0,
    dnaPerChrom: 1,
    note: 'DNA 尚未复制，体细胞（2N=4）每条染色体仅含 1 个 DNA 分子，无姐妹染色单体。',
  },
  {
    label: '间期 G2（S 复制后）',
    nuclearDNA: 8,
    chromosomes: 4,
    chromatids: 8,
    dnaPerChrom: 2,
    note: 'S 期完成核 DNA 复制，核 DNA 由 4 增至 8，染色体数仍为 4，每条染色体含 2 条姐妹染色单体。',
  },
  {
    label: '前/中期',
    nuclearDNA: 8,
    chromosomes: 4,
    chromatids: 8,
    dnaPerChrom: 2,
    note: '染色质螺旋化为染色体，中期各染色体着丝粒整齐排列在赤道板上，染色体:单体:核DNA = 1:2:2。',
  },
  {
    label: '后期（着丝粒分裂）',
    nuclearDNA: 8,
    chromosomes: 8,
    chromatids: 0,
    dnaPerChrom: 1,
    note: '着丝粒一分为二，姐妹染色单体分开成为独立染色体，染色体数暂时加倍至 8，染色单体清零。',
  },
  {
    label: '末期（子细胞）',
    nuclearDNA: 4,
    chromosomes: 4,
    chromatids: 0,
    dnaPerChrom: 1,
    note: '细胞质均等分裂形成 2 个子细胞，核 DNA 与染色体均恢复为体细胞水平（4, 4）。',
  },
]

const MEIOSIS_STAGES: DivisionStage[] = [
  {
    label: '间期 G1',
    nuclearDNA: 4,
    chromosomes: 4,
    chromatids: 0,
    dnaPerChrom: 1,
    note: '减数分裂前的精/卵原细胞（2N=4），DNA 未复制，每条染色体含 1 个 DNA 分子。',
  },
  {
    label: '减 I 前/中/后期',
    nuclearDNA: 8,
    chromosomes: 4,
    chromatids: 8,
    dnaPerChrom: 2,
    note: '已完成 DNA 复制，发生同源染色体联会与分离；着丝粒不分裂，故染色体数仍为 4、含 8 条染色单体。',
  },
  {
    label: '减 I 末（次级细胞）',
    nuclearDNA: 4,
    chromosomes: 2,
    chromatids: 4,
    dnaPerChrom: 2,
    note: '同源染色体分别进入两个子细胞，染色体数目减半至 2（N=2），但着丝粒未分裂，每条染色体仍含 2 个 DNA 分子。',
  },
  {
    label: '减 II 前/中期',
    nuclearDNA: 4,
    chromosomes: 2,
    chromatids: 4,
    dnaPerChrom: 2,
    note: '次级细胞中无同源染色体，中期各染色体着丝粒排列在赤道板上，染色体:单体:核DNA = 1:2:2。',
  },
  {
    label: '减 II 后期（着丝粒分裂）',
    nuclearDNA: 4,
    chromosomes: 4,
    chromatids: 0,
    dnaPerChrom: 1,
    note: '着丝粒分裂，姐妹染色单体分开，染色体数暂时恢复至体细胞水平 4，染色单体清零。',
  },
  {
    label: '末期（配子）',
    nuclearDNA: 2,
    chromosomes: 2,
    chromatids: 0,
    dnaPerChrom: 1,
    note: '形成子细胞（配子），核 DNA 与染色体均为体细胞的一半（2, 2），每条染色体含 1 个 DNA 分子。',
  },
]

export function simulateCellDivision(params: {
  mode: DivisionMode
  stageIndex: number
}): CellDivisionResult {
  const stages = params.mode === 'meiosis' ? MEIOSIS_STAGES : MITOSIS_STAGES
  const idx = Math.max(0, Math.min(stages.length - 1, Math.floor(params.stageIndex)))
  return {
    stages,
    current: stages[idx],
  }
}
