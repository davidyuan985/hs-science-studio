export type VseprMoleculeId = 'CO2' | 'BF3' | 'SO2' | 'CH4' | 'NH3' | 'H2O' | 'PCl3' | 'NH4+'

export type HybridizationType = 'sp' | 'sp²' | 'sp³'

export type BondStyle = 'plain' | 'wedge' | 'dash'

export type VseprBond = {
  id: string
  x: number
  y: number
  order: 1 | 2
  style: BondStyle
  label: string
}

export type VseprLonePair = {
  id: string
  angleDeg: number
  distance: number
}

export type VseprMoleculeData = {
  id: VseprMoleculeId
  formula: string
  name: string
  centralAtom: string
  ligandAtom: string
  chargeText: string
  bondingPairs: number
  lonePairs: number
  stericNumber: number
  hybridization: HybridizationType
  electronGeometry: string
  molecularGeometry: string
  bondAngleText: string
  bondAngleDeg: number
  polarity: 'nonpolar' | 'polar'
  polarityText: string
  dipoleExplanation: string
  repulsionNote: string
  formulaLatex: string
  bonds: VseprBond[]
  lonePairCoords: VseprLonePair[]
}

export const VSEPR_MOLECULES: readonly VseprMoleculeData[] = [
  {
    id: 'CO2',
    formula: 'CO₂',
    name: '二氧化碳',
    centralAtom: 'C',
    ligandAtom: 'O',
    chargeText: '',
    bondingPairs: 2,
    lonePairs: 0,
    stericNumber: 2,
    hybridization: 'sp',
    electronGeometry: '直线形',
    molecularGeometry: '直线形',
    bondAngleText: '180°',
    bondAngleDeg: 180,
    polarity: 'nonpolar',
    polarityText: '非极性分子',
    dipoleExplanation: '两根极性 C=O 双键夹角 180°，键偶极矩大小相等、方向相反，矢量和为 0。',
    repulsionNote: '无孤电子对，2 个 σ 成键电子域沿直线两侧最大程度远离。',
    formulaLatex: '\\mathrm{CO_2}:\\; 2\\sigma + 0\\,\\mathrm{lp} = 2 \\;\\Rightarrow\\; sp,\\; 180^\\circ',
    bonds: [
      { id: 'b1', x: -112, y: 0, order: 2, style: 'plain', label: 'O' },
      { id: 'b2', x: 112, y: 0, order: 2, style: 'plain', label: 'O' },
    ],
    lonePairCoords: [],
  },
  {
    id: 'BF3',
    formula: 'BF₃',
    name: '三氟化硼',
    centralAtom: 'B',
    ligandAtom: 'F',
    chargeText: '',
    bondingPairs: 3,
    lonePairs: 0,
    stericNumber: 3,
    hybridization: 'sp²',
    electronGeometry: '平面三角形',
    molecularGeometry: '平面三角形',
    bondAngleText: '120°',
    bondAngleDeg: 120,
    polarity: 'nonpolar',
    polarityText: '非极性分子',
    dipoleExplanation: '三根等长极性 B−F 键在同一平面内互成 120°，对称抵消，合偶极矩为 0。',
    repulsionNote: '中心 B 原子无孤电子对，三个 sp² 杂化轨道呈正平面三角形分布。',
    formulaLatex: '\\mathrm{BF_3}:\\; 3\\sigma + 0\\,\\mathrm{lp} = 3 \\;\\Rightarrow\\; sp^2,\\; 120^\\circ',
    bonds: [
      { id: 'b1', x: 0, y: -96, order: 1, style: 'plain', label: 'F' },
      { id: 'b2', x: -83, y: 48, order: 1, style: 'plain', label: 'F' },
      { id: 'b3', x: 83, y: 48, order: 1, style: 'plain', label: 'F' },
    ],
    lonePairCoords: [],
  },
  {
    id: 'SO2',
    formula: 'SO₂',
    name: '二氧化硫',
    centralAtom: 'S',
    ligandAtom: 'O',
    chargeText: '',
    bondingPairs: 2,
    lonePairs: 1,
    stericNumber: 3,
    hybridization: 'sp²',
    electronGeometry: '平面三角形',
    molecularGeometry: 'V形（角形）',
    bondAngleText: '≈119°',
    bondAngleDeg: 119,
    polarity: 'polar',
    polarityText: '极性分子',
    dipoleExplanation: '受中心 S 原子 1 对孤电子对排斥，分子呈 V 形不对称构型，两键偶极矩无法抵消。',
    repulsionNote: '存在孤电子对，排斥力 lp–bp > bp–bp，故键角略小于理想 120°（约 119°）。',
    formulaLatex: '\\mathrm{SO_2}:\\; 2\\sigma + 1\\,\\mathrm{lp} = 3 \\;\\Rightarrow\\; sp^2,\\; \\approx 119^\\circ',
    bonds: [
      { id: 'b1', x: -86, y: 50, order: 2, style: 'plain', label: 'O' },
      { id: 'b2', x: 86, y: 50, order: 2, style: 'plain', label: 'O' },
    ],
    lonePairCoords: [{ id: 'lp1', angleDeg: -90, distance: 56 }],
  },
  {
    id: 'CH4',
    formula: 'CH₄',
    name: '甲烷',
    centralAtom: 'C',
    ligandAtom: 'H',
    chargeText: '',
    bondingPairs: 4,
    lonePairs: 0,
    stericNumber: 4,
    hybridization: 'sp³',
    electronGeometry: '正四面体形',
    molecularGeometry: '正四面体形',
    bondAngleText: '109.5°',
    bondAngleDeg: 109.5,
    polarity: 'nonpolar',
    polarityText: '非极性分子',
    dipoleExplanation: '四根相同的 C−H 键指向正四面体四个顶点，空间高度对称，合偶极矩为 0。',
    repulsionNote: '无孤电子对，4 对成键电子均匀排布，键角达到理想四面体角 109.5°。',
    formulaLatex: '\\mathrm{CH_4}:\\; 4\\sigma + 0\\,\\mathrm{lp} = 4 \\;\\Rightarrow\\; sp^3,\\; 109.5^\\circ',
    bonds: [
      { id: 'b1', x: 0, y: -96, order: 1, style: 'plain', label: 'H' },
      { id: 'b2', x: 88, y: 40, order: 1, style: 'plain', label: 'H' },
      { id: 'b3', x: -72, y: 66, order: 1, style: 'wedge', label: 'H' },
      { id: 'b4', x: -64, y: 12, order: 1, style: 'dash', label: 'H' },
    ],
    lonePairCoords: [],
  },
  {
    id: 'NH3',
    formula: 'NH₃',
    name: '氨',
    centralAtom: 'N',
    ligandAtom: 'H',
    chargeText: '',
    bondingPairs: 3,
    lonePairs: 1,
    stericNumber: 4,
    hybridization: 'sp³',
    electronGeometry: '正四面体形',
    molecularGeometry: '三角锥形',
    bondAngleText: '≈107°',
    bondAngleDeg: 107,
    polarity: 'polar',
    polarityText: '极性分子',
    dipoleExplanation: '分子呈三角锥形，三根 N−H 键偶极与顶端孤电子对同向叠加，具有显著净偶极矩。',
    repulsionNote: '1 对孤电子对压缩成键电子对，键角由 109.5° 被压小至 ≈107°。',
    formulaLatex: '\\mathrm{NH_3}:\\; 3\\sigma + 1\\,\\mathrm{lp} = 4 \\;\\Rightarrow\\; sp^3,\\; \\approx 107^\\circ',
    bonds: [
      { id: 'b1', x: 86, y: 44, order: 1, style: 'plain', label: 'H' },
      { id: 'b2', x: -66, y: 68, order: 1, style: 'wedge', label: 'H' },
      { id: 'b3', x: -62, y: 14, order: 1, style: 'dash', label: 'H' },
    ],
    lonePairCoords: [{ id: 'lp1', angleDeg: -90, distance: 56 }],
  },
  {
    id: 'H2O',
    formula: 'H₂O',
    name: '水',
    centralAtom: 'O',
    ligandAtom: 'H',
    chargeText: '',
    bondingPairs: 2,
    lonePairs: 2,
    stericNumber: 4,
    hybridization: 'sp³',
    electronGeometry: '正四面体形',
    molecularGeometry: 'V形（角形）',
    bondAngleText: '≈104.5°',
    bondAngleDeg: 104.5,
    polarity: 'polar',
    polarityText: '极性分子',
    dipoleExplanation: '2 对孤电子对迫使两根强极性 O−H 键弯折成 V 形，合偶极矩指向氧原子一端。',
    repulsionNote: '孤电子对增至 2 对，lp–lp > lp–bp > bp–bp 排斥进一步增强，键角压小至 ≈104.5°。',
    formulaLatex: '\\mathrm{H_2O}:\\; 2\\sigma + 2\\,\\mathrm{lp} = 4 \\;\\Rightarrow\\; sp^3,\\; \\approx 104.5^\\circ',
    bonds: [
      { id: 'b1', x: -72, y: 66, order: 1, style: 'wedge', label: 'H' },
      { id: 'b2', x: 76, y: 58, order: 1, style: 'plain', label: 'H' },
    ],
    lonePairCoords: [
      { id: 'lp1', angleDeg: -120, distance: 56 },
      { id: 'lp2', angleDeg: -50, distance: 56 },
    ],
  },
  {
    id: 'PCl3',
    formula: 'PCl₃',
    name: '三氯化磷',
    centralAtom: 'P',
    ligandAtom: 'Cl',
    chargeText: '',
    bondingPairs: 3,
    lonePairs: 1,
    stericNumber: 4,
    hybridization: 'sp³',
    electronGeometry: '正四面体形',
    molecularGeometry: '三角锥形',
    bondAngleText: '≈100°',
    bondAngleDeg: 100,
    polarity: 'polar',
    polarityText: '极性分子',
    dipoleExplanation: '与 NH₃ 同属三角锥形，键偶极不对称抵消，为极性分子。',
    repulsionNote: 'P 电负性小于 N、成键电子对更偏离中心原子，故成键对间排斥更弱，键角比 NH₃ 更小（≈100°）。',
    formulaLatex: '\\mathrm{PCl_3}:\\; 3\\sigma + 1\\,\\mathrm{lp} = 4 \\;\\Rightarrow\\; sp^3,\\; \\approx 100^\\circ',
    bonds: [
      { id: 'b1', x: 86, y: 48, order: 1, style: 'plain', label: 'Cl' },
      { id: 'b2', x: -64, y: 72, order: 1, style: 'wedge', label: 'Cl' },
      { id: 'b3', x: -64, y: 18, order: 1, style: 'dash', label: 'Cl' },
    ],
    lonePairCoords: [{ id: 'lp1', angleDeg: -90, distance: 56 }],
  },
  {
    id: 'NH4+',
    formula: 'NH₄⁺',
    name: '铵根离子',
    centralAtom: 'N',
    ligandAtom: 'H',
    chargeText: '+',
    bondingPairs: 4,
    lonePairs: 0,
    stericNumber: 4,
    hybridization: 'sp³',
    electronGeometry: '正四面体形',
    molecularGeometry: '正四面体形',
    bondAngleText: '109.5°',
    bondAngleDeg: 109.5,
    polarity: 'nonpolar',
    polarityText: '高度对称阳离子（无永久偶极）',
    dipoleExplanation: 'NH₃ 的孤电子对与 H⁺ 形成配位键后，4 根 N−H 键完全等同，空间正四面体对称。',
    repulsionNote: '孤电子对转化为成键电子对，排斥恢复均衡，键角由 107° 增大至 109.5°。',
    formulaLatex: '\\mathrm{NH_4^+}:\\; 4\\sigma + 0\\,\\mathrm{lp} = 4 \\;\\Rightarrow\\; sp^3,\\; 109.5^\\circ',
    bonds: [
      { id: 'b1', x: 0, y: -96, order: 1, style: 'plain', label: 'H' },
      { id: 'b2', x: 88, y: 40, order: 1, style: 'plain', label: 'H' },
      { id: 'b3', x: -72, y: 66, order: 1, style: 'wedge', label: 'H' },
      { id: 'b4', x: -64, y: 12, order: 1, style: 'dash', label: 'H' },
    ],
    lonePairCoords: [],
  },
]

