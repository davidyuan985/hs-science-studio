import { useEffect, useMemo, useState } from 'react'
import { Formula } from '../../ui'
import type { LabComponentProps } from '../registry'
import { PredictBar } from '../PredictBar'
import { simulateProjectile } from './projectileEngine'
import '../lab-shell.css'

export default function ProjectileLab({ lessonId, mode, preset, onSnapshot }: LabComponentProps) {
  const [v0, setV0] = useState(typeof preset?.v0 === 'number' ? preset.v0 : 15)
  const [angleDeg, setAngleDeg] = useState(typeof preset?.angleDeg === 'number' ? preset.angleDeg : 0)
  const [h0, setH0] = useState(typeof preset?.h0 === 'number' ? preset.h0 : 20)
  const [tRatio, setTRatio] = useState(1)
  const [playing, setPlaying] = useState(false)

  const sim = useMemo(() => simulateProjectile({ v0, angleDeg, h0, g: 10 }, 80), [v0, angleDeg, h0])

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      setTRatio(prev => {
        if (prev >= 1) {
          setPlaying(false)
          return 1
        }
        return Math.min(1, prev + 0.025)
      })
    }, 30)
    return () => window.clearInterval(timer)
  }, [playing])

  useEffect(() => {
    onSnapshot?.({
      mode,
      lessonId,
      params: { v0, angleDeg, h0, rangeX: Number(sim.rangeX.toFixed(2)), tanAlpha: Number(sim.tanAlpha.toFixed(2)), tanBeta: Number(sim.tanBeta.toFixed(2)) },
      summary: `平抛/斜抛：v₀=${v0} m/s，θ=${angleDeg}°，h₀=${h0} m，落地时间 ${sim.flightTime.toFixed(2)} s，水平射程 ${sim.rangeX.toFixed(1)} m，tanα=${sim.tanAlpha.toFixed(2)}，tanβ=${sim.tanBeta.toFixed(2)}。`,
    })
  }, [v0, angleDeg, h0, sim, lessonId, mode, onSnapshot])

  const W = 520, H = 240, PAD = 38
  const maxX = Math.max(20, sim.rangeX * 1.1)
  const maxY = Math.max(15, sim.maxHeight * 1.18)
  const mapX = (x: number) => PAD + (x / maxX) * (W - 2 * PAD)
  const mapY = (y: number) => H - PAD - (y / maxY) * (H - 2 * PAD)

  const idx = Math.min(sim.points.length - 1, Math.round(tRatio * (sim.points.length - 1)))
  const cur = sim.points[idx]
  const pathD = sim.points.map((p, i) => `${i === 0 ? 'M' : 'L'}${mapX(p.x).toFixed(1)},${mapY(p.y).toFixed(1)}`).join(' ')
  const startPx = { x: mapX(0), y: mapY(h0) }
  const curPx = { x: mapX(cur.x), y: mapY(cur.y) }

  return (
    <div className="slab">
      <div className="slab-head">
        <strong>平抛 / 斜抛分解与偏转角实验室</strong>
        <small>g = 10 m/s² · 实测验证 tanα = 2 tanβ</small>
      </div>

      <PredictBar
        question="平抛运动（θ = 0°）中，任意时刻速度偏转角 α 与位移偏转角 β 满足什么关系？"
        options={['tanα = tanβ', 'tanα = 2 tanβ', 'tanβ = 2 tanα']}
        correctIndex={1}
        explanation="tanα = vy/vx = gt/v₀，tanβ = y/x = (½gt²)/(v₀t) = gt/(2v₀)，故恒有 tanα = 2 tanβ。保持 θ = 0° 核对下方指标。"
      />

      <div className="slab-presets">
        <button type="button" className="slab-chip" aria-pressed={angleDeg === 0} onClick={() => { setAngleDeg(0); setH0(20); setV0(15); setTRatio(1) }}>经典平抛 (θ=0°)</button>
        <button type="button" className="slab-chip" aria-pressed={angleDeg === 37} onClick={() => { setAngleDeg(37); setH0(0); setV0(20); setTRatio(1) }}>地面斜抛 (θ=37°)</button>
        <button type="button" className="slab-chip" aria-pressed={angleDeg === 45} onClick={() => { setAngleDeg(45); setH0(0); setV0(20); setTRatio(1) }}>最大射程 (θ=45°)</button>
      </div>

      <div className="slab-canvas">
        <svg viewBox={`0 0 ${W} ${H}`} aria-label="抛体运动轨迹与偏转角">
          <line x1={PAD} y1={mapY(0)} x2={W - PAD} y2={mapY(0)} stroke="var(--slab-axis)" strokeWidth="1.5" />
          <line x1={PAD} y1={PAD} x2={PAD} y2={mapY(0)} stroke="var(--slab-axis)" strokeWidth="1.2" />
          <path d={pathD} fill="none" stroke="var(--slab-curve-a)" strokeWidth="2.4" />
          {/* Displacement chord */}
          <line x1={startPx.x} y1={startPx.y} x2={curPx.x} y2={curPx.y} stroke="var(--slab-curve-c)" strokeWidth="1.6" strokeDasharray="5 4" />
          {/* Velocity vector arrow */}
          <line x1={curPx.x} y1={curPx.y} x2={curPx.x + cur.vx * 1.4} y2={curPx.y - cur.vy * 1.4} stroke="var(--slab-curve-b)" strokeWidth="2.2" />
          <circle cx={curPx.x} cy={curPx.y} r="5" fill="var(--slab-curve-b)" />
          <text x={PAD + 6} y={PAD - 10} fill="var(--slab-muted)" fontSize="11">蓝线：轨迹 · 绿虚线：位移 β · 橙矢：瞬时速度 α</text>
        </svg>
      </div>

      <div className="slab-actions">
        <button type="button" className="slab-btn primary" onClick={() => { if (tRatio >= 1) setTRatio(0); setPlaying(p => !p) }}>
          {playing ? '暂停' : '播放动画'}
        </button>
        <button type="button" className="slab-btn" onClick={() => { setPlaying(false); setTRatio(0) }}>重置起点</button>
        <button type="button" className="slab-btn" onClick={() => { setPlaying(false); setTRatio(1) }}>跳至落点</button>
      </div>

      <div className="slab-controls">
        <label className="slab-ctrl">
          <span className="slab-ctrl-row"><span>初速度 v₀</span><b>{v0} m/s</b></span>
          <input type="range" min={5} max={35} step={1} value={v0} onChange={e => setV0(Number(e.target.value))} />
        </label>
        <label className="slab-ctrl">
          <span className="slab-ctrl-row"><span>抛射角 θ</span><b>{angleDeg}°</b></span>
          <input type="range" min={0} max={70} step={1} value={angleDeg} onChange={e => setAngleDeg(Number(e.target.value))} />
        </label>
        <label className="slab-ctrl">
          <span className="slab-ctrl-row"><span>初始高度 h₀</span><b>{h0} m</b></span>
          <input type="range" min={0} max={45} step={1} value={h0} onChange={e => setH0(Number(e.target.value))} />
        </label>
      </div>

      <div className="slab-metrics">
        <div className="slab-metric">飞行时间 t<strong>{sim.flightTime.toFixed(2)} s</strong></div>
        <div className="slab-metric">水平射程 x<strong>{sim.rangeX.toFixed(1)} m</strong></div>
        <div className="slab-metric">速度偏转 tanα<strong>{Number.isFinite(sim.tanAlpha) ? sim.tanAlpha.toFixed(2) : '∞'}</strong></div>
        <div className="slab-metric">位移偏转 tanβ<strong>{Number.isFinite(sim.tanBeta) ? sim.tanBeta.toFixed(2) : '∞'}</strong></div>
      </div>

      <div className="slab-formula">
        <Formula value={`\\text{平抛时 } \\tan\\alpha = \\frac{gt}{v_0} = 2\\tan\\beta\\quad(\\text{当前 } \\frac{\\tan\\alpha}{\\tan\\beta}=${sim.tanBeta > 0 && Number.isFinite(sim.tanBeta) ? (sim.tanAlpha / sim.tanBeta).toFixed(2) : '—'})`} />
      </div>
    </div>
  )
}
