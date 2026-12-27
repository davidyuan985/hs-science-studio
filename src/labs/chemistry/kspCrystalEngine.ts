export type KspSaltId = 'agcl' | 'ag2cro4' | 'agi'
export type CrystalType = 'fcc' | 'bcc' | 'nacl'

export type KspSimResult = {
  name: string
  ksp: number
  logKsp: number
  logQ: number
  state: 'precipitate' | 'saturated' | 'unsaturated'
  stateText: string
  convToAgIK: number
  linePoints: Array<{ pX: number; pM: number }>
}

export type CrystalAtom = {
  x: number
  y: number
  zLabels: string[]
  kind: 'main' | 'sub'
  coordText: string
}

export type CrystalSimResult = {
  name: string
  z: number
  coordNum: number
  sameIonNeighbor?: number
  packingText: string
  formulaNote: string
  atoms: CrystalAtom[]
}

const KSP_SPECS: Record<KspSaltId, { name: string; ksp: number; stoiM: number }> = {
  agcl: { name: 'AgCl', ksp: 1.8e-10, stoiM: 1 },
  ag2cro4: { name: 'Ag₂CrO₄', ksp: 1.1e-12, stoiM: 2 },
  agi: { name: 'AgI', ksp: 8.5e-17, stoiM: 1 },
}

export const AGCL_TO_AGI_K = 1.8e-10 / 8.5e-17

/**
 * 沉淀溶解平衡与 pM–pX 直线图模拟。
 * pM = -lg c(M⁺)，pX = -lg c(Xⁿ⁻)。
 * 对于 M_m X：Q = c(M)^m · c(X) ⇒ lg Q = -(m·pM + pX)。
 */
export function simulateKsp(params: {
  saltId: KspSaltId
  pM: number
  pX: number
}): KspSimResult {
  const spec = KSP_SPECS[params.saltId] ?? KSP_SPECS.agcl
  const logKsp = Math.log10(spec.ksp)
  const logQ = -(spec.stoiM * params.pM + params.pX)

  let state: KspSimResult['state']
  let stateText: string
  if (Math.abs(logQ - logKsp) < 0.08) {
    state = 'saturated'
    stateText = '恰好饱和（处于溶解平衡线上）'
  } else if (logQ > logKsp) {
    state = 'precipitate'
    stateText = '过饱和（Q > Ksp，析出沉淀）'
  } else {
    state = 'unsaturated'
    stateText = '未饱和（Q < Ksp，无沉淀析出）'
  }

  const linePoints: Array<{ pX: number; pM: number }> = []
  for (let pX = 0; pX <= 16; pX += 1) {
    linePoints.push({
      pX,
      pM: (-logKsp - pX) / spec.stoiM,
    })
  }

  return {
    name: spec.name,
    ksp: spec.ksp,
    logKsp,
    logQ,
    state,
    stateText,
    convToAgIK: AGCL_TO_AGI_K,
    linePoints,
  }
}

/**
 * 典型晶体结构二维投影与晶胞计数数据。
 */
