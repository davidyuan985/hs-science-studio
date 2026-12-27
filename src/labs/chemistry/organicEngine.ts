export type FunctionalGroupId =
  | 'alkene'
  | 'haloalkane'
  | 'alcohol'
  | 'aldehyde'
  | 'acid'
  | 'ester'

export type FunctionalNode = {
  id: FunctionalGroupId
  label: string
  groupFormula: string
  x: number
  y: number
}

export type FunctionalEdge = {
  id: string
  from: FunctionalGroupId
  to: FunctionalGroupId
  label: string
  curveOffset?: number
}

export type ReagentId =
  | 'naoh-h2o'
  | 'naoh-etoh'
  | 'o2-cu'
  | 'tollens'
  | 'h2so4-170'
  | 'nahco3'
  | 'br2-ccl4'
  | 'hbr'

export type ReagentInfo = {
  id: ReagentId
  label: string
  reactionType: string
  equation: string
  equationLatex: string
  secondaryEquation?: string
  conditionPitfall: string
  idTestResult: string
  activeEdgeIds: string[]
  highlightNodes: FunctionalGroupId[]
}

export const FUNCTIONAL_NODES: readonly FunctionalNode[] = [
  { id: 'alkene', label: '烯烃', groupFormula: 'C=C', x: 76, y: 128 },
  { id: 'haloalkane', label: '卤代烃', groupFormula: '−X', x: 204, y: 54 },
  { id: 'alcohol', label: '醇', groupFormula: '−OH', x: 204, y: 202 },
  { id: 'aldehyde', label: '醛', groupFormula: '−CHO', x: 356, y: 202 },
  { id: 'acid', label: '羧酸', groupFormula: '−COOH', x: 468, y: 128 },
  { id: 'ester', label: '酯', groupFormula: '−COO−', x: 356, y: 54 },
]

export const FUNCTIONAL_EDGES: readonly FunctionalEdge[] = [
  { id: 'alkene-to-halo', from: 'alkene', to: 'haloalkane', label: '加成', curveOffset: -20 },
  { id: 'halo-to-alkene', from: 'haloalkane', to: 'alkene', label: '消去', curveOffset: -18 },
  { id: 'halo-to-alcohol', from: 'haloalkane', to: 'alcohol', label: '水解(取代)', curveOffset: -22 },
  { id: 'alcohol-to-halo', from: 'alcohol', to: 'haloalkane', label: '取代', curveOffset: -22 },
  { id: 'alcohol-to-alkene', from: 'alcohol', to: 'alkene', label: '消去脱水', curveOffset: 24 },
  { id: 'alcohol-to-aldehyde', from: 'alcohol', to: 'aldehyde', label: '催化氧化', curveOffset: 16 },
  { id: 'aldehyde-to-alcohol', from: 'aldehyde', to: 'alcohol', label: '加氢还原', curveOffset: 18 },
  { id: 'aldehyde-to-acid', from: 'aldehyde', to: 'acid', label: '氧化', curveOffset: 20 },
  { id: 'acid-to-ester', from: 'acid', to: 'ester', label: '酯化', curveOffset: -18 },
  { id: 'ester-to-alcohol', from: 'ester', to: 'alcohol', label: '水解', curveOffset: 0 },
  { id: 'ester-to-acid', from: 'ester', to: 'acid', label: '水解', curveOffset: -18 },
]

