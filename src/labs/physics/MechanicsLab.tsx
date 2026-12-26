import { useEffect, useMemo, useState } from 'react'
import { Formula } from '../../ui'
import type { LabComponentProps } from '../registry'
import { PredictBar } from '../PredictBar'
import {
  simulateHooke,
  simulateNewton2,
  simulatePendulum,
  type FrictionOffset,
  type MechanicsExp,
} from './mechanicsLabEngine'
import '../lab-shell.css'

function parseExp(value: unknown): MechanicsExp {
  if (value === 'hooke' || value === 'pendulum' || value === 'newton2') return value
  return 'newton2'
}

function parseFriction(value: unknown): FrictionOffset {
  if (value === 'under' || value === 'balanced' || value === 'over') return value
  return 'balanced'
}

const FRICTION_LABEL: Record<FrictionOffset, string> = {
  under: '补偿不足',
  balanced: '恰好平衡',
  over: '补偿过度',
}

function buildSpringPath(x: number, yTop: number, length: number, coils = 11, halfW = 12): string {
  const lead = 12
  const body = Math.max(24, length - 2 * lead)
  const step = body / (coils * 2)
  const parts: string[] = [`M${x},${yTop.toFixed(1)}`, `L${x},${(yTop + lead).toFixed(1)}`]
  for (let i = 0; i < coils * 2; i++) {
    const cy = yTop + lead + step * (i + 0.5)
    const cx = i % 2 === 0 ? x - halfW : x + halfW
    parts.push(`L${cx.toFixed(1)},${cy.toFixed(1)}`)
  }
  parts.push(`L${x},${(yTop + lead + body).toFixed(1)}`)
  parts.push(`L${x},${(yTop + length).toFixed(1)}`)
  return parts.join(' ')
}

