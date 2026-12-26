import { useEffect, useMemo, useState } from 'react'
import { Formula } from '../../ui'
import type { LabComponentProps } from '../registry'
import { PredictBar } from '../PredictBar'
import {
  TITRATION_ERROR_BTNS,
  TITRATION_SYSTEMS,
  VOLUMETRIC_OP_BTNS,
  simulateTitration,
  simulateVolumetric,
  type TitrationErrorId,
  type TitrationSystemId,
  type VolumetricOpId,
} from './titrationPrepEngine'
import '../lab-shell.css'

type SubMode = 'titration' | 'volumetric'

const VOL_SPECS = [100, 250, 500] as const

function biasText(bias: 'high' | 'low' | 'none'): string {
  if (bias === 'high') return '偏高'
  if (bias === 'low') return '偏低'
  return '无系统误差'
}

export default function TitrationPrepLab({ lessonId, mode, preset, onSnapshot }: LabComponentProps) {
  const initSub: SubMode = preset?.subMode === 'volumetric' ? 'volumetric' : 'titration'
  const initSys: TitrationSystemId =
    preset?.system === 'weak-acid' || preset?.system === 'weak-base' || preset?.system === 'strong-strong'
      ? preset.system
      : 'weak-acid'

  const [subMode, setSubMode] = useState<SubMode>(initSub)
  // Titration state
  const [system, setSystem] = useState<TitrationSystemId>(initSys)
  const [vAddMl, setVAddMl] = useState(20)
  const [errId, setErrId] = useState<TitrationErrorId>('normal')
  // Volumetric state
  const [V0Ml, setV0Ml] = useState(250)
  const [c0, setC0] = useState(0.1)
  const [op, setOp] = useState<VolumetricOpId>('normal')

  const tit = useMemo(() => simulateTitration(system, vAddMl, errId), [system, vAddMl, errId])
  const vol = useMemo(() => simulateVolumetric({ V0Ml, c0, op }), [V0Ml, c0, op])

  useEffect(() => {
    if (subMode === 'titration') {
      onSnapshot?.({
        mode,
        lessonId,
        params: { subMode, system, vAddMl, errId, currentPH: tit.currentPH, eqPH: tit.eqPH, errBias: tit.errBias },
        summary: `中和滴定(${tit.label})：V=${vAddMl.toFixed(1)} mL，pH=${tit.currentPH.toFixed(2)}，等当点 pH=${tit.eqPH.toFixed(2)}，操作=${tit.errTitle}(${biasText(tit.errBias)})。`,
      })
    } else {
      onSnapshot?.({
        mode,
        lessonId,
        params: { subMode, V0Ml, c0, op, cActual: vol.cActual, relErrorPct: vol.relErrorPct, bias: vol.bias },
        summary: `溶液配制(${V0Ml} mL, ${c0.toFixed(2)} mol/L)：${vol.opLabel} → c实际=${vol.cActual.toFixed(4)} mol/L (${vol.relErrorPct > 0 ? '+' : ''}${vol.relErrorPct.toFixed(2)}%，${biasText(vol.bias)})。`,
      })
    }
  }, [subMode, system, vAddMl, errId, tit, V0Ml, c0, op, vol, lessonId, mode, onSnapshot])

  // SVG coordinates for titration curve
  const W = 520, H = 250, PAD_L = 46, PAD_R = 24, PAD_T = 22, PAD_B = 38
  const plotW = W - PAD_L - PAD_R
  const plotH = H - PAD_T - PAD_B
  const mapX = (v: number) => PAD_L + (v / 40) * plotW
  const mapY = (ph: number) => PAD_T + ((14 - ph) / 14) * plotH
  const curvePath = tit.curve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'}${mapX(pt.v).toFixed(1)},${mapY(pt.ph).toFixed(1)}`)
    .join(' ')

  // Indicator bands: Phenolphthalein 8.2-10.0, Methyl Orange 3.1-4.4
  const ppTop = mapY(10.0)
  const ppBot = mapY(8.2)
  const moTop = mapY(4.4)
  const moBot = mapY(3.1)

  // Volumetric flask SVG geometry
  const markY = 104
  const meniscusY = markY + vol.meniscusOffsetPx
  const eyeX = 290
  const eyeRad = (vol.eyeAngleDeg * Math.PI) / 180
  const eyeDx = 96
  const eyeY = markY - Math.tan(eyeRad) * eyeDx
  const rayColor = vol.bias === 'none' ? 'var(--slab-ok)' : vol.bias === 'high' ? 'var(--slab-warn)' : 'var(--slab-bad)'

  return (
    <div className="slab">
      <div className="slab-head">
        <strong>酸碱中和滴定与容量瓶配制误差实验室</strong>
        <small>{subMode === 'titration' ? 'V₀ = 20.00 mL · c₀ = c(标准) = 0.10 mol/L' : 'c = n / V · 视线与液面误差可视化'}</small>
      </div>

      <div className="slab-presets" role="tablist" aria-label="子实验切换">
        <button
          type="button"
          className="slab-chip"
          aria-pressed={subMode === 'titration'}
          onClick={() => setSubMode('titration')}
        >
          中和滴定曲线与误差
        </button>
        <button
          type="button"
          className="slab-chip"
          aria-pressed={subMode === 'volumetric'}
          onClick={() => setSubMode('volumetric')}
        >
          容量瓶定容误差
        </button>
      </div>

      {subMode === 'titration' ? (
        <>
          <PredictBar
            question="用 0.10 mol/L NaOH 溶液滴定 20.00 mL 0.10 mol/L CH₃COOH 时，等当点 pH 和宜选指示剂分别是？"
            options={['pH = 7.0，任意指示剂', 'pH ≈ 8.72，酚酞', 'pH ≈ 5.28，甲基橙']}
            correctIndex={1}
            explanation="强碱滴弱酸在等当点生成 CH₃COONa，水解显碱性（pH ≈ 8.72），恰好落在酚酞变色范围（8.2–10.0）内，若选甲基橙会提前变色导致误差极大。"
          />

          <div className="slab-presets">
            {TITRATION_SYSTEMS.map(s => (
              <button
                key={s.id}
                type="button"
                className="slab-chip"
                aria-pressed={system === s.id}
                onClick={() => setSystem(s.id)}
              >
                {s.short}
              </button>
            ))}
          </div>

          <div className="slab-actions">
            {TITRATION_ERROR_BTNS.map(b => (
              <button
                key={b.id}
                type="button"
                className={'slab-btn' + (errId === b.id ? ' primary' : '')}
                onClick={() => setErrId(b.id)}
              >
                {b.label}
              </button>
            ))}
          </div>

          <div className="slab-canvas">
            <svg viewBox={`0 0 ${W} ${H}`} aria-label="酸碱中和滴定 pH-V 曲线">
              {/* Indicator bands */}
              <rect
                x={PAD_L}
                y={ppTop}
                width={plotW}
                height={ppBot - ppTop}
                fill="var(--slab-curve-b)"
                fillOpacity="0.16"
              />
              <text x={PAD_L + 6} y={ppTop + 11} fill="var(--slab-curve-b)" fontSize="10">
                酚酞 8.2–10.0
              </text>

              <rect
                x={PAD_L}
                y={moTop}
                width={plotW}
                height={moBot - moTop}
                fill="var(--slab-warn)"
                fillOpacity="0.18"
              />
              <text x={PAD_L + 6} y={moTop + 11} fill="var(--slab-warn)" fontSize="10">
                甲基橙 3.1–4.4
              </text>

              {/* Grid lines */}
              {[0, 2, 4, 6, 7, 8, 10, 12, 14].map(ph => (
                <g key={ph}>
                  <line
                    x1={PAD_L}
                    y1={mapY(ph)}
                    x2={W - PAD_R}
                    y2={mapY(ph)}
                    stroke={ph === 7 ? 'var(--slab-axis)' : 'var(--slab-grid)'}
                    strokeWidth={ph === 7 ? 1 : 0.8}
                    strokeDasharray={ph === 7 ? '4 3' : undefined}
                  />
                  <text x={PAD_L - 8} y={mapY(ph) + 3.5} textAnchor="end" fill="var(--slab-muted)" fontSize="10">
                    {ph}
                  </text>
                </g>
              ))}
              {[0, 10, 20, 30, 40].map(v => (
                <g key={v}>
                  <line
                    x1={mapX(v)}
                    y1={PAD_T}
                    x2={mapX(v)}
                    y2={H - PAD_B}
                    stroke={v === 20 ? 'var(--slab-ok)' : 'var(--slab-grid)'}
                    strokeWidth={v === 20 ? 1 : 0.8}
                    strokeDasharray={v === 20 ? '4 3' : undefined}
                  />
                  <text x={mapX(v)} y={H - PAD_B + 15} textAnchor="middle" fill="var(--slab-muted)" fontSize="10">
                    {v}
                  </text>
                </g>
              ))}

              {/* Axes */}
              <line x1={PAD_L} y1={PAD_T} x2={PAD_L} y2={H - PAD_B} stroke="var(--slab-axis)" strokeWidth="1.4" />
              <line x1={PAD_L} y1={H - PAD_B} x2={W - PAD_R} y2={H - PAD_B} stroke="var(--slab-axis)" strokeWidth="1.4" />
              <text x={W - PAD_R} y={H - 8} textAnchor="end" fill="var(--slab-muted)" fontSize="11">
                加入标准液体积 V / mL
              </text>
              <text x={14} y={PAD_T + 8} fill="var(--slab-muted)" fontSize="11">
                pH
              </text>

              {/* Curve */}
              <path d={curvePath} fill="none" stroke="var(--slab-curve-a)" strokeWidth="2.6" />

              {/* Equivalence point */}
              <circle cx={mapX(tit.eqVolMl)} cy={mapY(tit.eqPH)} r="4.5" fill="var(--slab-ok)" stroke="var(--slab-canvas)" strokeWidth="1.5" />
              <text
                x={mapX(tit.eqVolMl) + 8}
                y={mapY(tit.eqPH) + (system === 'weak-base' ? 14 : -8)}
                fill="var(--slab-ok)"
                fontSize="10.5"
              >
                等当点 ({tit.eqVolMl.toFixed(1)}, {tit.eqPH.toFixed(2)})
              </text>

              {/* Current point */}
              <line
                x1={mapX(vAddMl)}
                y1={mapY(tit.currentPH)}
                x2={mapX(vAddMl)}
                y2={H - PAD_B}
                stroke="var(--slab-accent)"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <circle cx={mapX(vAddMl)} cy={mapY(tit.currentPH)} r="6" fill="var(--slab-accent)" stroke="var(--slab-canvas)" strokeWidth="2" />
            </svg>
          </div>

          <div className="slab-controls">
            <label className="slab-ctrl">
              <div className="slab-ctrl-row">
                <span>滴加标准液体积 V</span>
                <b>{vAddMl.toFixed(2)} mL</b>
              </div>
              <input
                type="range"
                min={0}
                max={40}
                step={0.1}
                value={vAddMl}
                onChange={e => setVAddMl(Number(e.target.value))}
              />
            </label>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">当前 pH<strong>{tit.currentPH.toFixed(2)}</strong></div>
            <div className="slab-metric">等当点 pH<strong>{tit.eqPH.toFixed(2)}</strong></div>
            <div className="slab-metric">
              推荐指示剂
              <strong>{tit.indicator === 'phenolphthalein' ? '酚酞' : tit.indicator === 'methyl-orange' ? '甲基橙' : '酚酞 / 甲基橙'}</strong>
            </div>
            <div className="slab-metric">
              操作误差诊断
              <strong style={{ color: tit.errBias === 'none' ? 'var(--slab-ok)' : tit.errBias === 'high' ? 'var(--slab-warn)' : 'var(--slab-bad)' }}>
                {biasText(tit.errBias)}
              </strong>
            </div>
          </div>

          <div className="slab-formula">
            <Formula value={`c_{\\text{待测}} = \\frac{c_{\\text{标}} \\cdot V_{\\text{标}}}{V_{\\text{待测}}},\\qquad V_{\\text{eq}} = ${tit.eqVolMl.toFixed(2)}\\ \\mathrm{mL}`} />
          </div>
          <p className="slab-note"><strong>{tit.indicatorText}</strong> {tit.errTitle}：{tit.errReason}</p>
        </>
      ) : (
        <>
          <PredictBar
            question="使用容量瓶定容时，若仰视刻度线使视线向上穿过刻度线，最终配得溶液浓度如何变化？"
            options={['偏高', '偏低', '无影响']}
            correctIndex={1}
            explanation="记住“俯高仰低”：定容时仰视刻度线，实际凹液面已高过刻度线，溶液体积 V 偏大，由 c = n/V 可知浓度偏低。"
          />

          <div className="slab-presets">
            {VOL_SPECS.map(spec => (
              <button
                key={spec}
                type="button"
                className="slab-chip"
                aria-pressed={V0Ml === spec}
                onClick={() => setV0Ml(spec)}
              >
                {spec} mL 容量瓶
              </button>
            ))}
          </div>

          <div className="slab-actions">
            {VOLUMETRIC_OP_BTNS.map(b => (
              <button
                key={b.id}
                type="button"
                className={'slab-btn' + (op === b.id ? ' primary' : '')}
                onClick={() => setOp(b.id)}
              >
                {b.label}
              </button>
            ))}
          </div>

          <div className="slab-canvas">
            <svg viewBox="0 0 520 240" aria-label="容量瓶瓶颈刻度线与视线角度示意图">
              {/* Flask body */}
              <path
                d="M174 52 L174 146 C140 162, 126 192, 134 218 L254 218 C262 192, 248 162, 214 146 L214 52 Z"
                fill="none"
                stroke="var(--slab-axis)"
                strokeWidth="2.2"
              />
              {/* Stopper */}
              <rect x="176" y="34" width="36" height="18" rx="4" fill="var(--slab-bg-2)" stroke="var(--slab-axis)" strokeWidth="1.6" />
              {/* Liquid fill inside flask */}
              <path
                d={`M175 ${meniscusY - 3} Q194 ${meniscusY + 6} 213 ${meniscusY - 3} L213 146 C246 162, 260 192, 252 216 L136 216 C128 192, 142 162, 175 146 Z`}
                fill="var(--slab-accent)"
                fillOpacity="0.28"
              />
              {/* Meniscus highlight curve */}
              <path
                d={`M175 ${meniscusY - 3} Q194 ${meniscusY + 6} 213 ${meniscusY - 3}`}
                fill="none"
                stroke="var(--slab-accent)"
                strokeWidth="2.4"
              />
              {/* Calibration mark line */}
              <line x1="164" y1={markY} x2="224" y2={markY} stroke="var(--slab-ok)" strokeWidth="2.2" />
              <text x="156" y={markY + 4} textAnchor="end" fill="var(--slab-ok)" fontSize="11">
                刻度线 {V0Ml} mL
              </text>

              {/* Horizontal reference line */}
              <line x1="224" y1={markY} x2="340" y2={markY} stroke="var(--slab-grid)" strokeWidth="1.2" strokeDasharray="4 4" />

              {/* Sightline ray */}
              <line
                x1={eyeX}
                y1={eyeY}
                x2="194"
                y2={meniscusY + 2}
                stroke={rayColor}
                strokeWidth="2"
                strokeDasharray="6 4"
              />
              {/* Eye icon */}
              <g transform={`translate(${eyeX}, ${eyeY})`}>
                <path d="M-14 0 Q0 -9 14 0 Q0 9 -14 0 Z" fill="var(--slab-canvas)" stroke={rayColor} strokeWidth="2" />
                <circle cx="-2" cy="0" r="3.2" fill={rayColor} />
                <text x="20" y="4" fill="var(--slab-text)" fontSize="11">
                  {vol.eyeAngleDeg > 0 ? '俯视' : vol.eyeAngleDeg < 0 ? '仰视' : '平视'} ({Math.abs(vol.eyeAngleDeg)}°)
                </text>
              </g>

              {/* Volume comparison bar on right */}
              <rect x="378" y="64" width="120" height="126" rx="10" fill="var(--slab-bg-2)" stroke="var(--slab-border)" />
              <text x="438" y="86" textAnchor="middle" fill="var(--slab-muted)" fontSize="11">结果对比</text>
              <text x="438" y="114" textAnchor="middle" fill="var(--slab-text)" fontSize="13" fontWeight="600">
                V实际 = {vol.vActualMl.toFixed(1)} mL
              </text>
              <text x="438" y="138" textAnchor="middle" fill="var(--slab-text)" fontSize="13" fontWeight="600">
                n实际 = {(vol.nActual * 1000).toFixed(2)} mmol
              </text>
              <text
                x="438"
                y="168"
                textAnchor="middle"
                fill={rayColor}
                fontSize="14"
                fontWeight="700"
              >
                {vol.relErrorPct > 0 ? `+${vol.relErrorPct.toFixed(2)}%` : `${vol.relErrorPct.toFixed(2)}%`} ({biasText(vol.bias)})
              </text>
            </svg>
          </div>

          <div className="slab-controls">
            <label className="slab-ctrl">
              <div className="slab-ctrl-row">
                <span>目标浓度 c₀</span>
                <b>{c0.toFixed(2)} mol/L</b>
              </div>
              <input
                type="range"
                min={0.05}
                max={1.0}
                step={0.05}
                value={c0}
                onChange={e => setC0(Number(e.target.value))}
              />
            </label>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">实际溶质 n<strong>{(vol.nActual * 1000).toFixed(2)} mmol</strong></div>
            <div className="slab-metric">实际体积 V<strong>{vol.vActualMl.toFixed(2)} mL</strong></div>
            <div className="slab-metric">实际浓度 c<strong>{vol.cActual.toFixed(4)} mol/L</strong></div>
            <div className="slab-metric">
              相对误差
              <strong style={{ color: rayColor }}>
                {vol.relErrorPct > 0 ? `+${vol.relErrorPct.toFixed(2)}%` : `${vol.relErrorPct.toFixed(2)}%`}
              </strong>
            </div>
          </div>

          <div className="slab-formula">
            <Formula value={`c_{\\text{实}} = \\frac{n_{\\text{实}}}{V_{\\text{实}}} = \\frac{${(vol.nActual * 1000).toFixed(2)}\\ \\mathrm{mmol}}{${vol.vActualMl.toFixed(2)}\\ \\mathrm{mL}} = ${vol.cActual.toFixed(4)}\\ \\mathrm{mol/L}`} />
          </div>
          <p className="slab-note"><strong>{vol.opLabel}：</strong>{vol.reason}</p>
        </>
      )}
    </div>
  )
}