export const REAGENTS: readonly ReagentInfo[] = [
  {
    id: 'naoh-h2o',
    label: 'NaOH/H₂O Δ',
    reactionType: '水解反应（取代）',
    equation: 'CH₃CH₂Br + NaOH —(H₂O, Δ)→ CH₃CH₂OH + NaBr',
    equationLatex: '\\mathrm{CH_3CH_2Br + NaOH \\xrightarrow[\\Delta]{H_2O} CH_3CH_2OH + NaBr}',
    secondaryEquation: '酯碱性水解（皂化）：CH₃COOCH₂CH₃ + NaOH —(H₂O, Δ)→ CH₃COONa + CH₃CH₂OH',
    conditionPitfall: '必须是【水溶液】条件！换成乙醇溶液则由水解（取代）变成消去生成烯烃；卤代烃检验卤素须先加稀 HNO₃ 酸化再滴 AgNO₃。',
    idTestResult: '卤代烃水解后加足量稀 HNO₃ 酸化，再滴加 AgNO₃ 溶液产生 AgCl(白)/AgBr(淡黄)/AgI(黄) 沉淀。',
    activeEdgeIds: ['halo-to-alcohol', 'ester-to-alcohol', 'ester-to-acid'],
    highlightNodes: ['haloalkane', 'alcohol', 'ester', 'acid'],
  },
  {
    id: 'naoh-etoh',
    label: 'NaOH/EtOH Δ',
    reactionType: '消去反应',
    equation: 'CH₃CH₂Br + NaOH —(乙醇, Δ)→ CH₂=CH₂↑ + NaBr + H₂O',
    equationLatex: '\\mathrm{CH_3CH_2Br + NaOH \\xrightarrow[\\Delta]{\\text{乙醇}} CH_2=CH_2\\uparrow + NaBr + H_2O}',
    conditionPitfall: '仅当 β-C 上有氢原子时才能发生消去；如 CH₃Br 或 (CH₃)₃CCH₂Br 无 β-H，不能发生消去反应。',
    idTestResult: '生成的烯烃经水洗除去乙醇蒸气后，可使溴的四氯化碳溶液或酸性 KMnO₄ 溶液褪色。',
    activeEdgeIds: ['halo-to-alkene'],
    highlightNodes: ['haloalkane', 'alkene'],
  },
  {
    id: 'o2-cu',
    label: 'O₂/Cu Δ',
    reactionType: '催化氧化',
    equation: '2CH₃CH₂OH + O₂ —(Cu, Δ)→ 2CH₃CHO + 2H₂O',
    equationLatex: '\\mathrm{2CH_3CH_2OH + O_2 \\xrightarrow[\\Delta]{Cu} 2CH_3CHO + 2H_2O}',
    secondaryEquation: '2CH₃CHO + O₂ —(催化剂, Δ)→ 2CH₃COOH',
    conditionPitfall: 'α-C 有 ≥2 个 H 的伯醇氧化为醛；仅 1 个 H 的仲醇氧化为酮；无 α-H 的叔醇（如 (CH₃)₃COH）不能被催化氧化。',
    idTestResult: '紫红色铜丝灼烧变黑（CuO），趁热伸入乙醇蒸气中立即恢复亮红色并散发出刺激性乙醛气味。',
    activeEdgeIds: ['alcohol-to-aldehyde', 'aldehyde-to-acid'],
    highlightNodes: ['alcohol', 'aldehyde', 'acid'],
  },
  {
    id: 'tollens',
    label: 'Ag(NH₃)₂OH',
    reactionType: '银镜反应（弱氧化）',
    equation: 'CH₃CHO + 2[Ag(NH₃)₂]OH —(水浴Δ)→ CH₃COONH₄ + 2Ag↓ + 3NH₃ + H₂O',
    equationLatex: '\\mathrm{CH_3CHO + 2[Ag(NH_3)_2]OH \\xrightarrow{\\text{水浴}\\Delta} CH_3COONH_4 + 2Ag\\downarrow + 3NH_3 + H_2O}',
    conditionPitfall: '必须用洁净试管和【水浴加热】，禁止振荡试管；产物为羧酸铵盐（酸化后才得羧酸）；甲酸及甲酸酯因含醛基结构也可发生银镜反应。',
    idTestResult: '试管内壁析出光亮银镜——鉴别醛基（−CHO）的经典特征反应。',
    activeEdgeIds: ['aldehyde-to-acid'],
    highlightNodes: ['aldehyde', 'acid'],
  },
  {
    id: 'h2so4-170',
    label: '浓H₂SO₄ 170℃',
    reactionType: '消去反应（分子内脱水）',
    equation: 'CH₃CH₂OH —(浓H₂SO₄, 170℃)→ CH₂=CH₂↑ + H₂O',
    equationLatex: '\\mathrm{CH_3CH_2OH \\xrightarrow[170^\\circ\\mathrm{C}]{\\text{浓}H_2SO_4} CH_2=CH_2\\uparrow + H_2O}',
    conditionPitfall: '温度严格控制在 170℃！若为 140℃ 则发生分子间脱水生成乙醚（取代反应）；需放碎瓷片防暴沸，产物中常混有 SO₂/CO₂，验烯前需用 NaOH 溶液吸收。',
    idTestResult: '生成的乙烯经 NaOH 碱洗后通入 Br₂/CCl₄ 褪色（排除 SO₂ 干扰）。',
    activeEdgeIds: ['alcohol-to-alkene'],
    highlightNodes: ['alcohol', 'alkene'],
  },
  {
    id: 'nahco3',
    label: 'NaHCO₃',
    reactionType: '酸碱中和（强酸制弱酸）',
    equation: 'CH₃COOH + NaHCO₃ → CH₃COONa + CO₂↑ + H₂O',
    equationLatex: '\\mathrm{CH_3COOH + NaHCO_3 \\longrightarrow CH_3COONa + CO_2\\uparrow + H_2O}',
    conditionPitfall: '酸性顺序：羧酸 > H₂CO₃ > 苯酚 > HCO₃⁻ > 醇。因此 NaHCO₃ 只与羧酸反应放出 CO₂，与苯酚、醇、醛、酯均不反应。',
    idTestResult: '立刻产生无色无味气体（CO₂，可使澄清石灰水变浑浊）——鉴别羧基（−COOH）的专一试剂。',
    activeEdgeIds: [],
    highlightNodes: ['acid'],
  },
  {
    id: 'br2-ccl4',
    label: 'Br₂/CCl₄',
    reactionType: '亲电加成反应',
    equation: 'CH₂=CH₂ + Br₂ —(CCl₄)→ CH₂BrCH₂Br',
    equationLatex: '\\mathrm{CH_2=CH_2 + Br_2 \\xrightarrow{CCl_4} CH_2BrCH_2Br}',
    conditionPitfall: '用 Br₂ 的 CCl₄ 溶液而非溴水，可避免 HBrO 等副产物及萃取假褪色；注意区分：苯与 Br₂/CCl₄ 互溶且不反应（溶液仍呈橙红色不褪色；而苯加溴水会分层并发生萃取褪色），烯烃/炔烃才会真正反应褪色。',
    idTestResult: '橙红色 Br₂/CCl₄ 溶液迅速褪色且无 HBr 白雾产生——检验碳碳双键/三键的特征方法。',
    activeEdgeIds: ['alkene-to-halo'],
    highlightNodes: ['alkene', 'haloalkane'],
  },
  {
    id: 'hbr',
    label: 'HBr',
    reactionType: '加成（烯烃）/ 取代（醇）',
    equation: 'CH₂=CH₂ + HBr → CH₃CH₂Br',
    equationLatex: '\\mathrm{CH_2=CH_2 + HBr \\longrightarrow CH_3CH_2Br}',
    secondaryEquation: '醇与 HBr 取代：CH₃CH₂OH + HBr —(Δ)→ CH₃CH₂Br + H₂O',
    conditionPitfall: '不对称烯烃与 HBr 加成通常遵循马氏规则（H 加在含 H 较多的不饱和碳原子上）；醇与 HBr 发生取代时需加热并可加入少量酸催化。',
    idTestResult: '常温即可与烯烃反应生成油状不溶于水的卤代烃液体（密度大于水，沉于下层）。',
    activeEdgeIds: ['alkene-to-halo', 'alcohol-to-halo'],
    highlightNodes: ['alkene', 'alcohol', 'haloalkane'],
  },
]