export const VSEPR_COMPARISON_TRIO: readonly VseprMoleculeId[] = ['CH4', 'NH3', 'H2O']

export function computeVseprSteric(bondingPairs: number, lonePairs: number): {
  stericNumber: number
  hybridization: HybridizationType
  electronGeometry: string
} {
  const bp = Math.max(0, Math.round(bondingPairs))
  const lp = Math.max(0, Math.round(lonePairs))
  const stericNumber = bp + lp
  if (stericNumber <= 2) {
    return { stericNumber, hybridization: 'sp', electronGeometry: '直线形' }
  }
  if (stericNumber === 3) {
    return { stericNumber, hybridization: 'sp²', electronGeometry: '平面三角形' }
  }
  return { stericNumber, hybridization: 'sp³', electronGeometry: '正四面体形' }
}

export function simulateVsepr(id: VseprMoleculeId): VseprMoleculeData {
  const found = VSEPR_MOLECULES.find(m => m.id === id)
  return found ?? VSEPR_MOLECULES[0]
}

// ─── Periodic Trends (Periods 2 & 3) ───────────────────────────────

export type PeriodicMetric = 'radius' | 'ionization' | 'electronegativity'

export type SpinArrow = '↑' | '↓'

export type OrbitalBox = {
  subshell: string
  arrows: SpinArrow[]
}

