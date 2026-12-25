import { useEffect, useMemo, useState } from 'react'
import { Formula } from '../../ui'
import type { LabComponentProps } from '../registry'
import { PredictBar } from '../PredictBar'
import { EQ_REACTIONS, simulateEquilibrium, type EqDisturbance } from './equilibriumEngine'
import '../lab-shell.css'

const DIST_BTNS: Array<{ id: EqDisturbance; label: string }> = [
  { id: 'none', label: '原平衡' },
  { id: 'heat', label: '升高温度' },
  { id: 'cool', label: '降低温度' },
  { id: 'compress', label: '加压(缩容)' },
  { id: 'expand', label: '减压(扩容)' },
  { id: 'add-reactant', label: '增大反应物' },
  { id: 'catalyst', label: '加正催化剂' },
]

export default function EquilibriumLab({ lessonId, mode, preset, onSnapshot }: LabComponentProps) {
  const initRxn = typeof preset?.rxn === 'string' ? preset.rxn : 'ammonia'
  const [rxnId, setRxnId] = useState(initRxn)
  const [dist, setDist] = useState<EqDisturbance>('heat')
  const rxn = EQ_REACTIONS.find(r => r.id === rxnId) || EQ_REACTIONS[0]
  const sim = useMemo(() => simulateEquilibrium(rxn, dist), [rxn, dist])

  useEffect(() => {
    onSnapshot?.({
      mode,
      lessonId,
      params: { rxnId, dist, shift: sim.shift, kChange: sim.kChange },
      summary: `化学平衡(${rxn.equation}, ΔH=${rxn.deltaH})：条件=${dist} → ${sim.shiftText}，K ${sim.kText}。`,
    })
  }, [rxnId, dist, rxn, sim, lessonId, mode, onSnapshot])

  const W = 520, H = 220, PAD = 40
  const mapX = (t: number) => PAD + (t / 10) * (W - 2 * PAD)
  const mapY = (v: number) => H - PAD - (v / 100) * (H - 2 * PAD)
  const pathOf = (pts: Array<{ t: number; v: number }>) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${mapX(p.t).toFixed(1)},${mapY(p.v).toFixed(1)}`).join(' ')

  return (
    <div className="slab">
      <div className="slab-head">
        <strong>化学平衡移动与 v–t 突变曲线实验室</strong>
        <small>t₁ = 3 时刻施加单一外界条件扰动</small>
      </div>

      <PredictBar
        question="在合成氨（放热，Δn < 0）平衡体系中加入正催化剂，平衡会怎样移动？"
        options={['正向移动', '逆向移动', '不移动（仅加快速率）']}
        correctIndex={2}
        explanation="催化剂同等降低正逆反应活化能，v正 与 v逆 同倍跃升且始终相等，因此平衡不移动、转化率与 K 均不变。"
      />

      <div className="slab-presets">
        {EQ_REACTIONS.map(r => (
          <button key={r.id} type="button" className="slab-chip" aria-pressed={rxnId === r.id} onClick={() => setRxnId(r.id)}>
            {r.label}
          </button>
        ))}
      </div>

      <div className="slab-actions">
        {DIST_BTNS.map(b => (
          <button key={b.id} type="button" className={'slab-btn' + (dist === b.id ? ' primary' : '')} onClick={() => setDist(b.id)}>
            {b.label}
          </button>
        ))}
      </div>

      <div className="slab-canvas">
        <svg viewBox={`0 0 ${W} ${H}`} aria-label="化学平衡正逆反应速率曲线">
          <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--slab-axis)" strokeWidth="1.4" />
          <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--slab-axis)" strokeWidth="1.4" />
          <line x1={mapX(3)} y1={PAD} x2={mapX(3)} y2={H - PAD} stroke="var(--slab-warn)" strokeWidth="1.1" strokeDasharray="4 3" />
          <text x={mapX(3) - 6} y={H - PAD + 16} fill="var(--slab-warn)" fontSize="11">t₁</text>
          <path d={pathOf(sim.vFwd)} fill="none" stroke="var(--slab-curve-a)" strokeWidth="2.5" />
          <path d={pathOf(sim.vRev)} fill="none" stroke="var(--slab-curve-b)" strokeWidth="2.5" strokeDasharray={sim.shift === 'none' ? '6 4' : undefined} />
          <text x={PAD + 8} y={PAD - 10} fill="var(--slab-muted)" fontSize="11">蓝线：v正 · 橙线：v逆（平衡不移动时二者重合）</text>
        </svg>
      </div>

      <div className="slab-metrics">
        <div className="slab-metric">平衡移动方向<strong>{sim.shiftText}</strong></div>
        <div className="slab-metric">平衡常数 K<strong>{sim.kText}</strong></div>
        <div className="slab-metric">新平衡速率<strong>{sim.newEqRate}</strong></div>
        <div className="slab-metric">转化率趋势<strong>{sim.conversionDeltaPct === 0 ? '不变' : sim.conversionDeltaPct > 0 ? `+${sim.conversionDeltaPct}%` : `${sim.conversionDeltaPct}%`}</strong></div>
      </div>

      <div className="slab-formula">
        <Formula value={`\\text{当前反应：}${rxn.equation},\\qquad \\Delta H=${rxn.deltaH}\\ \\mathrm{kJ/mol}`} />
      </div>
      <p className="slab-note">{sim.reason}</p>
    </div>
  )
}