export function getReagentInfo(id: ReagentId): ReagentInfo {
  const found = REAGENTS.find(r => r.id === id)
  return found ?? REAGENTS[0]
}

// ─── Unsaturation Degree Calculator ────────────────────────────────

export type UnsaturationInput = {
  C: number
  H: number
  N?: number
  O?: number
  X?: number
}

export type UnsaturationResult = {
  valid: boolean
  omega: number | null
  numerator: number
  formulaText: string
  errorText?: string
  structureHint: string
  benzeneLikely: boolean
}

export function calculateUnsaturation(input: UnsaturationInput): UnsaturationResult {
  const C = input.C
  const H = input.H
  const N = input.N ?? 0
  const O = input.O ?? 0
  const X = input.X ?? 0

  const formulaParts: string[] = []
  if (C > 0) formulaParts.push(C === 1 ? 'C' : `C${C}`)
  if (H > 0) formulaParts.push(H === 1 ? 'H' : `H${H}`)
  if (N > 0) formulaParts.push(N === 1 ? 'N' : `N${N}`)
  if (O > 0) formulaParts.push(O === 1 ? 'O' : `O${O}`)
  if (X > 0) formulaParts.push(X === 1 ? 'X' : `X${X}`)
  const formulaText = formulaParts.join('') || '（空分子式）'

  const vals = [C, H, N, O, X]
  if (vals.some(v => !Number.isFinite(v) || v < 0 || !Number.isInteger(v))) {
    return {
      valid: false,
      omega: null,
      numerator: 0,
      formulaText,
      errorText: '原子个数必须为非负整数。',
      structureHint: '请调整滑块或输入非负整数。',
      benzeneLikely: false,
    }
  }

  const numerator = 2 * C + 2 + N - H - X

  if (numerator < 0) {
    return {
      valid: false,
      omega: null,
      numerator,
      formulaText,
      errorText: `不饱和度分子 2C+2+N−H−X = ${numerator} < 0：氢/卤原子数超过成键饱和上限，该分子式不可能存在。`,
      structureHint: '请减少 H/X 或增加 C/N 后重试。',
      benzeneLikely: false,
    }
  }

  if (numerator % 2 !== 0) {
    return {
      valid: false,
      omega: null,
      numerator,
      formulaText,
      errorText: `分子 2C+2+N−H−X = ${numerator} 为奇数：违背氮规则（可能为自由基/离子，非稳定中性分子）。`,
      structureHint: '稳定中性分子的 (H + X) 与 N 须同奇同偶。',
      benzeneLikely: false,
    }
  }

  const omega = numerator / 2
  const benzeneLikely = omega >= 4 && C >= 6

  let structureHint = ''
  if (omega === 0) {
    structureHint = '饱和链状结构：可能为烷烃、饱和醇/醚、胺或饱和卤代烃（不含双键、三键或环）。'
  } else if (omega === 1) {
    structureHint = '含 1 个双键或 1 个环：可能为烯烃、环烷烃、醛、酮、饱和一元羧酸或酯。'
  } else if (omega === 2) {
    structureHint = '含 1 个三键、2 个双键、2 个环，或“1 双键 + 1 环”组合（如炔烃、二烯烃、二元醛/酸）。'
  } else if (omega === 3) {
    structureHint = '高度不饱和非苯结构（3 个双键/环组合），可能为环烯酮、多炔或稠环衍生物。'
  } else if (benzeneLikely) {
    structureHint = `Ω = ${omega} ≥ 4 且 C ≥ 6：高度提示分子中可能含有一个苯环（苯环本身贡献 Ω = 4）${omega > 4 ? `，其余 Ω = ${omega - 4} 为支链双键/三键或附加环` : ''}。`
  } else {
    structureHint = `Ω = ${omega}，但 C = ${C} < 6，无法构成苯环，必含多个重键或小环。`
  }

  return {
    valid: true,
    omega,
    numerator,
    formulaText,
    structureHint,
    benzeneLikely,
  }
}