export type PeriodicElementData = {
  symbol: string
  name: string
  atomicNumber: number
  period: 2 | 3
  groupLabel: string
  isNobleGas: boolean
  radiusPm: number
  radiusNote: string
  firstIonizationKj: number
  electronegativity: number | null
  electronConfig: string
  valenceShell: string
  valenceS: number
  valenceP: number
  anomalyNote?: string
}

export const PERIODIC_ELEMENTS: readonly PeriodicElementData[] = [
  // Period 2
  { symbol: 'Li', name: '锂', atomicNumber: 3, period: 2, groupLabel: 'IA', isNobleGas: false, radiusPm: 152, radiusNote: '金属半径', firstIonizationKj: 520, electronegativity: 0.98, electronConfig: '1s² 2s¹', valenceShell: '2s¹', valenceS: 1, valenceP: 0 },
  { symbol: 'Be', name: '铍', atomicNumber: 4, period: 2, groupLabel: 'IIA', isNobleGas: false, radiusPm: 112, radiusNote: '金属半径', firstIonizationKj: 900, electronegativity: 1.57, electronConfig: '1s² 2s²', valenceShell: '2s²', valenceS: 2, valenceP: 0, anomalyNote: 'Be (900) > B (801)：2s² 全充满更稳定，第一电离能高于相邻 IIIA 族。' },
  { symbol: 'B', name: '硼', atomicNumber: 5, period: 2, groupLabel: 'IIIA', isNobleGas: false, radiusPm: 85, radiusNote: '共价半径', firstIonizationKj: 801, electronegativity: 2.04, electronConfig: '1s² 2s² 2p¹', valenceShell: '2s² 2p¹', valenceS: 2, valenceP: 1, anomalyNote: '2p¹ 电子能量高于 2s² 且屏蔽效应更强，较易失电子，故 I₁ 低于 Be。' },
  { symbol: 'C', name: '碳', atomicNumber: 6, period: 2, groupLabel: 'IVA', isNobleGas: false, radiusPm: 77, radiusNote: '共价半径', firstIonizationKj: 1086, electronegativity: 2.55, electronConfig: '1s² 2s² 2p²', valenceShell: '2s² 2p²', valenceS: 2, valenceP: 2 },
  { symbol: 'N', name: '氮', atomicNumber: 7, period: 2, groupLabel: 'VA', isNobleGas: false, radiusPm: 70, radiusNote: '共价半径', firstIonizationKj: 1402, electronegativity: 3.04, electronConfig: '1s² 2s² 2p³', valenceShell: '2s² 2p³', valenceS: 2, valenceP: 3, anomalyNote: 'N (1402) > O (1314)：2p³ 半充满结构稳定，第一电离能反常高于 O。' },
  { symbol: 'O', name: '氧', atomicNumber: 8, period: 2, groupLabel: 'VIA', isNobleGas: false, radiusPm: 66, radiusNote: '共价半径', firstIonizationKj: 1314, electronegativity: 3.44, electronConfig: '1s² 2s² 2p⁴', valenceShell: '2s² 2p⁴', valenceS: 2, valenceP: 4, anomalyNote: '2p⁴ 中有一对自旋相反电子在同一轨道，电子间排斥使失电子更容易，故 I₁ 低于 N。' },
  { symbol: 'F', name: '氟', atomicNumber: 9, period: 2, groupLabel: 'VIIA', isNobleGas: false, radiusPm: 64, radiusNote: '共价半径', firstIonizationKj: 1681, electronegativity: 3.98, electronConfig: '1s² 2s² 2p⁵', valenceShell: '2s² 2p⁵', valenceS: 2, valenceP: 5 },
  { symbol: 'Ne', name: '氖', atomicNumber: 10, period: 2, groupLabel: '0', isNobleGas: true, radiusPm: 154, radiusNote: '范德华半径（不可与主族直接比大小）', firstIonizationKj: 2081, electronegativity: null, electronConfig: '1s² 2s² 2p⁶', valenceShell: '2s² 2p⁶', valenceS: 2, valenceP: 6 },
  // Period 3
  { symbol: 'Na', name: '钠', atomicNumber: 11, period: 3, groupLabel: 'IA', isNobleGas: false, radiusPm: 186, radiusNote: '金属半径', firstIonizationKj: 496, electronegativity: 0.93, electronConfig: '[Ne] 3s¹', valenceShell: '3s¹', valenceS: 1, valenceP: 0 },
  { symbol: 'Mg', name: '镁', atomicNumber: 12, period: 3, groupLabel: 'IIA', isNobleGas: false, radiusPm: 160, radiusNote: '金属半径', firstIonizationKj: 738, electronegativity: 1.31, electronConfig: '[Ne] 3s²', valenceShell: '3s²', valenceS: 2, valenceP: 0, anomalyNote: 'Mg (738) > Al (578)：3s² 全充满更稳定，第一电离能高于相邻 IIIA 族 Al。' },
  { symbol: 'Al', name: '铝', atomicNumber: 13, period: 3, groupLabel: 'IIIA', isNobleGas: false, radiusPm: 143, radiusNote: '金属半径', firstIonizationKj: 578, electronegativity: 1.61, electronConfig: '[Ne] 3s² 3p¹', valenceShell: '3s² 3p¹', valenceS: 2, valenceP: 1, anomalyNote: '3p¹ 电子能级更高且受 3s² 屏蔽，较易失去，故 I₁ 低于 Mg。' },
  { symbol: 'Si', name: '硅', atomicNumber: 14, period: 3, groupLabel: 'IVA', isNobleGas: false, radiusPm: 117, radiusNote: '共价半径', firstIonizationKj: 787, electronegativity: 1.90, electronConfig: '[Ne] 3s² 3p²', valenceShell: '3s² 3p²', valenceS: 2, valenceP: 2 },
  { symbol: 'P', name: '磷', atomicNumber: 15, period: 3, groupLabel: 'VA', isNobleGas: false, radiusPm: 110, radiusNote: '共价半径', firstIonizationKj: 1012, electronegativity: 2.19, electronConfig: '[Ne] 3s² 3p³', valenceShell: '3s² 3p³', valenceS: 2, valenceP: 3, anomalyNote: 'P (1012) > S (1000)：3p³ 半充满较稳定，第一电离能反常高于 S。' },
  { symbol: 'S', name: '硫', atomicNumber: 16, period: 3, groupLabel: 'VIA', isNobleGas: false, radiusPm: 104, radiusNote: '共价半径', firstIonizationKj: 1000, electronegativity: 2.58, electronConfig: '[Ne] 3s² 3p⁴', valenceShell: '3s² 3p⁴', valenceS: 2, valenceP: 4, anomalyNote: '3p⁴ 出现成对电子排斥，失去一个电子反而形成半充满 3p³，故 I₁ 低于 P。' },
  { symbol: 'Cl', name: '氯', atomicNumber: 17, period: 3, groupLabel: 'VIIA', isNobleGas: false, radiusPm: 99, radiusNote: '共价半径', firstIonizationKj: 1251, electronegativity: 3.16, electronConfig: '[Ne] 3s² 3p⁵', valenceShell: '3s² 3p⁵', valenceS: 2, valenceP: 5 },
  { symbol: 'Ar', name: '氩', atomicNumber: 18, period: 3, groupLabel: '0', isNobleGas: true, radiusPm: 188, radiusNote: '范德华半径（不可与主族直接比大小）', firstIonizationKj: 1521, electronegativity: null, electronConfig: '[Ne] 3s² 3p⁶', valenceShell: '3s² 3p⁶', valenceS: 2, valenceP: 6 },
]

