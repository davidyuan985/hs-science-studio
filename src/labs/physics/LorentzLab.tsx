import { useEffect, useMemo, useState } from 'react'
import { Formula } from '../../ui'
import type { LabComponentProps } from '../registry'
import { PredictBar } from '../PredictBar'
import { simulateLorentz, type LorentzMode } from './lorentzEngine'
import '../lab-shell.css'

export default function LorentzLab({ lessonId, mode, preset, onSnapshot }: LabComponentProps) {
  const initSub = (preset?.subMode === 'velocity-selector' ? 'velocity-selector' : 'magnetic-region') as LorentzMode
  const [subMode, setSubMode] = useState<LorentzMode>(initSub)
  const [v0, setV0] = useState(4)
  const [B, setB] = useState(2)
  const [E, setE] = useState(8)
  const [width, setWidth] = useState(1.2)

  const sim = useMemo(() => simulateLorentz({ subMode, v0, B, E, qm: 1, width }, 90), [subMode, v0, B, E, width])

  useEffect(() => {
    onSnapshot?.({
      mode,
      lessonId,
      params: { subMode, v0, B, E, width, radius: Number.isFinite(sim.radius) ? Number(sim.radius.toFixed(2)) : 'inf', deflectionDeg: Number(sim.deflectionDeg.toFixed(1)) },
      summary: subMode === 'velocity-selector'
        ? `速度选择器：E=${E}，B=${B}，平衡速度 v=E/B=${sim.vSelect.toFixed(2)}；当前 v₀=${v0}（偏差 ${sim.balanceError.toFixed(2)}）。`
        : `有界磁场：v₀=${v0}，B=${B}，宽度 d=${width}，半径 R=${sim.radius.toFixed(2)}，偏转角=${sim.deflectionDeg.toFixed(1)}°。`,
    })
  }, [subMode, v0, B, E, width, sim, lessonId, mode, onSnapshot])

  const W = 520, H = 230, OX = 80, OY = subMode === 'velocity-selector' ? 115 : 175
  const scale = 60
  const pathD = sim.points.map((p, i) => `${i === 0 ? 'M' : 'L'}${(OX + p.x * scale).toFixed(1)},${(OY - p.y * scale).toFixed(1)}`).join(' ')
  const regionPx = width * scale

  return (
    <div className="slab">
      <div className="slab-head">
        <strong>洛伦兹力圆周轨迹与速度选择器实验室</strong>
        <small>归一化 q/m = 1 · 正电荷从左侧水平射入</small>
      </div>

      <PredictBar
        question="在正交电磁场速度选择器中，正电荷满足什么条件才能不偏转直线穿过？"
        options={['v = E·B', 'v = E / B', 'v = B / E']}
        correctIndex={1}
        explanation="电场力 qE 与洛伦兹力 qvB 平衡得 qE = qvB ⇒ v = E/B，且与电荷量 q、质量 m 均无关。切到“速度选择器”并调至 E=2B·v₀ 验证。"
      />

      <div className="slab-presets">
        <button type="button" className="slab-chip" aria-pressed={subMode === 'magnetic-region'} onClick={() => setSubMode('magnetic-region')}>有界矩形磁场偏转</button>
        <button type="button" className="slab-chip" aria-pressed={subMode === 'velocity-selector'} onClick={() => setSubMode('velocity-selector')}>速度选择器 (v=E/B)</button>
      </div>

      <div className="slab-canvas">
        <svg viewBox={`0 0 ${W} ${H}`} aria-label="带电粒子在磁场或复合场中的轨迹">
          <rect x={OX} y={24} width={Math.min(W - OX - 30, regionPx)} height={H - 48} fill="var(--slab-accent-soft)" stroke="var(--slab-accent)" strokeDasharray="4 3" />
          <line x1={20} y1={OY} x2={OX} y2={OY} stroke="var(--slab-curve-b)" strokeWidth="2.2" />
          <path d={pathD} fill="none" stroke="var(--slab-curve-b)" strokeWidth="2.6" />
          <circle cx={OX} cy={OY} r="4" fill="var(--slab-curve-b)" />
          <text x={OX + 8} y={40} fill="var(--slab-muted)" fontSize="11">
            {subMode === 'velocity-selector' ? '正交复合场（E 向上，B 垂直向里）' : '匀强磁场区（× 垂直向里，宽 d）'}
          </text>
          {subMode === 'magnetic-region' && Number.isFinite(sim.radius) && (
            <circle cx={OX} cy={OY - sim.radius * scale} r="3.5" fill="var(--slab-curve-c)" />
          )}
        </svg>
      </div>

      <div className="slab-controls">
        <label className="slab-ctrl">
          <span className="slab-ctrl-row"><span>入射速度 v₀</span><b>{v0.toFixed(1)}</b></span>
          <input type="range" min={1} max={8} step={0.2} value={v0} onChange={e => setV0(Number(e.target.value))} />
        </label>
        <label className="slab-ctrl">
          <span className="slab-ctrl-row"><span>磁感应强度 B</span><b>{B.toFixed(1)}</b></span>
          <input type="range" min={0.5} max={4} step={0.1} value={B} onChange={e => setB(Number(e.target.value))} />
        </label>
        {subMode === 'velocity-selector' ? (
          <label className="slab-ctrl">
            <span className="slab-ctrl-row"><span>电场强度 E</span><b>{E.toFixed(1)}</b></span>
            <input type="range" min={0} max={16} step={0.5} value={E} onChange={e => setE(Number(e.target.value))} />
          </label>
        ) : (
          <label className="slab-ctrl">
            <span className="slab-ctrl-row"><span>磁场宽度 d</span><b>{width.toFixed(1)}</b></span>
            <input type="range" min={0.5} max={4.5} step={0.1} value={width} onChange={e => setWidth(Number(e.target.value))} />
          </label>
        )}
      </div>

      <div className="slab-metrics">
        {subMode === 'magnetic-region' ? (
          <>
            <div className="slab-metric">轨道半径 R<strong>{sim.radius.toFixed(2)}</strong></div>
            <div className="slab-metric">偏转圆心角<strong>{sim.deflectionDeg.toFixed(1)}°</strong></div>
            <div className="slab-metric">穿出边界<strong>{sim.exitedRight ? '右边界穿出' : '左边界返回'}</strong></div>
            <div className="slab-metric">运动时间 t<strong>{sim.flightTime.toFixed(2)}</strong></div>
          </>
        ) : (
          <>
            <div className="slab-metric">平衡速度 E/B<strong>{sim.vSelect.toFixed(2)}</strong></div>
            <div className="slab-metric">当前偏差 v₀−E/B<strong>{sim.balanceError.toFixed(2)}</strong></div>
            <div className="slab-metric">出口纵偏 y<strong>{sim.exitY.toFixed(2)}</strong></div>
            <div className="slab-metric">运动状态<strong>{Math.abs(sim.balanceError) < 0.05 ? '匀速直线通过' : sim.balanceError < 0 ? '向上偏转' : '向下偏转'}</strong></div>
          </>
        )}
      </div>

      <div className="slab-formula">
        <Formula value={subMode === 'velocity-selector' ? 'qE=qvB\\iff v=\\frac{E}{B}' : 'R=\\frac{mv}{qB},\\quad T=\\frac{2\\pi m}{qB},\\quad t=\\frac{\\theta}{2\\pi}T'} />
      </div>
    </div>
  )
}