// ─── Classic ¹H-NMR & Chiral-Carbon Explorer ───────────────────────

export type NmrPresetFormula = 'C4H10O' | 'C4H8O2' | 'C8H10'

export type NmrMultiplicity = 's' | 'd' | 't' | 'q' | 'm'

export type NmrSignal = {
  shiftPpm: number
  protons: number
  multiplicity: NmrMultiplicity
  label: string
}

export type IsomerNmrData = {
  id: string
  formula: NmrPresetFormula
  omega: number
  name: string
  structuralFormula: string
  chiralCount: number
  chiralNote: string
  signals: NmrSignal[]
  caveat?: string
}

export const NMR_PRESET_FORMULAS: readonly { id: NmrPresetFormula; label: string; omega: number }[] = [
  { id: 'C4H10O', label: 'C₄H₁₀O', omega: 0 },
  { id: 'C4H8O2', label: 'C₄H₈O₂', omega: 1 },
  { id: 'C8H10', label: 'C₈H₁₀', omega: 4 },
]

export const ISOMER_NMR_CATALOG: readonly IsomerNmrData[] = [
  // C4H10O (Ω = 0)
  {
    id: '1-butanol',
    formula: 'C4H10O',
    omega: 0,
    name: '1-丁醇',
    structuralFormula: 'CH₃−CH₂−CH₂−CH₂−OH',
    chiralCount: 0,
    chiralNote: '所有碳原子均至少连接 2 个相同原子/基团，无手性碳原子。',
    signals: [
      { shiftPpm: 0.94, protons: 3, multiplicity: 't', label: '−CH₃ (C4)' },
      { shiftPpm: 1.38, protons: 2, multiplicity: 'm', label: '−CH₂− (C3)' },
      { shiftPpm: 1.54, protons: 2, multiplicity: 'm', label: '−CH₂− (C2)' },
      { shiftPpm: 2.25, protons: 1, multiplicity: 's', label: '−OH' },
      { shiftPpm: 3.63, protons: 2, multiplicity: 't', label: '−CH₂O− (C1)' },
    ],
  },
  {
    id: '2-butanol',
    formula: 'C4H10O',
    omega: 0,
    name: '2-丁醇',
    structuralFormula: 'CH₃−*CH(OH)−CH₂−CH₃',
    chiralCount: 1,
    chiralNote: '2 号碳（*CH）分别连有 −H、−OH、−CH₃、−CH₂CH₃ 四个不同基团，为 1 个手性碳原子（存在 R/S 对映异构体）。',
    signals: [
      { shiftPpm: 0.93, protons: 3, multiplicity: 't', label: '−CH₃ (C4)' },
      { shiftPpm: 1.18, protons: 3, multiplicity: 'd', label: '−CH₃ (C1)' },
      { shiftPpm: 1.46, protons: 2, multiplicity: 'm', label: '−CH₂− (C3)' },
      { shiftPpm: 2.20, protons: 1, multiplicity: 's', label: '−OH' },
      { shiftPpm: 3.72, protons: 1, multiplicity: 'm', label: '*CH(OH)' },
    ],
    caveat: '高中常规按等效氢计 5 组（3:3:2:1:1）；高分辨实测中手性碳邻位 −CH₂− 两氢为非对映异位氢，会出现轻微裂分差异。',
  },
  {
    id: 'isobutanol',
    formula: 'C4H10O',
    omega: 0,
    name: '异丁醇（2-甲基-1-丙醇）',
    structuralFormula: '(CH₃)₂CH−CH₂−OH',
    chiralCount: 0,
    chiralNote: '2 号碳连有两个相同的 −CH₃，无手性碳原子。',
    signals: [
      { shiftPpm: 0.91, protons: 6, multiplicity: 'd', label: '2×−CH₃' },
      { shiftPpm: 1.75, protons: 1, multiplicity: 'm', label: '−CH−' },
      { shiftPpm: 2.15, protons: 1, multiplicity: 's', label: '−OH' },
      { shiftPpm: 3.38, protons: 2, multiplicity: 'd', label: '−CH₂O−' },
    ],
  },
  {
    id: 'tert-butanol',
    formula: 'C4H10O',
    omega: 0,
    name: '叔丁醇（2-甲基-2-丙醇）',
    structuralFormula: '(CH₃)₃C−OH',
    chiralCount: 0,
    chiralNote: '中心碳连有 3 个等价 −CH₃，高度对称，无手性碳原子。',
    signals: [
      { shiftPpm: 1.27, protons: 9, multiplicity: 's', label: '3×−CH₃' },
      { shiftPpm: 2.10, protons: 1, multiplicity: 's', label: '−OH' },
    ],
  },
  {
    id: 'diethyl-ether',
    formula: 'C4H10O',
    omega: 0,
    name: '乙醚',
    structuralFormula: 'CH₃−CH₂−O−CH₂−CH₃',
    chiralCount: 0,
    chiralNote: '分子关于氧原子完全对称，无手性碳原子，且无羟基吸收峰。',
    signals: [
      { shiftPpm: 1.21, protons: 6, multiplicity: 't', label: '2×−CH₃' },
      { shiftPpm: 3.48, protons: 4, multiplicity: 'q', label: '2×−CH₂O−' },
    ],
  },
  // C4H8O2 (Ω = 1)
  {
    id: 'ethyl-acetate',
    formula: 'C4H8O2',
    omega: 1,
    name: '乙酸乙酯',
    structuralFormula: 'CH₃−COO−CH₂−CH₃',
    chiralCount: 0,
    chiralNote: '无手性碳原子。−OCH₂− 因直接连酯氧，化学位移显著向低场移动到 δ≈4.12 ppm。',
    signals: [
      { shiftPpm: 1.26, protons: 3, multiplicity: 't', label: '−CH₃ (乙基)' },
      { shiftPpm: 2.04, protons: 3, multiplicity: 's', label: 'CH₃CO−' },
      { shiftPpm: 4.12, protons: 2, multiplicity: 'q', label: '−OCH₂−' },
    ],
  },
  {
    id: 'methyl-propionate',
    formula: 'C4H8O2',
    omega: 1,
    name: '丙酸甲酯',
    structuralFormula: 'CH₃−CH₂−COO−CH₃',
    chiralCount: 0,
    chiralNote: '虽与乙酸乙酯同为 3 组峰（3:3:2），但丙酸甲酯在 δ≈3.67 处为 3H 单峰（−OCH₃），可据此轻松区分。',
    signals: [
      { shiftPpm: 1.15, protons: 3, multiplicity: 't', label: '−CH₃ (丙酰)' },
      { shiftPpm: 2.34, protons: 2, multiplicity: 'q', label: '−CH₂CO−' },
      { shiftPpm: 3.67, protons: 3, multiplicity: 's', label: '−OCH₃' },
    ],
  },
  {
    id: 'butanoic-acid',
    formula: 'C4H8O2',
    omega: 1,
    name: '丁酸',
    structuralFormula: 'CH₃−CH₂−CH₂−COOH',
    chiralCount: 0,
    chiralNote: '无手性碳原子。羧基质子（−COOH）因强去屏蔽及氢键作用，出现在极低场 δ≈11.45 ppm。',
    signals: [
      { shiftPpm: 0.96, protons: 3, multiplicity: 't', label: '−CH₃' },
      { shiftPpm: 1.66, protons: 2, multiplicity: 'm', label: '−CH₂− (C3)' },
      { shiftPpm: 2.34, protons: 2, multiplicity: 't', label: '−CH₂CO−' },
      { shiftPpm: 11.45, protons: 1, multiplicity: 's', label: '−COOH' },
    ],
  },
  // C8H10 (Ω = 4)
  {
    id: 'ethylbenzene',
    formula: 'C8H10',
    omega: 4,
    name: '乙苯',
    structuralFormula: 'C₆H₅−CH₂−CH₃',
    chiralCount: 0,
    chiralNote: '无手性碳原子。苯环上有邻、间、对 3 种等效氢（2:2:1），加上乙基共 5 组。',
    signals: [
      { shiftPpm: 1.24, protons: 3, multiplicity: 't', label: '−CH₃' },
      { shiftPpm: 2.65, protons: 2, multiplicity: 'q', label: 'Ar−CH₂−' },
      { shiftPpm: 7.17, protons: 1, multiplicity: 't', label: 'Ar−H (对位)' },
      { shiftPpm: 7.21, protons: 2, multiplicity: 'd', label: 'Ar−H (邻位)' },
      { shiftPpm: 7.28, protons: 2, multiplicity: 't', label: 'Ar−H (间位)' },
    ],
    caveat: '苯环上 5 个芳氢化学位移非常接近（7.17–7.28 ppm），常规谱图常重叠为约 5H 多重峰。',
  },
  {
    id: 'o-xylene',
    formula: 'C8H10',
    omega: 4,
    name: '邻二甲苯',
    structuralFormula: '1,2−C₆H₄(CH₃)₂',
    chiralCount: 0,
    chiralNote: '分子具有一条对称轴，2 个甲基等效，苯环 4 个氢分为 2 组（各 2H），无手性碳原子。',
    signals: [
      { shiftPpm: 2.27, protons: 6, multiplicity: 's', label: '2×−CH₃' },
      { shiftPpm: 7.12, protons: 2, multiplicity: 'm', label: 'Ar−H (3,6位)' },
      { shiftPpm: 7.18, protons: 2, multiplicity: 'm', label: 'Ar−H (4,5位)' },
    ],
  },
  {
    id: 'm-xylene',
    formula: 'C8H10',
    omega: 4,
    name: '间二甲苯',
    structuralFormula: '1,3−C₆H₄(CH₃)₂',
    chiralCount: 0,
    chiralNote: '对称轴穿过 C2 与 C5，苯环 4 个氢分为 3 组（2:1:1），加上 2 个等效甲基共 4 组峰。',
    signals: [
      { shiftPpm: 2.31, protons: 6, multiplicity: 's', label: '2×−CH₃' },
      { shiftPpm: 6.97, protons: 2, multiplicity: 'd', label: 'Ar−H (4,6位)' },
      { shiftPpm: 6.99, protons: 1, multiplicity: 's', label: 'Ar−H (2位)' },
      { shiftPpm: 7.17, protons: 1, multiplicity: 't', label: 'Ar−H (5位)' },
    ],
  },
  {
    id: 'p-xylene',
    formula: 'C8H10',
    omega: 4,
    name: '对二甲苯',
    structuralFormula: '1,4−C₆H₄(CH₃)₂',
    chiralCount: 0,
    chiralNote: '分子高度对称（D₂ₕ），全部 6 个甲基氢完全等效，全部 4 个芳氢完全等效，仅 2 组单峰。',
    signals: [
      { shiftPpm: 2.30, protons: 6, multiplicity: 's', label: '2×−CH₃' },
      { shiftPpm: 7.05, protons: 4, multiplicity: 's', label: '4×Ar−H' },
    ],
  },
]

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a))
  let y = Math.abs(Math.round(b))
  while (y !== 0) {
    const t = y
    y = x % y
    x = t
  }
  return x || 1
}

