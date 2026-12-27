export type ElectrochemSubMode = 'galvanic' | 'electrolysis' | 'bpm'
export type ElectrolyteId = 'nacl' | 'cuso4' | 'h2so4' | 'cucl2'

export type GalvanicResult = {
  znLossG: number
  cuGainG: number
  anodeEq: string
  cathodeEq: string
  overallEq: string
  electronDir: string
  saltBridgeK: string
  saltBridgeCl: string
}

export type ElectrolysisResult = {
  label: string
  cathodeEq: string
  anodeEq: string
  cathodeProd: string
  anodeProd: string
  phTrend: 'up' | 'down' | 'unchanged'
  phText: string
  restoreWith: string
  gasVolL: number
}

export type BpmResult = {
  isReversed: boolean
  hDir: string
  ohDir: string
  naDir: string
  so4Dir: string
  acidChamber: string
  baseChamber: string
  note: string
}

function clampMolE(molE: number): number {
  if (!Number.isFinite(molE) || molE < 0) return 0
  return molE
}

/**
 * 铜锌盐桥原电池（M(Zn)=65 g/mol，M(Cu)=64 g/mol）定量计算。
 * 每转移 1 mol e⁻：消耗 0.5 mol Zn（32.5 g），析出 0.5 mol Cu（32.0 g）。
 */
export function simulateGalvanic(params: { molE: number }): GalvanicResult {
  const n = clampMolE(params.molE)
  return {
    znLossG: 32.5 * n,
    cuGainG: 32.0 * n,
    anodeEq: 'Zn - 2e⁻ = Zn²⁺',
    cathodeEq: 'Cu²⁺ + 2e⁻ = Cu',
    overallEq: 'Zn + Cu²⁺ = Zn²⁺ + Cu',
    electronDir: 'Zn(负) → 导线 → Cu(正)',
    saltBridgeK: 'K⁺ → 正极室(CuSO₄)',
    saltBridgeCl: 'Cl⁻ → 负极室(ZnSO₄)',
  }
}

const ELECTROLYTE_SPECS: Record<
  ElectrolyteId,
  {
    label: string
    cathodeEq: string
    anodeEq: string
    cathodeProd: string
    anodeProd: string
    phTrend: 'up' | 'down' | 'unchanged'
    phText: string
    restoreWith: string
    gasVolPerE: number
  }
> = {
  nacl: {
    label: '饱和 NaCl 溶液（放氢生碱型）',
    cathodeEq: '2H₂O + 2e⁻ = H₂↑ + 2OH⁻',
    anodeEq: '2Cl⁻ - 2e⁻ = Cl₂↑',
    cathodeProd: 'H₂(g)',
    anodeProd: 'Cl₂(g)',
    phTrend: 'up',
    phText: '升高（阴极生成 OH⁻，溶液变碱）',
    restoreWith: 'HCl(g)',
    gasVolPerE: 22.4, // 0.5 H2 + 0.5 Cl2
  },
  cuso4: {
    label: 'CuSO₄ 溶液（放氧生酸型）',
    cathodeEq: 'Cu²⁺ + 2e⁻ = Cu',
    anodeEq: '2H₂O - 4e⁻ = O₂↑ + 4H⁺',
    cathodeProd: 'Cu(s)',
    anodeProd: 'O₂(g)',
    phTrend: 'down',
    phText: '降低（阳极生成 H⁺，溶液显酸性）',
    restoreWith: 'CuO 或 CuCO₃',
    gasVolPerE: 5.6, // 0.25 O2
  },
  h2so4: {
    label: '稀 H₂SO₄ 溶液（实质电解水型）',
    cathodeEq: '2H⁺ + 2e⁻ = H₂↑',
    anodeEq: '2H₂O - 4e⁻ = O₂↑ + 4H⁺',
    cathodeProd: 'H₂(g)',
    anodeProd: 'O₂(g)',
    phTrend: 'down',
    phText: '降低（实质电解水，硫酸浓度增大）',
    restoreWith: 'H₂O',
    gasVolPerE: 16.8, // 0.5 H2 + 0.25 O2
  },
  cucl2: {
    label: 'CuCl₂ 溶液（电解质自身型）',
    cathodeEq: 'Cu²⁺ + 2e⁻ = Cu',
    anodeEq: '2Cl⁻ - 2e⁻ = Cl₂↑',
    cathodeProd: 'Cu(s)',
    anodeProd: 'Cl₂(g)',
    phTrend: 'unchanged',
    phText: '基本不变（仅消耗 CuCl₂ 溶质）',
    restoreWith: 'CuCl₂',
    gasVolPerE: 11.2, // 0.5 Cl2
  },
}