export default function MechanicsLab({ lessonId, mode, preset, onSnapshot }: LabComponentProps) {
  const [exp, setExp] = useState<MechanicsExp>(() => parseExp(preset?.exp))

  // Newton 2nd law states
  const [cartM, setCartM] = useState(typeof preset?.M === 'number' ? preset.M : 0.6)
  const [hookM, setHookM] = useState(typeof preset?.m === 'number' ? preset.m : 0.15)
  const [frictionOffset, setFrictionOffset] = useState<FrictionOffset>(() => parseFriction(preset?.frictionOffset))

  // Hooke's law states
  const [springK, setSpringK] = useState(typeof preset?.k === 'number' ? preset.k : 50)
  const [springL0, setSpringL0] = useState(typeof preset?.l0 === 'number' ? preset.l0 : 15)
  const [springM, setSpringM] = useState(typeof preset?.springM === 'number' ? preset.springM : 0.5)

  // Pendulum states
  const [lCm, setLCm] = useState(typeof preset?.lCm === 'number' ? preset.lCm : 80)
  const [dCm, setDCm] = useState(typeof preset?.dCm === 'number' ? preset.dCm : 2.4)
  const [forgotRadius, setForgotRadius] = useState(Boolean(preset?.forgotRadius))

  const n2 = useMemo(
    () => simulateNewton2({ M: cartM, m: hookM, frictionOffset }),
    [cartM, hookM, frictionOffset],
  )
  const hooke = useMemo(
    () => simulateHooke({ k: springK, l0: springL0, m: springM }),
    [springK, springL0, springM],
  )
  const pend = useMemo(
    () => simulatePendulum({ lCm, dCm, forgotRadius }),
    [lCm, dCm, forgotRadius],
  )

  useEffect(() => {
    if (exp === 'newton2') {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          exp,
          M: cartM,
          m: hookM,
          frictionOffset,
          aIdeal: Number(n2.aIdeal.toFixed(2)),
          aActual: Number(n2.aActual.toFixed(2)),
          relErrorPct: Number(n2.relErrorPct.toFixed(1)),
        },
        summary: `牛顿第二定律实验：M=${cartM.toFixed(2)} kg，m=${hookM.toFixed(2)} kg，摩擦${FRICTION_LABEL[frictionOffset]}，理想 a=${n2.aIdeal.toFixed(2)} m/s²，实测 a=${n2.aActual.toFixed(2)} m/s²，误差 ${n2.relErrorPct.toFixed(1)}%。`,
      })
    } else if (exp === 'hooke') {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          exp,
          k: springK,
          l0: springL0,
          m: springM,
          F: Number(hooke.F.toFixed(2)),
          dxCm: Number(hooke.dxCm.toFixed(2)),
          totalLenCm: Number(hooke.totalLenCm.toFixed(2)),
        },
        summary: `胡克定律实验：k=${springK} N/m，原长 l₀=${springL0.toFixed(1)} cm，m=${springM.toFixed(2)} kg，弹力 F=${hooke.F.toFixed(2)} N，伸长 Δx=${hooke.dxCm.toFixed(2)} cm，总长 L=${hooke.totalLenCm.toFixed(2)} cm。`,
      })
    } else {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          exp,
          lCm,
          dCm,
          forgotRadius: forgotRadius ? 'yes' : 'no',
          T: Number(pend.T.toFixed(3)),
          gByFormula: Number(pend.gByFormula.toFixed(2)),
          gBySlope: Number(pend.gBySlope.toFixed(2)),
          xInterceptCm: Number(pend.xInterceptCm.toFixed(2)),
        },
        summary: `单摆测 g 实验：摆线长 l=${lCm} cm，球径 d=${dCm.toFixed(1)} cm，${forgotRadius ? '漏加半径' : '已加半径'}，公式法 g=${pend.gByFormula.toFixed(2)} m/s²，斜率法 g=${pend.gBySlope.toFixed(2)} m/s²，横截距 ${pend.xInterceptCm.toFixed(1)} cm。`,
      })
    }
  }, [exp, cartM, hookM, frictionOffset, n2, springK, springL0, springM, hooke, lCm, dCm, forgotRadius, pend, lessonId, mode, onSnapshot])

  return (
    <div className="slab">
      <div className="slab-head">
        <strong>力学三大经典实验与误差实验室</strong>
        <small>g = 9.8 m/s² · 对比理想模型与系统误差</small>
      </div>

      <div className="slab-presets" role="tablist" aria-label="力学实验子模式">
        <button type="button" className="slab-chip" role="tab" aria-selected={exp === 'newton2'} aria-pressed={exp === 'newton2'} onClick={() => setExp('newton2')}>
          牛顿第二定律 (a–F)
        </button>
        <button type="button" className="slab-chip" role="tab" aria-selected={exp === 'hooke'} aria-pressed={exp === 'hooke'} onClick={() => setExp('hooke')}>
          胡克定律 (F–L)
        </button>
        <button type="button" className="slab-chip" role="tab" aria-selected={exp === 'pendulum'} aria-pressed={exp === 'pendulum'} onClick={() => setExp('pendulum')}>
          单摆测 g (T²–l)
        </button>
      </div>

      {exp === 'newton2' && (
        <>
          <PredictBar
            question="用钩码重力 mg 近似拉动小车（质量 M）时，若钩码质量 m 越来越大，a–F 图像会怎样？"
            options={['始终沿直线上升', '末端向 F 轴方向下弯', '末端向 a 轴方向上翘']}
            correctIndex={1}
            explanation="真实加速度 a = mg/(M+m) = F/(M+m)。随着 m 增大，分母 M+m 变大，图像斜率逐渐减小，因此末端向 F 轴下弯。"
          />

          <Newton2Canvas n2={n2} cartM={cartM} hookM={hookM} frictionOffset={frictionOffset} />

          <div className="slab-actions" role="group" aria-label="平衡摩擦力状态">
            {(['under', 'balanced', 'over'] as FrictionOffset[]).map(opt => (
              <button
                key={opt}
                type="button"
                className="slab-chip"
                aria-pressed={frictionOffset === opt}
                onClick={() => setFrictionOffset(opt)}
              >
                {FRICTION_LABEL[opt]}
              </button>
            ))}
          </div>

          <div className="slab-controls">
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>小车质量 M</span><b>{cartM.toFixed(2)} kg</b></span>
              <input type="range" min={0.2} max={2.0} step={0.05} value={cartM} onChange={e => setCartM(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>钩码质量 m</span><b>{hookM.toFixed(2)} kg</b></span>
              <input type="range" min={0.02} max={0.5} step={0.01} value={hookM} onChange={e => setHookM(Number(e.target.value))} />
            </label>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">理想加速度 aᵢ<strong>{n2.aIdeal.toFixed(2)} m/s²</strong></div>
            <div className="slab-metric">实测加速度 a<strong>{n2.aActual.toFixed(2)} m/s²</strong></div>
            <div className="slab-metric">系统相对误差<strong>{n2.relErrorPct.toFixed(1)}%</strong></div>
            <div className="slab-metric">截距偏移 Δa₀<strong>{n2.deltaA0 > 0 ? '+' : ''}{n2.deltaA0.toFixed(1)} m/s²</strong></div>
          </div>

          <div className="slab-formula">
            <Formula value={`a_{\\text{实际}} = \\frac{mg}{M+m} + \\Delta a_0,\\quad \\text{相对误差}=\\frac{m}{M+m}=${n2.relErrorPct.toFixed(1)}\\%`} />
          </div>
        </>
      )}

      {exp === 'hooke' && (
        <>
          <PredictBar
            question="在 F–L（弹力–弹簧总长）图像中，横轴截距和直线斜率分别代表什么物理量？"
            options={['截距是伸长量，斜率是 1/k', '截距是原长 l₀，斜率是劲度系数 k', '截距是重力，斜率是原长 l₀']}
            correctIndex={1}
            explanation="由 F = k(L - l₀) = kL - kl₀ 可知，当 F = 0 时 L = l₀（横轴截距即原长），而直线斜率 ΔF/ΔL = k。"
          />

          <HookeCanvas hooke={hooke} springL0={springL0} springM={springM} />

          <div className="slab-controls">
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>劲度系数 k</span><b>{springK} N/m</b></span>
              <input type="range" min={20} max={120} step={2} value={springK} onChange={e => setSpringK(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>弹簧原长 l₀</span><b>{springL0.toFixed(1)} cm</b></span>
              <input type="range" min={10} max={25} step={0.5} value={springL0} onChange={e => setSpringL0(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>悬挂质量 m</span><b>{springM.toFixed(2)} kg</b></span>
              <input type="range" min={0.1} max={1.2} step={0.05} value={springM} onChange={e => setSpringM(Number(e.target.value))} />
            </label>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">弹簧弹力 F<strong>{hooke.F.toFixed(2)} N</strong></div>
            <div className="slab-metric">伸长量 Δx<strong>{hooke.dxCm.toFixed(2)} cm</strong></div>
            <div className="slab-metric">当前总长 L<strong>{hooke.totalLenCm.toFixed(2)} cm</strong></div>
            <div className="slab-metric">直线斜率 k<strong>{springK} N/m</strong></div>
          </div>

          <div className="slab-formula">
            <Formula value={`F = k(L - l_0) = ${springK}\\times(${hooke.totalLenCm.toFixed(1)} - ${springL0.toFixed(1)})\\times 10^{-2} = ${hooke.F.toFixed(2)}\\,\\text{N}`} />
          </div>
        </>
      )}

      {exp === 'pendulum' && (
        <>
          <PredictBar
            question="如果测摆长时漏加了摆球半径 d/2，用 T²–l 图像斜率法求出的重力加速度 g 会怎样？"
            options={['明显偏小', '明显偏大', '依然准确']}
            correctIndex={2}
            explanation="T² = (4π²/g)·(l + d/2)，漏加 d/2 仅让直线向左平移（横截距为 -d/2），直线斜率 4π²/g 保持不变，故斜率法不受影响。"
          />

          <PendulumCanvas pend={pend} lCm={lCm} dCm={dCm} forgotRadius={forgotRadius} />

          <div className="slab-actions">
            <button
              type="button"
              className="slab-chip"
              aria-pressed={forgotRadius}
              onClick={() => setForgotRadius(v => !v)}
            >
              {forgotRadius ? '已开启：漏加摆球半径误差' : '开启：模拟漏加摆球半径'}
            </button>
          </div>

          <div className="slab-controls">
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>摆线长度 l</span><b>{lCm} cm</b></span>
              <input type="range" min={40} max={120} step={2} value={lCm} onChange={e => setLCm(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>摆球直径 d</span><b>{dCm.toFixed(1)} cm</b></span>
              <input type="range" min={1.0} max={4.0} step={0.2} value={dCm} onChange={e => setDCm(Number(e.target.value))} />
            </label>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">周期 T<strong>{pend.T.toFixed(3)} s</strong></div>
            <div className="slab-metric">公式法 g<strong>{pend.gByFormula.toFixed(2)} m/s²</strong></div>
            <div className="slab-metric">斜率法 g<strong>{pend.gBySlope.toFixed(2)} m/s²</strong></div>
            <div className="slab-metric">T²–l 横截距<strong>{pend.xInterceptCm.toFixed(1)} cm</strong></div>
          </div>

          <div className="slab-formula">
            <Formula value={`T^2 = \\frac{4\\pi^2}{g}\\left(l + \\frac{d}{2}\\right),\\quad g_{\\text{公式}}=${pend.gByFormula.toFixed(2)},\\quad g_{\\text{斜率}}=${pend.gBySlope.toFixed(2)}\\,\\text{m/s}^2`} />
          </div>
        </>
      )}
    </div>
  )
}

function Newton2Canvas({
  n2,
  cartM,
  hookM,
  frictionOffset,
}: {
  n2: ReturnType<typeof simulateNewton2>
  cartM: number
  hookM: number
  frictionOffset: FrictionOffset
}) {
  const W = 540
  const H = 260
  const padL = 56
  const padR = 26
  const padT = 36
  const padB = 42
  const plotW = W - padL - padR
  const plotH = H - padT - padB

  const maxF = 5.2
  const maxAIdeal = Math.max(...n2.points.map(p => p.aIdeal), 1)
  const maxAActual = Math.max(...n2.points.map(p => p.aActual), 1)
  const maxA = Math.max(4, Math.ceil(Math.max(maxAIdeal, maxAActual) * 1.15))

  const mapX = (f: number) => padL + (f / maxF) * plotW
  const mapY = (a: number) => H - padB - (a / maxA) * plotH

  const idealPath = n2.points.map((p, i) => `${i === 0 ? 'M' : 'L'}${mapX(p.F).toFixed(1)},${mapY(p.aIdeal).toFixed(1)}`).join(' ')
  const actualPath = n2.points.map((p, i) => `${i === 0 ? 'M' : 'L'}${mapX(p.F).toFixed(1)},${mapY(p.aActual).toFixed(1)}`).join(' ')

  const curF = hookM * n2.g
  const cx = mapX(curF)
  const cyIdeal = mapY(n2.aIdeal)
  const cyActual = mapY(n2.aActual)
  const xTicks = [0, 1, 2, 3, 4, 5]
  const yStep = maxA > 12 ? 4 : maxA > 6 ? 2 : 1
  const yTicks: number[] = []
  for (let y = 0; y <= maxA; y += yStep) yTicks.push(y)

  const interceptText =
    frictionOffset === 'under'
      ? '横轴截距：未拉动需先克服摩擦（补偿不足）'
      : frictionOffset === 'over'
        ? '纵轴截距：F=0 已有加速度（补偿过度）'
        : '过原点：摩擦力恰好平衡'

  const endPt = n2.points[n2.points.length - 1]
  const bendRatio = endPt.aIdeal > 0 ? ((endPt.aIdeal - endPt.aActual) / endPt.aIdeal) * 100 : 0

  return (
    <div className="slab-canvas">
      <svg viewBox={`0 0 ${W} ${H}`} aria-label="牛顿第二定律 a-F 对比图">
        {/* Legend */}
        <line x1={padL} y1={16} x2={padL + 20} y2={16} stroke="var(--slab-curve-a)" strokeWidth="2" strokeDasharray="5 4" />
        <text x={padL + 26} y={20} fill="var(--slab-muted)" fontSize="11">理想 F/M</text>
        <line x1={padL + 96} y1={16} x2={padL + 116} y2={16} stroke="var(--slab-curve-b)" strokeWidth="2.4" />
        <text x={padL + 122} y={20} fill="var(--slab-muted)" fontSize="11">实测 mg/(M+m)+Δa₀</text>
        <text x={W - padR} y={20} textAnchor="end" fill="var(--slab-accent)" fontSize="11">{interceptText}</text>

        {/* Grid */}
        {xTicks.map(t => (
          <g key={`x-${t}`}>
            <line x1={mapX(t)} y1={padT} x2={mapX(t)} y2={H - padB} stroke="var(--slab-grid)" strokeWidth="1" />
            <text x={mapX(t)} y={H - padB + 15} textAnchor="middle" fill="var(--slab-muted)" fontSize="10">{t}</text>
          </g>
        ))}
        {yTicks.map(t => (
          <g key={`y-${t}`}>
            <line x1={padL} y1={mapY(t)} x2={W - padR} y2={mapY(t)} stroke="var(--slab-grid)" strokeWidth="1" />
            <text x={padL - 8} y={mapY(t) + 3} textAnchor="end" fill="var(--slab-muted)" fontSize="10">{t}</text>
          </g>
        ))}

        {/* Axes */}
        <line x1={padL} y1={H - padB} x2={W - padR + 8} y2={H - padB} stroke="var(--slab-axis)" strokeWidth="1.5" />
        <line x1={padL} y1={H - padB} x2={padL} y2={padT - 8} stroke="var(--slab-axis)" strokeWidth="1.5" />
        <text x={W - padR} y={H - 10} textAnchor="end" fill="var(--slab-text)" fontSize="11">钩码重力 F = mg / N</text>
        <text x={padL - 10} y={padT - 12} textAnchor="start" fill="var(--slab-text)" fontSize="11">a / (m·s⁻²)</text>

        {/* Curves */}
        <path d={idealPath} fill="none" stroke="var(--slab-curve-a)" strokeWidth="2" strokeDasharray="6 4" />
        <path d={actualPath} fill="none" stroke="var(--slab-curve-b)" strokeWidth="2.5" />

        {/* Current vertical gap */}
        <line x1={cx} y1={cyIdeal} x2={cx} y2={cyActual} stroke="var(--slab-bad)" strokeWidth="1.5" strokeDasharray="3 2" />
        <circle cx={cx} cy={cyIdeal} r="4" fill="var(--slab-curve-a)" />
        <circle cx={cx} cy={cyActual} r="5" fill="var(--slab-curve-b)" />

        {/* Callout for bend / current point */}
        <text
          x={Math.min(W - padR - 4, cx + 10)}
          y={Math.max(padT + 14, cyActual - 8)}
          fill="var(--slab-text)"
          fontSize="10.5"
        >
          ({curF.toFixed(1)}, {n2.aActual.toFixed(2)})
        </text>
        {bendRatio > 10 && (
          <text
            x={mapX(endPt.F) - 8}
            y={Math.min(H - padB - 10, mapY(endPt.aActual) + 16)}
            textAnchor="end"
            fill="var(--slab-warn)"
            fontSize="10.5"
          >
            m/M={((0.5) / cartM).toFixed(2)} 末端明显下弯
          </text>
        )}
      </svg>
    </div>
  )
}

function HookeCanvas({
  hooke,
  springL0,
  springM,
}: {
  hooke: ReturnType<typeof simulateHooke>
  springL0: number
  springM: number
}) {
  const W = 540
  const H = 250

  // Left: Dynamic Spring Schematic
  const sx = 92
  const ceilingY = 28
  const pxPerCm = 2.6
  const l0Px = Math.min(100, springL0 * pxPerCm)
  const totalPx = Math.min(176, hooke.totalLenCm * pxPerCm)
  const springPath = buildSpringPath(sx, ceilingY, totalPx, 11, 12)
  const blockH = 26
  const blockW = 36

  // Right: F-L plot
  const padL = 228
  const padR = 24
  const padT = 36
  const padB = 42
  const plotW = W - padL - padR
  const plotH = H - padT - padB

  const maxL = Math.max(45, Math.ceil(Math.max(hooke.points[hooke.points.length - 1].L, hooke.totalLenCm) / 10) * 10 + 5)
  const maxF = Math.max(12, Math.ceil(hooke.points[hooke.points.length - 1].F / 4) * 4)

  const mapX = (l: number) => padL + (l / maxL) * plotW
  const mapY = (f: number) => H - padB - (f / maxF) * plotH
  const linePath = hooke.points.map((p, i) => `${i === 0 ? 'M' : 'L'}${mapX(p.L).toFixed(1)},${mapY(p.F).toFixed(1)}`).join(' ')

  const curX = mapX(hooke.totalLenCm)
  const curY = mapY(hooke.F)
  const l0X = mapX(springL0)
  const xTicks: number[] = []
  for (let l = 0; l <= maxL; l += 10) xTicks.push(l)
  const yTicks: number[] = []
  for (let f = 0; f <= maxF; f += 4) yTicks.push(f)

  return (
    <div className="slab-canvas">
      <svg viewBox={`0 0 ${W} ${H}`} aria-label="胡克定律弹簧伸长与 F-L 直线图">
        {/* Divider */}
        <line x1={182} y1={14} x2={182} y2={H - 14} stroke="var(--slab-grid)" strokeWidth="1" />

        {/* Ceiling */}
        <line x1={48} y1={ceilingY} x2={136} y2={ceilingY} stroke="var(--slab-axis)" strokeWidth="2.5" />
        {[56, 72, 88, 104, 120].map(hx => (
          <line key={hx} x1={hx} y1={ceilingY} x2={hx + 8} y2={ceilingY - 8} stroke="var(--slab-axis)" strokeWidth="1.2" />
        ))}

        {/* Natural length dashed reference */}
        <line x1={46} y1={ceilingY + l0Px} x2={146} y2={ceilingY + l0Px} stroke="var(--slab-muted)" strokeWidth="1" strokeDasharray="4 3" />
        <text x={44} y={ceilingY + l0Px + 3} textAnchor="end" fill="var(--slab-muted)" fontSize="10">l₀</text>

        {/* Spring */}
        <path d={springPath} fill="none" stroke="var(--slab-curve-a)" strokeWidth="2.1" strokeLinejoin="round" />

        {/* Mass block */}
        <rect
          x={sx - blockW / 2}
          y={ceilingY + totalPx}
          width={blockW}
          height={blockH}
          rx="4"
          fill="var(--slab-accent-soft)"
          stroke="var(--slab-accent)"
          strokeWidth="1.8"
        />
        <text x={sx} y={ceilingY + totalPx + 17} textAnchor="middle" fill="var(--slab-text)" fontSize="10.5" fontWeight="600">
          {springM.toFixed(2)}kg
        </text>

        {/* dx dimension bracket */}
        <line x1={134} y1={ceilingY + l0Px} x2={134} y2={ceilingY + totalPx} stroke="var(--slab-curve-b)" strokeWidth="2" />
        <line x1={128} y1={ceilingY + totalPx} x2={140} y2={ceilingY + totalPx} stroke="var(--slab-curve-b)" strokeWidth="1.5" />
        <text x={142} y={ceilingY + (l0Px + totalPx) / 2 + 4} fill="var(--slab-curve-b)" fontSize="10">
          Δx
        </text>

        <text x={sx} y={H - 12} textAnchor="middle" fill="var(--slab-muted)" fontSize="10.5">
          L = {hooke.totalLenCm.toFixed(1)} cm
        </text>

        {/* Right F-L Graph */}
        <text x={padL} y={20} fill="var(--slab-muted)" fontSize="11">斜率 = 劲度系数 k · 横截距 = 原长 l₀</text>
        {xTicks.map(t => (
          <g key={`hx-${t}`}>
            <line x1={mapX(t)} y1={padT} x2={mapX(t)} y2={H - padB} stroke="var(--slab-grid)" strokeWidth="1" />
            <text x={mapX(t)} y={H - padB + 15} textAnchor="middle" fill="var(--slab-muted)" fontSize="10">{t}</text>
          </g>
        ))}
        {yTicks.map(t => (
          <g key={`hy-${t}`}>
            <line x1={padL} y1={mapY(t)} x2={W - padR} y2={mapY(t)} stroke="var(--slab-grid)" strokeWidth="1" />
            <text x={padL - 8} y={mapY(t) + 3} textAnchor="end" fill="var(--slab-muted)" fontSize="10">{t}</text>
          </g>
        ))}

        <line x1={padL} y1={H - padB} x2={W - padR + 6} y2={H - padB} stroke="var(--slab-axis)" strokeWidth="1.5" />
        <line x1={padL} y1={H - padB} x2={padL} y2={padT - 8} stroke="var(--slab-axis)" strokeWidth="1.5" />
        <text x={W - padR} y={H - 10} textAnchor="end" fill="var(--slab-text)" fontSize="11">弹簧总长 L / cm</text>
        <text x={padL - 8} y={padT - 12} textAnchor="start" fill="var(--slab-text)" fontSize="11">F / N</text>

        {/* Line */}
        <path d={linePath} fill="none" stroke="var(--slab-curve-a)" strokeWidth="2.5" />

        {/* Drop lines */}
        <line x1={curX} y1={curY} x2={curX} y2={H - padB} stroke="var(--slab-curve-b)" strokeWidth="1.2" strokeDasharray="4 3" />
        <line x1={padL} y1={curY} x2={curX} y2={curY} stroke="var(--slab-curve-b)" strokeWidth="1.2" strokeDasharray="4 3" />

        {/* Intercept marker */}
        <circle cx={l0X} cy={H - padB} r="4.5" fill="var(--slab-curve-c)" />
        <text x={l0X} y={H - padB - 9} textAnchor="middle" fill="var(--slab-curve-c)" fontSize="10">
          l₀={springL0.toFixed(1)}
        </text>

        {/* Current point */}
        <circle cx={curX} cy={curY} r="5" fill="var(--slab-curve-b)" />
        <text x={Math.min(W - padR - 4, curX + 8)} y={Math.max(padT + 14, curY - 6)} fill="var(--slab-text)" fontSize="10">
          ({hooke.totalLenCm.toFixed(1)}, {hooke.F.toFixed(1)})
        </text>
      </svg>
    </div>
  )
}

function PendulumCanvas({
  pend,
  lCm,
  dCm,
  forgotRadius,
}: {
  pend: ReturnType<typeof simulatePendulum>
  lCm: number
  dCm: number
  forgotRadius: boolean
}) {
  const W = 540
  const H = 260

  // Left schematic
  const px = 82
  const topY = 30
  const strLenPx = 60 + ((lCm - 40) / 80) * 85
  const bobR = 11 + ((dCm - 1) / 3) * 10
  const bobCy = topY + strLenPx + bobR

  // Right T^2 - l graph (x ranges from -10 to 135 so -d/2 intercept is visible)
  const padL = 188
  const padR = 24
  const padT = 36
  const padB = 42
  const plotW = W - padL - padR
  const plotH = H - padT - padB
  const minX = -10
  const maxX = 135
  const maxT2 = Math.max(6, Math.ceil((pend.points[pend.points.length - 1].T2 * 1.12)))

  const mapX = (x: number) => padL + ((x - minX) / (maxX - minX)) * plotW
  const mapY = (y: number) => H - padB - (y / maxT2) * plotH
  const zeroX = mapX(0)

  const xTicks = [0, 30, 60, 90, 120]
  const yTicks: number[] = []
  const yStep = maxT2 > 8 ? 2 : 1
  for (let y = 0; y <= maxT2; y += yStep) yTicks.push(y)

  const intX = mapX(pend.xInterceptCm)
  const lastPt = pend.points[pend.points.length - 1]
  const lineD = `M${intX.toFixed(1)},${mapY(0).toFixed(1)} L${mapX(lastPt.lCm).toFixed(1)},${mapY(lastPt.T2).toFixed(1)}`
  const curX = mapX(lCm)
  const curY = mapY(pend.T2)

  return (
    <div className="slab-canvas">
      <svg viewBox={`0 0 ${W} ${H}`} aria-label="单摆测重力加速度 T平方-l 图像">
        <line x1={154} y1={14} x2={154} y2={H - 14} stroke="var(--slab-grid)" strokeWidth="1" />

        {/* Pendulum schematic */}
        <line x1={44} y1={topY} x2={120} y2={topY} stroke="var(--slab-axis)" strokeWidth="2.5" />
        <line x1={px} y1={topY} x2={px} y2={topY + strLenPx} stroke="var(--slab-curve-a)" strokeWidth="2" />
        <text x={px - 10} y={topY + strLenPx / 2} textAnchor="end" fill="var(--slab-curve-a)" fontSize="10.5">l</text>

        <circle
          cx={px}
          cy={bobCy}
          r={bobR}
          fill="var(--slab-accent-soft)"
          stroke={forgotRadius ? 'var(--slab-bad)' : 'var(--slab-ok)'}
          strokeWidth="2"
        />
        <line
          x1={px}
          y1={topY + strLenPx}
          x2={px}
          y2={bobCy}
          stroke={forgotRadius ? 'var(--slab-bad)' : 'var(--slab-ok)'}
          strokeWidth="2.2"
        />
        <circle cx={px} cy={bobCy} r="2.2" fill={forgotRadius ? 'var(--slab-bad)' : 'var(--slab-ok)'} />
        <text x={px + bobR + 6} y={bobCy - bobR / 2 + 4} fill={forgotRadius ? 'var(--slab-bad)' : 'var(--slab-ok)'} fontSize="10">
          {forgotRadius ? '漏加 d/2' : '已加 d/2'}
        </text>
        <text x={px} y={H - 12} textAnchor="middle" fill="var(--slab-muted)" fontSize="10.5">
          d = {dCm.toFixed(1)} cm
        </text>

        {/* Right T²-l plot */}
        <text x={padL} y={20} fill="var(--slab-muted)" fontSize="11">斜率 k = 4π²/g 不随漏加半径改变</text>
        {xTicks.map(t => (
          <g key={`px-${t}`}>
            <line x1={mapX(t)} y1={padT} x2={mapX(t)} y2={H - padB} stroke="var(--slab-grid)" strokeWidth="1" />
            <text x={mapX(t)} y={H - padB + 15} textAnchor="middle" fill="var(--slab-muted)" fontSize="10">{t}</text>
          </g>
        ))}
        {yTicks.map(t => (
          <g key={`py-${t}`}>
            <line x1={padL} y1={mapY(t)} x2={W - padR} y2={mapY(t)} stroke="var(--slab-grid)" strokeWidth="1" />
            <text x={zeroX - 6} y={mapY(t) + 3} textAnchor="end" fill="var(--slab-muted)" fontSize="9.5">{t > 0 ? t : ''}</text>
          </g>
        ))}

        {/* Axes (y-axis at l=0 so negative intercept is clearly visible) */}
        <line x1={padL} y1={H - padB} x2={W - padR + 6} y2={H - padB} stroke="var(--slab-axis)" strokeWidth="1.5" />
        <line x1={zeroX} y1={H - padB} x2={zeroX} y2={padT - 8} stroke="var(--slab-axis)" strokeWidth="1.5" />
        <text x={W - padR} y={H - 10} textAnchor="end" fill="var(--slab-text)" fontSize="11">摆线长 l / cm</text>
        <text x={zeroX + 6} y={padT - 10} textAnchor="start" fill="var(--slab-text)" fontSize="11">T² / s²</text>

        {/* T^2 - l line extended to negative x-intercept */}
        <path d={lineD} fill="none" stroke="var(--slab-curve-a)" strokeWidth="2.4" />
        <circle cx={intX} cy={mapY(0)} r="4.5" fill="var(--slab-curve-b)" />
        <text x={intX - 4} y={H - padB + 28} textAnchor="middle" fill="var(--slab-curve-b)" fontSize="10">
          {pend.xInterceptCm.toFixed(1)}
        </text>

        {/* Current point */}
        <line x1={curX} y1={curY} x2={curX} y2={H - padB} stroke="var(--slab-curve-c)" strokeWidth="1.2" strokeDasharray="4 3" />
        <circle cx={curX} cy={curY} r="5" fill="var(--slab-curve-c)" />
        <text x={Math.min(W - padR - 4, curX + 8)} y={Math.max(padT + 14, curY - 6)} fill="var(--slab-text)" fontSize="10">
          ({lCm}, {pend.T2.toFixed(2)})
        </text>
      </svg>
    </div>
  )
}