export function getIsomersByFormula(formula: NmrPresetFormula): IsomerNmrData[] {
  return ISOMER_NMR_CATALOG.filter(item => item.formula === formula)
}

export function summarizeIsomerNmr(isomerId: string): {
  isomer: IsomerNmrData
  groupCount: number
  peakCount: number
  totalProtons: number
  ratioText: string
  simplifiedRatioText: string
  chiralCount: number
} {
  const isomer = ISOMER_NMR_CATALOG.find(item => item.id === isomerId) ?? ISOMER_NMR_CATALOG[0]
  const countsDesc = [...isomer.signals]
    .map(s => s.protons)
    .sort((a, b) => b - a)
  const divisor = countsDesc.reduce((acc, v) => gcd(acc, v), countsDesc[0] ?? 1)
  const totalProtons = countsDesc.reduce((acc, v) => acc + v, 0)
  return {
    isomer,
    groupCount: isomer.signals.length,
    peakCount: isomer.signals.length,
    totalProtons,
    ratioText: countsDesc.join(':'),
    simplifiedRatioText: countsDesc.map(v => v / divisor).join(':'),
    chiralCount: isomer.chiralCount,
  }
}

/**
 * 生成 12 → 0 ppm 右向左排布的 ¹H-NMR 谱峰线条（含裂分多重峰示意）。
 */
