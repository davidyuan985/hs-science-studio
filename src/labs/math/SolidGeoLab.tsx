import { useEffect, useMemo, useRef, useState } from 'react'
import { Formula } from '../../ui'
import type { LabComponentProps } from '../registry'
import { PredictBar } from '../PredictBar'
import { SOLID_PRESETS, analyzeSolidPreset, projectPoint, type SolidPresetId } from './solidEngine'
import '../lab-shell.css'

export default function SolidGeoLab({ lessonId, mode, preset, onSnapshot }: LabComponentProps) {
  const initId = (typeof preset?.preset === 'string' ? preset.preset : 'cube-plane') as SolidPresetId
  const [presetId, setPresetId] = useState<SolidPresetId>(SOLID_PRESETS.some(p => p.id === initId) ? initId : 'cube-plane')
  const [yaw, setYaw] = useState(38)
  const [pitch, setPitch] = useState(24)
  const dragRef = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null)

  const current = SOLID_PRESETS.find(p => p.id === presetId) || SOLID_PRESETS[0]
  const analysis = useMemo(() => analyzeSolidPreset(current), [current])

  useEffect(() => {
    onSnapshot?.({
      mode,
      lessonId,
      params: { presetId, yaw, pitch, thetaDeg: Number(analysis.thetaDeg.toFixed(1)), dist: Number(analysis.dist.toFixed(2)) },
      summary: `立体几何(${current.label})：法向量 n=(${analysis.normal.join(',')})，线面角 θ=${analysis.thetaDeg.toFixed(1)}°，点 ${current.queryPoint} 到面距=${analysis.dist.toFixed(2)}。`,
    })
  }, [presetId, yaw, pitch, analysis, current, lessonId, mode, onSnapshot])

  const proj = (k: string) => projectPoint(current.vertices[k], yaw, pitch, 80, 230, 150)
  const planePts2d = current.planePts.map(k => proj(k))
  const [la, lb] = current.lineSeg.map(k => proj(k))
  const planeCenter: [number, number, number] = [
    (current.vertices[current.planePts[0]][0] + current.vertices[current.planePts[1]][0] + current.vertices[current.planePts[2]][0]) / 3,
    (current.vertices[current.planePts[0]][1] + current.vertices[current.planePts[1]][1] + current.vertices[current.planePts[2]][1]) / 3,
    (current.vertices[current.planePts[0]][2] + current.vertices[current.planePts[1]][2] + current.vertices[current.planePts[2]][2]) / 3,
  ]
  const nLen = Math.hypot(...analysis.normal) || 1
  const nTip = projectPoint(
    [
      planeCenter[0] + (analysis.normal[0] / nLen) * 1.15,
      planeCenter[1] + (analysis.normal[1] / nLen) * 1.15,
      planeCenter[2] + (analysis.normal[2] / nLen) * 1.15,
    ],
    yaw,
    pitch,
    80,
    230,
    150,
  )
  const nBase = projectPoint(planeCenter, yaw, pitch, 80, 230, 150)

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    dragRef.current = { x: e.clientX, y: e.clientY, yaw, pitch }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current) return
    setYaw(dragRef.current.yaw + (e.clientX - dragRef.current.x) * 0.6)
    setPitch(Math.max(-75, Math.min(75, dragRef.current.pitch + (e.clientY - dragRef.current.y) * 0.5)))
  }
  const onPointerUp = () => { dragRef.current = null }

  return (
    <div className="slab">
      <div className="slab-head">
        <strong>立体几何空间建系与法向量投影实验室</strong>
        <small>直接拖拽模型或用滑块旋转 3D 视角</small>
      </div>

      <PredictBar
        question="正方体 ABCD-A₁B₁C₁D₁ 中，体对角线 AC₁ 与截面 A₁BD 所成的角是多少？"
        options={['45°', '60°', '90°（垂直）']}
        correctIndex={2}
        explanation="建系取 A(0,0,0) 后，AC₁=(2,2,2)，截面 A₁BD 的法向量 n 与 (1,1,1) 共线，故 sinθ = 1，θ = 90°。"
      />

      <div className="slab-presets">
        {SOLID_PRESETS.map(p => (
          <button key={p.id} type="button" className="slab-chip" aria-pressed={presetId === p.id} onClick={() => setPresetId(p.id)}>
            {p.label}
          </button>
        ))}
      </div>

      <div className="slab-canvas">
        <svg
          viewBox="0 0 460 300"
          style={{ cursor: 'grab', touchAction: 'none' }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          aria-label="立体几何可拖拽 3D 正方体投影"
        >
          <polygon
            points={planePts2d.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
            fill="var(--slab-accent-soft)"
            stroke="var(--slab-accent)"
            strokeWidth="1.5"
          />
          {current.edges.map(([u, v]) => {
            const p1 = proj(u), p2 = proj(v)
            return <line key={u + v} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="var(--slab-axis)" strokeWidth="1.3" opacity="0.7" />
          })}
          <line x1={la.x} y1={la.y} x2={lb.x} y2={lb.y} stroke="var(--slab-curve-b)" strokeWidth="3" />
          <line x1={nBase.x} y1={nBase.y} x2={nTip.x} y2={nTip.y} stroke="var(--slab-curve-c)" strokeWidth="2.5" strokeDasharray="4 3" />
          <circle cx={nTip.x} cy={nTip.y} r="4" fill="var(--slab-curve-c)" />
          <text x={nTip.x + 7} y={nTip.y + 4} fill="var(--slab-curve-c)" fontSize="12" fontWeight="600">n</text>
          {Object.keys(current.vertices).map(k => {
            const p = proj(k)
            const isTarget = k === current.queryPoint || current.lineSeg.includes(k)
            return (
              <g key={k}>
                <circle cx={p.x} cy={p.y} r={isTarget ? 4 : 2.6} fill={isTarget ? 'var(--slab-curve-b)' : 'var(--slab-text)'} />
                <text x={p.x + 6} y={p.y - 5} fill="var(--slab-text)" fontSize="11">{k}</text>
              </g>
            )
          })}
        </svg>
      </div>

      <div className="slab-controls">
        <label className="slab-ctrl">
          <span className="slab-ctrl-row"><span>水平旋转 yaw</span><b>{Math.round(yaw)}°</b></span>
          <input type="range" min={-180} max={180} step={2} value={yaw} onChange={e => setYaw(Number(e.target.value))} />
        </label>
        <label className="slab-ctrl">
          <span className="slab-ctrl-row"><span>俯仰角 pitch</span><b>{Math.round(pitch)}°</b></span>
          <input type="range" min={-65} max={65} step={2} value={pitch} onChange={e => setPitch(Number(e.target.value))} />
        </label>
      </div>

      <div className="slab-metrics">
        <div className="slab-metric">线向量 v<strong>({analysis.dir.join(', ')})</strong></div>
        <div className="slab-metric">法向量 n<strong>({analysis.normal.join(', ')})</strong></div>
        <div className="slab-metric">线面角 θ<strong>{analysis.thetaDeg.toFixed(1)}°</strong></div>
        <div className="slab-metric">点 {current.queryPoint} 到面距<strong>{analysis.dist.toFixed(2)}</strong></div>
      </div>

      <div className="slab-formula">
        <Formula value={`\\sin\\theta=\\frac{|\\vec v\\cdot\\vec n|}{|\\vec v||\\vec n|}=${analysis.sinTheta.toFixed(3)},\\qquad d=\\frac{|\\overrightarrow{PQ}\\cdot\\vec n|}{|\\vec n|}=${analysis.dist.toFixed(2)}`} />
      </div>
      <p className="slab-note">{current.description}（橙线为目标直线，绿虚线为平面法向量 n。）</p>
    </div>
  )
}
