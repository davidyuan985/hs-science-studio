export type MicroSubMode = 'microscope' | 'chromatography' | 'plasmolysis'

export type ChromaCondId = 'normal' | 'no-caco3' | 'no-sio2' | 'line-submerged' | 'yellow-leaf'

export type SolutionType = 'sucrose' | 'kno3'

export interface ChromaBand {
  id: string
  name: string
  color: string
  rf: number
  width: number
  opacity: number
  note: string
}

export interface MicroscopeResult {
  totalMag: number
  ratioTo100: number
  lineCount: number
  areaCount: number
  brightness: '高' | '中' | '低'
  shiftTip: string
  sampleChar: string
  imageChar: string
}

export interface ChromatographyResult {
  cond: ChromaCondId
  label: string
  summary: string
  bands: ChromaBand[]
}

export interface PlasmolysisResult {
  vacuoleRatio: number
  state: string
  waterAbility: string
  detail: string
  recovered: boolean
}

export function simulateMicroscope(params: {
  eyepiece: 5 | 10 | 15
  objective: 10 | 40
  baseLineCount?: number
  baseAreaCount?: number
}): MicroscopeResult {
  const baseLineCount = params.baseLineCount ?? 16
  const baseAreaCount = params.baseAreaCount ?? 64
  const totalMag = params.eyepiece * params.objective
  const ratioTo100 = totalMag / 100
  const lineCount = Math.max(1, Math.round(baseLineCount / ratioTo100))
  const areaCount = Math.max(1, Math.round(baseAreaCount / (ratioTo100 * ratioTo100)))
  const brightness: '高' | '中' | '低' = totalMag <= 100 ? '高' : totalMag <= 200 ? '中' : '低'

  return {
    totalMag,
    ratioTo100,
    lineCount,
    areaCount,
    brightness,
    shiftTip: '物像偏左上 → 装片向左上移动（偏哪移哪）',
    sampleChar: 'b',
    imageChar: 'q',
  }
}

export function simulateChromatography(cond: ChromaCondId): ChromatographyResult {
  if (cond === 'no-caco3') {
    return {
      cond,
      label: '漏加 CaCO₃',
      summary: '未加碳酸钙中和细胞液中的有机酸，叶绿素 a、b 被破坏，两条叶绿素带明显变窄变浅；类胡萝卜素基本不受影响。',
      bands: [
        { id: 'carotene', name: '胡萝卜素', color: '#f97316', rf: 0.92, width: 0.27, opacity: 0.9, note: '基本不受影响，最窄最远' },
        { id: 'xanthophyll', name: '叶黄素', color: '#eab308', rf: 0.72, width: 0.43, opacity: 0.9, note: '基本不受影响，黄色' },
        { id: 'chlA', name: '叶绿素 a', color: '#0d9488', rf: 0.45, width: 0.26, opacity: 0.24, note: '被有机酸破坏，显著变窄变浅' },
        { id: 'chlB', name: '叶绿素 b', color: '#84cc16', rf: 0.28, width: 0.18, opacity: 0.18, note: '被有机酸破坏，显著变窄变浅' },
      ],
    }
  }

  if (cond === 'no-sio2') {
    return {
      cond,
      label: '漏加 SiO₂',
      summary: '未加二氧化硅导致研磨不充分，色素提取量整体下降，四条色素带均变窄、颜色变浅。',
      bands: [
        { id: 'carotene', name: '胡萝卜素', color: '#f97316', rf: 0.92, width: 0.15, opacity: 0.48, note: '研磨不充分，整体变浅' },
        { id: 'xanthophyll', name: '叶黄素', color: '#eab308', rf: 0.72, width: 0.22, opacity: 0.48, note: '研磨不充分，整体变浅' },
        { id: 'chlA', name: '叶绿素 a', color: '#0d9488', rf: 0.45, width: 0.46, opacity: 0.52, note: '仍为相对最宽带，但明显变窄变浅' },
        { id: 'chlB', name: '叶绿素 b', color: '#84cc16', rf: 0.28, width: 0.3, opacity: 0.46, note: '研磨不充分，整体变浅' },
      ],
    }
  }

  if (cond === 'line-submerged') {
    return {
      cond,
      label: '滤液细线浸没层析液',
      summary: '滤液细线没入层析液中，色素直接溶解扩散到层析液里，滤纸条上几乎看不到任何色素带。',
      bands: [
        { id: 'carotene', name: '胡萝卜素', color: '#f97316', rf: 0.92, width: 0.14, opacity: 0.06, note: '已溶于层析液，几乎无条带' },
        { id: 'xanthophyll', name: '叶黄素', color: '#eab308', rf: 0.72, width: 0.14, opacity: 0.06, note: '已溶于层析液，几乎无条带' },
        { id: 'chlA', name: '叶绿素 a', color: '#0d9488', rf: 0.45, width: 0.16, opacity: 0.08, note: '已溶于层析液，几乎无条带' },
        { id: 'chlB', name: '叶绿素 b', color: '#84cc16', rf: 0.28, width: 0.14, opacity: 0.05, note: '已溶于层析液，几乎无条带' },
      ],
    }
  }

  if (cond === 'yellow-leaf') {
    return {
      cond,
      label: '衰老黄叶',
      summary: '衰老叶片中叶绿素大量分解，两条叶绿素带极窄极浅；稳定的胡萝卜素和叶黄素清晰可见。',
      bands: [
        { id: 'carotene', name: '胡萝卜素', color: '#f97316', rf: 0.92, width: 0.28, opacity: 0.92, note: '较稳定，橙黄色清晰' },
        { id: 'xanthophyll', name: '叶黄素', color: '#eab308', rf: 0.72, width: 0.44, opacity: 0.9, note: '较稳定，黄色清晰' },
        { id: 'chlA', name: '叶绿素 a', color: '#0d9488', rf: 0.45, width: 0.14, opacity: 0.12, note: '大量分解，极窄极浅' },
        { id: 'chlB', name: '叶绿素 b', color: '#84cc16', rf: 0.28, width: 0.1, opacity: 0.08, note: '大量分解，几乎不可见' },
      ],
    }
  }

  return {
    cond: 'normal',
    label: '正常操作（新鲜绿叶）',
    summary: '四条色素带分离清晰，自上而下依次为胡萝卜素、叶黄素、叶绿素 a（最宽）、叶绿素 b；溶解度越高迁移越快。',
    bands: [
      { id: 'carotene', name: '胡萝卜素', color: '#f97316', rf: 0.92, width: 0.28, opacity: 0.92, note: '溶解度最大，扩散最快，最窄' },
      { id: 'xanthophyll', name: '叶黄素', color: '#eab308', rf: 0.72, width: 0.45, opacity: 0.92, note: '黄色，扩散较快' },
      { id: 'chlA', name: '叶绿素 a', color: '#0d9488', rf: 0.45, width: 1.0, opacity: 0.96, note: '蓝绿色，含量最多、条带最宽' },
      { id: 'chlB', name: '叶绿素 b', color: '#84cc16', rf: 0.28, width: 0.65, opacity: 0.9, note: '黄绿色，溶解度最小，扩散最慢' },
    ],
  }
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000
}