export function buildNmrSpectrumLines(signals: readonly NmrSignal[]): Array<{
  shiftPpm: number
  height: number
  label: string
  protons: number
  multiplicity: NmrMultiplicity
}> {
  const lines: Array<{
    shiftPpm: number
    height: number
    label: string
    protons: number
    multiplicity: NmrMultiplicity
  }> = []

  const maxH = signals.reduce((m, s) => Math.max(m, s.protons), 1)
  const splitPatterns: Record<NmrMultiplicity, Array<{ dx: number; rel: number }>> = {
    s: [{ dx: 0, rel: 1 }],
    d: [
      { dx: -0.055, rel: 0.92 },
      { dx: 0.055, rel: 0.92 },
    ],
    t: [
      { dx: -0.095, rel: 0.55 },
      { dx: 0, rel: 1.0 },
      { dx: 0.095, rel: 0.55 },
    ],
    q: [
      { dx: -0.12, rel: 0.35 },
      { dx: -0.04, rel: 0.95 },
      { dx: 0.04, rel: 0.95 },
      { dx: 0.12, rel: 0.35 },
    ],
    m: [
      { dx: -0.12, rel: 0.4 },
      { dx: -0.06, rel: 0.78 },
      { dx: 0, rel: 1.0 },
      { dx: 0.06, rel: 0.72 },
      { dx: 0.12, rel: 0.38 },
    ],
  }

  for (const sig of signals) {
    const baseHeight = 0.22 + 0.78 * (sig.protons / maxH)
    const pattern = splitPatterns[sig.multiplicity]
    for (const p of pattern) {
      lines.push({
        shiftPpm: sig.shiftPpm + p.dx,
        height: baseHeight * p.rel,
        label: sig.label,
        protons: sig.protons,
        multiplicity: sig.multiplicity,
      })
    }
  }

  return lines
}
