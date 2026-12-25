export type EqDisturbance =
  | 'none'
  | 'heat'
  | 'cool'
  | 'compress'
  | 'expand'
  | 'add-reactant'
  | 'catalyst'

export type EqReaction = {
  id: 'ammonia' | 'so3' | 'hi'
  label: string
  equation: string
  deltaH: number // kJ/mol, negative = exothermic
  deltaN: number // gas mol products - gas mol reactants
}

export const EQ_REACTIONS: EqReaction[] = [
  { id: 'ammonia', label: '合成氨（放热，气体减容）', equation: 'N₂(g) + 3H₂(g) ⇌ 2NH₃(g)', deltaH: -92.4, deltaN: -2 },
  { id: 'so3', label: 'SO₂ 催化氧化（放热，减容）', equation: '2SO₂(g) + O₂(g) ⇌ 2SO₃(g)', deltaH: -196.6, deltaN: -1 },
  { id: 'hi', label: 'HI 合成（放热，等体积）', equation: 'H₂(g) + I₂(g) ⇌ 2HI(g)', deltaH: -14.9, deltaN: 0 },
]

export type EqSimResult = {
  shift: 'forward' | 'reverse' | 'none'
  shiftText: string
  kChange: 'increase' | 'decrease' | 'unchanged'
  kText: string
  reason: string
  vFwd: Array<{ t: number; v: number }>
  vRev: Array<{ t: number; v: number }>
  newEqRate: number
  conversionDeltaPct: number
}

export function simulateEquilibrium(rxn: EqReaction, dist: EqDisturbance): EqSimResult {
  const baseV = 45
  let vfJump = baseV
  let vrJump = baseV
  let vFinal = baseV
  let shift: EqSimResult['shift'] = 'none'
  let kChange: EqSimResult['kChange'] = 'unchanged'
  let reason = '保持原条件不变，正逆反应速率相等且维持动态平衡。'
  let conversionDeltaPct = 0

  if (dist === 'heat') {
    const exo = rxn.deltaH < 0
    // Both rates jump up; endothermic direction jumps more
    if (exo) {
      vfJump = 64
      vrJump = 88
      vFinal = 74
      shift = 'reverse'
      kChange = 'decrease'
      conversionDeltaPct = -16
      reason = '升温使正逆速率同时增大；逆反应（吸热方向）增幅更大，故 v逆 > v正，平衡逆移，K 减小。'
    } else {
      vfJump = 88
      vrJump = 64
      vFinal = 74
      shift = 'forward'
      kChange = 'increase'
      conversionDeltaPct = 16
      reason = '升温使吸热方向（正反应）速率增幅更大，平衡正移，K 增大。'
    }
  } else if (dist === 'cool') {
    const exo = rxn.deltaH < 0
    if (exo) {
      vfJump = 34
      vrJump = 18
      vFinal = 27
      shift = 'forward'
      kChange = 'increase'
      conversionDeltaPct = 14
      reason = '降温使正逆速率同时减小；正反应（放热方向）降幅更小，故 v正 > v逆，平衡正移，K 增大。'
    } else {
      vfJump = 18
      vrJump = 34
      vFinal = 27
      shift = 'reverse'
      kChange = 'decrease'
      conversionDeltaPct = -14
      reason = '降温使放热方向（逆反应）占优，平衡逆移，K 减小。'
    }
  } else if (dist === 'compress') {
    if (rxn.deltaN < 0) {
      vfJump = 82
      vrJump = 60
      vFinal = 69
      shift = 'forward'
      conversionDeltaPct = 18
      reason = '缩小体积加压，正逆速率同时增大；气体分子数减少的方向（正反应）增幅更大，平衡正移，温度不变故 K 不变。'
    } else if (rxn.deltaN > 0) {
      vfJump = 60
      vrJump = 82
      vFinal = 69
      shift = 'reverse'
      conversionDeltaPct = -18
      reason = '加压平衡向气体分子数减少的逆方向移动，K 不变。'
    } else {
      vfJump = 74
      vrJump = 74
      vFinal = 74
      shift = 'none'
      conversionDeltaPct = 0
      reason = '反应前后气体化学计量数之和相等（Δn = 0），加压使正逆速率同等增大，平衡不移动，K 不变。'
    }
  } else if (dist === 'expand') {
    if (rxn.deltaN < 0) {
      vfJump = 22
      vrJump = 36
      vFinal = 30
      shift = 'reverse'
      conversionDeltaPct = -15
      reason = '扩大体积减压，正逆速率同时减小；气体分子数增多的逆方向占优，平衡逆移，K 不变。'
    } else if (rxn.deltaN > 0) {
      vfJump = 36
      vrJump = 22
      vFinal = 30
      shift = 'forward'
      conversionDeltaPct = 15
      reason = '减压平衡向气体分子数增多的正方向移动，K 不变。'
    } else {
      vfJump = 26
      vrJump = 26
      vFinal = 26
      shift = 'none'
      conversionDeltaPct = 0
      reason = 'Δn = 0，减压使正逆速率同等减小，平衡不移动，K 不变。'
    }
  } else if (dist === 'add-reactant') {
    vfJump = 88
    vrJump = baseV
    vFinal = 64
    shift = 'forward'
    conversionDeltaPct = 9
    reason = 't₁ 时刻增大反应物浓度：v正 瞬间跃升而 v逆 从原平衡点连续起步，随后 v正 降、v逆 升至新平衡，平衡正移，K 不变。'
  } else if (dist === 'catalyst') {
    vfJump = 84
    vrJump = 84
    vFinal = 84
    shift = 'none'
    conversionDeltaPct = 0
    reason = '正催化剂同等降低正逆反应活化能，v正 与 v逆 同等倍数增大，平衡不移动，转化率与 K 均不变。'
  }

  const vFwd: Array<{ t: number; v: number }> = []
  const vRev: Array<{ t: number; v: number }> = []
  const tDist = 3.0
  for (let i = 0; i <= 100; i++) {
    const t = (10 * i) / 100
    if (t < tDist) {
      vFwd.push({ t, v: baseV })
      vRev.push({ t, v: baseV })
    } else {
      const k = Math.exp(-0.85 * (t - tDist))
      vFwd.push({ t, v: vFinal + (vfJump - vFinal) * k })
      vRev.push({ t, v: vFinal + (vrJump - vFinal) * k })
    }
  }

  const shiftText = shift === 'forward' ? '正向移动' : shift === 'reverse' ? '逆向移动' : '不移动'
  const kText = kChange === 'increase' ? '增大' : kChange === 'decrease' ? '减小' : '不变'
  return { shift, shiftText, kChange, kText, reason, vFwd, vRev, newEqRate: vFinal, conversionDeltaPct }
}