export function simulateCrystal(params: { type: CrystalType }): CrystalSimResult {
  if (params.type === 'bcc') {
    return {
      name: '体心立方堆积（α-Fe 型）',
      z: 2,
      coordNum: 8,
      packingText: '68.0%',
      formulaNote: 'Z = 8 × (1/8) + 1 = 2',
      atoms: [
        { x: 0, y: 0, zLabels: ['0', '1'], kind: 'main', coordText: '0, 1' },
        { x: 1, y: 0, zLabels: ['0', '1'], kind: 'main', coordText: '0, 1' },
        { x: 0, y: 1, zLabels: ['0', '1'], kind: 'main', coordText: '0, 1' },
        { x: 1, y: 1, zLabels: ['0', '1'], kind: 'main', coordText: '0, 1' },
        { x: 0.5, y: 0.5, zLabels: ['1/2'], kind: 'main', coordText: '1/2' },
      ],
    }
  }

  if (params.type === 'nacl') {
    return {
      name: '氯化钠型晶胞（NaCl）',
      z: 4,
      coordNum: 6,
      sameIonNeighbor: 12,
      packingText: '随 r+/r− 而异',
      formulaNote: 'Cl⁻: 8×(1/8)+6×(1/2)=4；Na⁺: 12×(1/4)+1=4',
      atoms: [
        // Cl- (main) on FCC sites
        { x: 0, y: 0, zLabels: ['0', '1'], kind: 'main', coordText: '0, 1' },
        { x: 1, y: 0, zLabels: ['0', '1'], kind: 'main', coordText: '0, 1' },
        { x: 0, y: 1, zLabels: ['0', '1'], kind: 'main', coordText: '0, 1' },
        { x: 1, y: 1, zLabels: ['0', '1'], kind: 'main', coordText: '0, 1' },
        { x: 0.5, y: 0.5, zLabels: ['0', '1'], kind: 'main', coordText: '0, 1' },
        { x: 0.5, y: 0, zLabels: ['1/2'], kind: 'main', coordText: '1/2' },
        { x: 0.5, y: 1, zLabels: ['1/2'], kind: 'main', coordText: '1/2' },
        { x: 0, y: 0.5, zLabels: ['1/2'], kind: 'main', coordText: '1/2' },
        { x: 1, y: 0.5, zLabels: ['1/2'], kind: 'main', coordText: '1/2' },
        // Na+ (sub) on edge midpoints + body center
        { x: 0, y: 0, zLabels: ['1/2'], kind: 'sub', coordText: '1/2' },
        { x: 1, y: 0, zLabels: ['1/2'], kind: 'sub', coordText: '1/2' },
        { x: 0, y: 1, zLabels: ['1/2'], kind: 'sub', coordText: '1/2' },
        { x: 1, y: 1, zLabels: ['1/2'], kind: 'sub', coordText: '1/2' },
        { x: 0.5, y: 0.5, zLabels: ['1/2'], kind: 'sub', coordText: '1/2' },
        { x: 0.5, y: 0, zLabels: ['0', '1'], kind: 'sub', coordText: '0, 1' },
        { x: 0.5, y: 1, zLabels: ['0', '1'], kind: 'sub', coordText: '0, 1' },
        { x: 0, y: 0.5, zLabels: ['0', '1'], kind: 'sub', coordText: '0, 1' },
        { x: 1, y: 0.5, zLabels: ['0', '1'], kind: 'sub', coordText: '0, 1' },
      ],
    }
  }

  return {
    name: '面心立方最密堆积（Cu 型）',
    z: 4,
    coordNum: 12,
    packingText: '74.0%',
    formulaNote: 'Z = 8 × (1/8) + 6 × (1/2) = 4',
    atoms: [
      { x: 0, y: 0, zLabels: ['0', '1'], kind: 'main', coordText: '0, 1' },
      { x: 1, y: 0, zLabels: ['0', '1'], kind: 'main', coordText: '0, 1' },
      { x: 0, y: 1, zLabels: ['0', '1'], kind: 'main', coordText: '0, 1' },
      { x: 1, y: 1, zLabels: ['0', '1'], kind: 'main', coordText: '0, 1' },
      { x: 0.5, y: 0.5, zLabels: ['0', '1'], kind: 'main', coordText: '0, 1' },
      { x: 0.5, y: 0, zLabels: ['1/2'], kind: 'main', coordText: '1/2' },
      { x: 0.5, y: 1, zLabels: ['1/2'], kind: 'main', coordText: '1/2' },
      { x: 0, y: 0.5, zLabels: ['1/2'], kind: 'main', coordText: '1/2' },
      { x: 1, y: 0.5, zLabels: ['1/2'], kind: 'main', coordText: '1/2' },
    ],
  }
}
