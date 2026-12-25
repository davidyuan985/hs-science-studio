import { useEffect, useMemo, useState } from 'react'
import { Formula } from '../../ui'
import type { LabComponentProps } from '../registry'
import { PredictBar } from '../PredictBar'
import { DERIV_PRESETS, getDerivPreset, sampleCurve, tangentAt, type DerivPresetId } from './derivEngine'
import '../lab-shell.css'

export default function DerivativeLab({ lessonId, mode, preset, onSnapshot }: LabComponentProps) {
  const initId = (typeof preset?.curve === 'string' ? preset.curve : 'exp-ax') as DerivPresetId
  const [presetId, setPresetId] = useState<DerivPresetId>(initId)
  const meta = getDerivPreset(presetId)
  const [a, setA] = useState<number>(typeof preset?.a === 'number' ? preset.a : meta.defaultA)
  const [x0, setX0] = useState<number>(typeof preset?.x0 === 'number' ? preset.x0 : meta.defaultX0)

  const selectPreset = (id: DerivPresetId) => {
    const next = getDerivPreset(id)
    setPresetId(id)
    setA(next.defaultA)
    setX0(next.defaultX0)
  }

  const curves = useMemo(() => sampleCurve(presetId, a, meta.xMin, meta.xMax, 140), [presetId, a, meta])
  const info = useMemo(() => tangentAt(presetId, x0, a), [presetId, x0, a])

  useEffect(() => {
    onSnapshot?.({
      mode,
      lessonId,
      params: { presetId, a: Number(a.toFixed(2)), x0: Number(x0.toFixed(2)), zeros: info.zeros },
      summary: `导数双图(${meta.label})：参数 a=${a.toFixed(2)}，零点数=${info.zeros}；切点 x₀=${x0.toFixed(2)}，f'(x₀)=${info.slope.toFixed(2)}（${info.monotone}）。`,
    })
  }, [presetId, a, x0, info.zeros, info.slope, info.monotone, lessonId, mode, meta.label, onSnapshot])

  const W = 520, H = 190, PAD = 34
  const mapX = (x: number) => PAD + ((x - meta.xMin) / (meta.xMax - meta.xMin)) * (W - 2 * PAD)
  const makePath = (pts: Array<{ x: number; y: number }>, yMin: number, yMax: number) => {
    const mapY = (y: number) => H - PAD - ((Math.max(yMin - 1, Math.min(yMax + 1, y)) - yMin) / (yMax - yMin)) * (H - 2 * PAD)
    return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${mapX(p.x).toFixed(1)},${mapY(p.y).toFixed(1)}`).join(' ')
  }
  const mapYf = (y: number) => H - PAD - ((y - meta.yMin) / (meta.yMax - meta.yMin)) * (H - 2 * PAD)
  const dMin = -4, dMax = 5
  const mapYd = (y: number) => H - PAD - ((y - dMin) / (dMax - dMin)) * (H - 2 * PAD)

  const tx1 = meta.xMin, tx2 = meta.xMax
  const ty1 = info.slope * tx1 + info.intercept
  const ty2 = info.slope * tx2 + info.intercept
  const zeroY = mapYf(0)
  const dZeroY = mapYd(0)
  const x0px = mapX(x0)

  return (
    <div className="slab">
      <div className="slab-head">
        <strong>导数切线与零点双图联动实验室</strong>
        <small>上：原函数 f(x) 与切线 · 下：导函数 f&apos;(x) 符号</small>
      </div>

      <PredictBar
        question="对于 f(x) = eˣ − ax，当参数 a < 0 时，函数有几个零点？"
        options={['0 个', '1 个', '2 个']}
        correctIndex={1}
        explanation="a < 0 时 f'(x) = eˣ − a > 0 恒成立，函数在 ℝ 上严格递增且值域为 (-∞, +∞)，故必有且仅有 1 个零点。拖动下方 a < 0 亲自观察。"
      />

      <div className="slab-presets">
        {DERIV_PRESETS.map(p => (
          <button key={p.id} type="button" className="slab-chip" aria-pressed={presetId === p.id} onClick={() => selectPreset(p.id)}>
            {p.label}
          </button>
        ))}
      </div>

      <div className="slab-canvas">
        <svg viewBox={`0 0 ${W} ${H * 2 + 10}`} aria-label="原函数与导函数双图联动">
          {/* Top panel: f(x) */}
          <g>
            {zeroY >= PAD && zeroY <= H - PAD && (
              <line x1={PAD} y1={zeroY} x2={W - PAD} y2={zeroY} stroke="var(--slab-axis)" strokeWidth="1" />
            )}
            <line x1={mapX(0)} y1={PAD} x2={mapX(0)} y2={H - PAD} stroke="var(--slab-axis)" strokeWidth="1" strokeDasharray="3 3" />
            <path d={makePath(curves.fx, meta.yMin, meta.yMax)} fill="none" stroke="var(--slab-curve-a)" strokeWidth="2.4" />
            {Number.isFinite(info.y0) && (
              <>
                <line x1={mapX(tx1)} y1={mapYf(ty1)} x2={mapX(tx2)} y2={mapYf(ty2)} stroke="var(--slab-curve-b)" strokeWidth="1.8" strokeDasharray="5 4" />
                <line x1={x0px} y1={PAD} x2={x0px} y2={H * 2 - PAD + 10} stroke="var(--slab-warn)" strokeWidth="1" strokeDasharray="3 3" />
                <circle cx={x0px} cy={mapYf(info.y0)} r="4.5" fill="var(--slab-curve-b)" />
              </>
            )}
            <text x={PAD + 6} y={PAD - 10} fill="var(--slab-muted)" fontSize="11">y = f(x)（切线橙色虚线）</text>
          </g>

          {/* Divider */}
          <line x1={12} y1={H + 5} x2={W - 12} y2={H + 5} stroke="var(--slab-border)" strokeWidth="1" />

          {/* Bottom panel: f'(x) */}
          <g transform={`translate(0, ${H + 10})`}>
            <line x1={PAD} y1={dZeroY} x2={W - PAD} y2={dZeroY} stroke="var(--slab-axis)" strokeWidth="1" />
            <path d={makePath(curves.dfx, dMin, dMax)} fill="none" stroke="var(--slab-curve-c)" strokeWidth="2.2" />
            {Number.isFinite(info.slope) && (
              <circle cx={x0px} cy={Math.max(PAD, Math.min(H - PAD, mapYd(info.slope)))} r="4.5" fill="var(--slab-curve-c)" />
            )}
            <text x={PAD + 6} y={PAD - 10} fill="var(--slab-muted)" fontSize="11">y = f&apos;(x)（横轴上方递增，下方递减）</text>
          </g>
        </svg>
      </div>

      <div className="slab-controls">
        <label className="slab-ctrl">
          <span className="slab-ctrl-row"><span>参数 a</span><b>{a.toFixed(2)}</b></span>
          <input type="range" min={meta.aMin} max={meta.aMax} step={meta.aStep} value={a} onChange={e => setA(Number(e.target.value))} />
        </label>
        <label className="slab-ctrl">
          <span className="slab-ctrl-row"><span>切点 x₀</span><b>{x0.toFixed(2)}</b></span>
          <input type="range" min={meta.xMin + 0.1} max={meta.xMax - 0.1} step={0.05} value={x0} onChange={e => setX0(Number(e.target.value))} />
        </label>
      </div>

      <div className="slab-metrics">
        <div className="slab-metric">f(x₀)<strong>{Number.isFinite(info.y0) ? info.y0.toFixed(2) : '—'}</strong></div>
        <div className="slab-metric">切线斜率 f&apos;(x₀)<strong>{Number.isFinite(info.slope) ? info.slope.toFixed(2) : '—'}</strong></div>
        <div className="slab-metric">该点单调性<strong>{info.monotone}</strong></div>
        <div className="slab-metric">解析零点个数<strong>{info.zeros} 个</strong></div>
      </div>

      <div className="slab-formula">
        <Formula value={`${meta.latex},\\quad ${meta.derivLatex}`} />
      </div>
    </div>
  )
}