/**
 * 惰性电极电解模拟（标况 V_m = 22.4 L/mol，按转移电子数守恒计算总气体体积）。
 */
export function simulateElectrolysis(params: {
  electrolyte: ElectrolyteId
  molE: number
}): ElectrolysisResult {
  const n = clampMolE(params.molE)
  const spec = ELECTROLYTE_SPECS[params.electrolyte] ?? ELECTROLYTE_SPECS.nacl
  return {
    label: spec.label,
    cathodeEq: spec.cathodeEq,
    anodeEq: spec.anodeEq,
    cathodeProd: spec.cathodeProd,
    anodeProd: spec.anodeProd,
    phTrend: spec.phTrend,
    phText: spec.phText,
    restoreWith: spec.restoreWith,
    gasVolL: spec.gasVolPerE * n,
  }
}

/**
 * 双极膜（BPM）三室电渗析电解 Na₂SO₄ 制 H₂SO₄ 与 NaOH。
 * 布局（从左到右）：
 *   左电极(阳极+) | 左BPM(阴膜侧|阳膜侧) | 酸室(H₂SO₄) | 阴膜(AEM) | 原料室(Na₂SO₄) | 阳膜(CEM) | 碱室(NaOH) | 右BPM(阴膜侧|阳膜侧) | 右电极(阴极-)
 * 正常极性下：
 *   - 阳离子（H⁺、Na⁺）一律移向阴极（向右）；
 *   - 阴离子（OH⁻、SO₄²⁻）一律移向阳极（向左）。
 *   - 左 BPM 的 H⁺ 向右进入酸室，原料室 SO₄²⁻ 向左穿阴膜进入酸室 → 合成 H₂SO₄；
 *   - 右 BPM 的 OH⁻ 向左进入碱室，原料室 Na⁺ 向右穿阳膜进入碱室 → 合成 NaOH。
 * 极性反接时：
 *   - 左变阴极(-)、右变阳极(+)，BPM 水解离层处于正向偏置（离子被压向中间层），H⁺ 遇阴膜层、OH⁻ 遇阳膜层均受阻；
 *   - 同时原料室离子方向反向并被两侧离子膜拦截，酸碱均无法持续生成。
 */
export function simulateBpm(params: { reversePolarity?: boolean }): BpmResult {
  const isReversed = Boolean(params.reversePolarity)
  if (isReversed) {
    return {
      isReversed: true,
      hDir: '受阻（左为阴极，H⁺ 难反向穿过阴膜层）',
      ohDir: '受阻（右为阳极，OH⁻ 难反向穿过阳膜层）',
      naDir: '向左受阻（被阴膜 AEM 拦截，无法入酸室）',
      so4Dir: '向右受阻（被阳膜 CEM 拦截，无法入碱室）',
      acidChamber: '无 H₂SO₄ 生成（缺 H⁺ 与 SO₄²⁻ 汇合）',
      baseChamber: '无 NaOH 生成（缺 OH⁻ 与 Na⁺ 汇合）',
      note: '极性反接导致双极膜处于正向偏置、中间层水解离受阻，且 Na⁺/SO₄²⁻ 被选择性离子膜拦截，槽压急剧升高、酸碱不生成。',
    }
  }
  return {
    isReversed: false,
    hDir: '左 BPM → 朝向阴极（右）进入酸室',
    ohDir: '右 BPM → 朝向阳极（左）进入碱室',
    naDir: '原料室 → 朝向阴极（右）穿阳膜入碱室',
    so4Dir: '原料室 → 朝向阳极（左）穿阴膜入酸室',
    acidChamber: 'H⁺ + SO₄²⁻ → 生成 H₂SO₄',
    baseChamber: 'Na⁺ + OH⁻ → 生成 NaOH',
    note: '双极膜中间层水解离 H₂O ⇌ H⁺ + OH⁻：反向偏置（正常工作极性）下 H⁺ 恒向阴极侧释放入酸室，OH⁻ 恒向阳极侧释放入碱室，分别与跨膜而来的 SO₄²⁻、Na⁺ 汇合得到 H₂SO₄ 与 NaOH。',
  }
}