export type PeriodicAnomalyPair = {
  period: 2 | 3
  higher: string
  lower: string
  higherVal: number
  lowerVal: number
  reason: string
}

export function getPeriodicAnomalies(): PeriodicAnomalyPair[] {
  return [
    { period: 2, higher: 'Be', lower: 'B', higherVal: 900, lowerVal: 801, reason: 'Be 为 2s² 全充满，B 新填入较高能级 2p¹' },
    { period: 2, higher: 'N', lower: 'O', higherVal: 1402, lowerVal: 1314, reason: 'N 为 2p³ 半充满，O 的 2p⁴ 含成对电子排斥' },
    { period: 3, higher: 'Mg', lower: 'Al', higherVal: 738, lowerVal: 578, reason: 'Mg 为 3s² 全充满，Al 新填入较高能级 3p¹' },
    { period: 3, higher: 'P', lower: 'S', higherVal: 1012, lowerVal: 1000, reason: 'P 为 3p³ 半充满，S 的 3p⁴ 含成对电子排斥' },
  ]
}

export function getPeriodicElement(symbol: string): PeriodicElementData {
  const found = PERIODIC_ELEMENTS.find(el => el.symbol === symbol)
  return found ?? PERIODIC_ELEMENTS[0]
}

export function getPeriodicTrend(metric: PeriodicMetric, period: 2 | 3): {
  metric: PeriodicMetric
  period: 2 | 3
  unit: string
  label: string
  caveat: string
  points: Array<{
    symbol: string
    name: string
    atomicNumber: number
    value: number | null
    isNobleGas: boolean
    isAnomalyPeak: boolean
    isAnomalyDip: boolean
  }>
} {
  const list = PERIODIC_ELEMENTS.filter(el => el.period === period)
  const peaks = new Set(['Be', 'N', 'Mg', 'P'])
  const dips = new Set(['B', 'O', 'Al', 'S'])
  const meta: Record<PeriodicMetric, { unit: string; label: string; caveat: string }> = {
    radius: {
      unit: 'pm',
      label: '原子半径',
      caveat: '同周期主族元素（左→右）原子半径依次减小；稀有气体 Ne、Ar 以范德华半径计（虚心点标注），不参与主族半径大小比较。',
    },
    ionization: {
      unit: 'kJ/mol',
      label: '第一电离能 I₁',
      caveat: '总体随核电荷数增大而上升，但在全充满（II A）和半充满（V A）处出现反常高点：Be > B、N > O、Mg > Al、P > S。',
    },
    electronegativity: {
      unit: '鲍林标度',
      label: '电负性 χ',
      caveat: '同周期主族元素（左→右）电负性递增，F 达最大值 3.98；稀有气体通常不标注鲍林电负性（记为 N/A）。',
    },
  }
  const info = meta[metric]
  return {
    metric,
    period,
    unit: info.unit,
    label: info.label,
    caveat: info.caveat,
    points: list.map(el => ({
      symbol: el.symbol,
      name: el.name,
      atomicNumber: el.atomicNumber,
      value:
        metric === 'radius'
          ? el.radiusPm
          : metric === 'ionization'
            ? el.firstIonizationKj
            : el.electronegativity,
      isNobleGas: el.isNobleGas,
      isAnomalyPeak: metric === 'ionization' && peaks.has(el.symbol),
      isAnomalyDip: metric === 'ionization' && dips.has(el.symbol),
    })),
  }
}

/**
 * 根据洪特规则和泡利不相容原理构建价电子轨道表示式（ns + np）。
 */
export function buildValenceOrbitalBoxes(period: 2 | 3, valenceS: number, valenceP: number): OrbitalBox[] {
  const sCount = Math.max(0, Math.min(2, Math.round(valenceS)))
  const pCount = Math.max(0, Math.min(6, Math.round(valenceP)))

  const sArrows: SpinArrow[] = []
  if (sCount >= 1) sArrows.push('↑')
  if (sCount >= 2) sArrows.push('↓')

  const pSlots: SpinArrow[][] = [[], [], []]
  for (let i = 0; i < Math.min(3, pCount); i++) {
    pSlots[i].push('↑')
  }
  for (let i = 3; i < pCount; i++) {
    pSlots[i - 3].push('↓')
  }

  return [
    { subshell: `${period}s`, arrows: sArrows },
    { subshell: `${period}pₓ`, arrows: pSlots[0] },
    { subshell: `${period}pᵧ`, arrows: pSlots[1] },
    { subshell: `${period}p_z`, arrows: pSlots[2] },
  ]
}