export function simulatePlasmolysis(params: {
  solution: SolutionType
  conc: number
  tMin: number
}): PlasmolysisResult {
  const c = Math.max(0, Math.min(0.8, params.conc))
  const t = Math.max(0, Math.min(20, params.tMin))

  if (c < 0.12) {
    const ratio = Math.min(1, 0.95 + ((0.12 - c) / 0.12) * 0.05)
    return {
      vacuoleRatio: round3(ratio),
      state: '吸水膨胀',
      waterAbility: '弱（细胞液接近稀释极限）',
      detail: '外界溶液浓度低于细胞液（< 0.15 g/mL），水分子净流入液泡；受刚性细胞壁支撑，细胞不会涨破。',
      recovered: false,
    }
  }

  if (c <= 0.18) {
    return {
      vacuoleRatio: 0.85,
      state: '动态平衡（等渗附近）',
      waterAbility: '中等（进出速率相等）',
      detail: '外界溶液浓度接近等渗临界（约 0.15 g/mL），水分子进出原生质层的速率动态平衡，液泡形态保持稳定。',
      recovered: false,
    }
  }

  if (c > 0.5) {
    const ratio = Math.max(0.28, 0.32 - (c - 0.5) * 0.12)
    return {
      vacuoleRatio: round3(ratio),
      state: '失水过多死亡（无法复原）',
      waterAbility: '失活（膜丧失选择透过性）',
      detail: '外界浓度超过 0.50 g/mL，细胞过度失水导致原生质层死亡，即便换回清水也无法再发生质壁分离复原。',
      recovered: false,
    }
  }

  const severity = (c - 0.18) / (0.5 - 0.18)
  const minRatio = Math.max(0.35, 0.52 - 0.17 * severity)

  if (params.solution === 'sucrose') {
    const progress = 1 - Math.exp(-t / 3.5)
    const ratio = 0.85 - (0.85 - minRatio) * progress
    const state = t < 0.8 ? '开始失水' : progress > 0.82 ? '质壁分离（稳定）' : '质壁分离进行中'
    return {
      vacuoleRatio: round3(ratio),
      state,
      waterAbility: progress > 0.5 ? '强（细胞液浓缩）' : '增强中',
      detail: '蔗糖分子不能通过原生质层进入液泡，细胞持续失水直至内外水势平衡，稳定保持质壁分离状态。',
      recovered: false,
    }
  }

  // KNO3 solution: initial plasmolysis, then active ion uptake drives automatic deplasmolysis
  if (t <= 6) {
    const progress = Math.min(1, t / 4.5)
    const ratio = 0.85 - (0.85 - minRatio) * progress
    return {
      vacuoleRatio: round3(ratio),
      state: t < 0.8 ? '开始失水' : '质壁分离（前期）',
      waterAbility: '强（同时主动吸收 K⁺、NO₃⁻）',
      detail: '前期外界渗透压较高，细胞先失水发生质壁分离；同时细胞膜上的转运蛋白不断主动吸收 K⁺ 和 NO₃⁻。',
      recovered: false,
    }
  }

  if (t < 12) {
    const rec = (t - 6) / 6
    const ratio = minRatio + (0.84 - minRatio) * rec
    return {
      vacuoleRatio: round3(ratio),
      state: '离子入胞，自动复原中',
      waterAbility: '由强转弱（细胞液浓度升高）',
      detail: '随着 K⁺、NO₃⁻ 持续进入液泡，细胞液浓度逐渐超过外界溶液，水分子开始回流，液泡重新膨胀。',
      recovered: false,
    }
  }

  const tail = Math.min(1, (t - 12) / 4)
  const ratio = 0.84 + 0.08 * tail
  return {
    vacuoleRatio: round3(ratio),
    state: '自动复原完成',
    waterAbility: '较弱（已恢复吸水平衡）',
    detail: '细胞主动吸收 K⁺、NO₃⁻ 使细胞液浓度高于外界，无需换用清水即可完成质壁分离自动复原。',
    recovered: true,
  }
}
