import { useEffect, useMemo, useState } from 'react'
import { Formula } from '../../ui'
import type { LabComponentProps } from '../registry'
import { PredictBar } from '../PredictBar'
import {
  simulateEmfR,
  simulateVIMethod,
  type CircuitExp,
  type WireMode,
} from './circuitLabEngine'
import '../lab-shell.css'

function parseExp(value: unknown): CircuitExp {
  return value === 'emf-r' ? 'emf-r' : 'vi-method'
}

function parseWireMode(value: unknown): WireMode {
  return value === 'inner' ? 'inner' : 'outer'
}

const RX_MIN = 2
const RX_MAX = 5000
const LOG_RATIO = Math.log(RX_MAX / RX_MIN)

function sliderToRx(pos: number): number {
  const raw = RX_MIN * Math.exp((pos / 1000) * LOG_RATIO)
  if (raw < 20) return Math.max(RX_MIN, Math.round(raw))
  if (raw < 200) return Math.round(raw / 5) * 5
  if (raw < 1000) return Math.round(raw / 10) * 10
  return Math.min(RX_MAX, Math.round(raw / 50) * 50)
}

function rxToSlider(rx: number): number {
  const clamped = Math.min(RX_MAX, Math.max(RX_MIN, rx))
  return Math.round((Math.log(clamped / RX_MIN) / LOG_RATIO) * 1000)
}

export default function CircuitLab({ lessonId, mode, preset, onSnapshot }: LabComponentProps) {
  const [exp, setExp] = useState<CircuitExp>(() => parseExp(preset?.exp))

  // V-I method states
  const [rx, setRx] = useState(typeof preset?.Rx === 'number' ? preset.Rx : 100)
  const [raVI, setRaVI] = useState(typeof preset?.RA === 'number' ? preset.RA : 2)
  const [rvVI, setRvVI] = useState(typeof preset?.RV === 'number' ? preset.RV : 5000)

  // E-r states
  const [emf, setEmf] = useState(typeof preset?.E === 'number' ? preset.E : 3.0)
  const [rInt, setRInt] = useState(typeof preset?.r === 'number' ? preset.r : 1.5)
  const [raEmf, setRaEmf] = useState(typeof preset?.raEmf === 'number' ? preset.raEmf : 1.0)
  const [rvEmf, setRvEmf] = useState(typeof preset?.rvEmf === 'number' ? preset.rvEmf : 60)
  const [wireMode, setWireMode] = useState<WireMode>(() => parseWireMode(preset?.wireMode))

  const vi = useMemo(() => simulateVIMethod({ Rx: rx, RA: raVI, RV: rvVI }), [rx, raVI, rvVI])
  const er = useMemo(
    () => simulateEmfR({ E: emf, r: rInt, RA: raEmf, RV: rvEmf, mode: wireMode }),
    [emf, rInt, raEmf, rvEmf, wireMode],
  )

  useEffect(() => {
    if (exp === 'vi-method') {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          exp,
          Rx: rx,
          RA: raVI,
          RV: rvVI,
          rCrit: Number(vi.rCrit.toFixed(1)),
          recommended: vi.recommended,
          errInnerPct: Number(vi.errInnerPct.toFixed(2)),
          errOuterPct: Number(vi.errOuterPct.toFixed(2)),
        },
        summary: `伏安法测电阻：Rx=${rx} Ω，RA=${raVI} Ω，RV=${rvVI} Ω，临界阻值 √(RA·RV)=${vi.rCrit.toFixed(1)} Ω，推荐${vi.recommended === 'inner' ? '内接' : '外接'}（内接误差 ${vi.errInnerPct.toFixed(1)}%，外接误差 ${vi.errOuterPct.toFixed(1)}%）。`,
      })
    } else {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          exp,
          E: emf,
          r: rInt,
          RA: raEmf,
          RV: rvEmf,
          wireMode,
          eMeas: Number(er.eMeas.toFixed(2)),
          rMeas: Number(er.rMeas.toFixed(2)),
          eBias: er.eBias,
          rBias: er.rBias,
        },
        summary: `测电源 E 与 r（${wireMode === 'outer' ? '外接分流' : '内接分压'}）：真实 E=${emf.toFixed(1)} V、r=${rInt.toFixed(1)} Ω；测得 E=${er.eMeas.toFixed(2)} V（${er.eBias === 'accurate' ? '准确' : '偏小'}）、r=${er.rMeas.toFixed(2)} Ω（${er.rBias === 'high' ? '偏大' : '偏小'}）。`,
      })
    }
  }, [exp, rx, raVI, rvVI, vi, emf, rInt, raEmf, rvEmf, wireMode, er, lessonId, mode, onSnapshot])

  return (
    <div className="slab">
      <div className="slab-head">
        <strong>电学测量电路与系统误差实验室</strong>
        <small>伏安法内外接判定 · 测电源 E 与 r 图像偏移</small>
      </div>

      <div className="slab-presets" role="tablist" aria-label="电学实验子模式">
        <button type="button" className="slab-chip" role="tab" aria-selected={exp === 'vi-method'} aria-pressed={exp === 'vi-method'} onClick={() => setExp('vi-method')}>
          伏安法内外接对比
        </button>
        <button type="button" className="slab-chip" role="tab" aria-selected={exp === 'emf-r'} aria-pressed={exp === 'emf-r'} onClick={() => setExp('emf-r')}>
          测电源电动势与内阻 (U–I)
        </button>
      </div>

      {exp === 'vi-method' && (
        <>
          <PredictBar
            question="当待测电阻 Rx 远大于临界阻值 √(RA·RV) 时，应该选内接法还是外接法？"
            options={['电流表内接法（大内偏大）', '电流表外接法（小外偏小）', '两者误差完全相同']}
            correctIndex={0}
            explanation="Rx 较大时电流表分压占比 RA/Rx 很小，而电压表分流占比 Rx/(Rx+RV) 反而较大，所以应选内接法，口诀“大内偏大、小外偏小”。"
          />

          <VIMethodCanvas rv={rvVI} vi={vi} />

          <div className="slab-controls">
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>待测电阻 Rx（对数调节）</span><b>{rx} Ω</b></span>
              <input
                type="range"
                min={0}
                max={1000}
                step={1}
                value={rxToSlider(rx)}
                onChange={e => setRx(sliderToRx(Number(e.target.value)))}
              />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>电流表内阻 RA</span><b>{raVI.toFixed(1)} Ω</b></span>
              <input type="range" min={0.5} max={10} step={0.5} value={raVI} onChange={e => setRaVI(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>电压表内阻 RV</span><b>{rvVI} Ω</b></span>
              <input type="range" min={1000} max={20000} step={500} value={rvVI} onChange={e => setRvVI(Number(e.target.value))} />
            </label>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">临界阻值 √(RA·RV)<strong>{vi.rCrit.toFixed(1)} Ω</strong></div>
            <div className="slab-metric">推荐接法<strong>{vi.recommended === 'inner' ? '内接法' : '外接法'}</strong></div>
            <div className="slab-metric">内接误差 (偏大)<strong>+{vi.errInnerPct.toFixed(2)}%</strong></div>
            <div className="slab-metric">外接误差 (偏小)<strong>{vi.errOuterPct.toFixed(2)}%</strong></div>
          </div>

          <div className="slab-formula">
            <Formula value={`R_{\\text{内}}=R_x+R_A=${vi.rInner.toFixed(1)}\\,\\Omega,\\quad R_{\\text{外}}=\\frac{R_xR_V}{R_x+R_V}=${vi.rOuter.toFixed(1)}\\,\\Omega,\\quad R_{\\text{临}}=\\sqrt{R_AR_V}=${vi.rCrit.toFixed(1)}\\,\\Omega`} />
          </div>
        </>
      )}

      {exp === 'emf-r' && (
        <>
          <PredictBar
            question="电压表直接并联在电源两端（外接法，分流误差）测电源时，测得的 E 和 r 分别偏大还是偏小？"
            options={['E 偏小，r 偏小', 'E 准确，r 偏大', 'E 偏大，r 偏小']}
            correctIndex={0}
            explanation="外接法电压表与电源构成等效新电源：E测 = E·RV/(RV+r) < E，r测 = r·RV/(r+RV) < r，两者均偏小；而短路电流 E测/r测 = E/r 保持不变。"
          />

          <EmfRCanvas emf={emf} rInt={rInt} er={er} wireMode={wireMode} />

          <div className="slab-actions" role="group" aria-label="测电源接法">
            <button type="button" className="slab-chip" aria-pressed={wireMode === 'outer'} onClick={() => setWireMode('outer')}>
              外接法（V 并电源 · 分流误差）
            </button>
            <button type="button" className="slab-chip" aria-pressed={wireMode === 'inner'} onClick={() => setWireMode('inner')}>
              内接法（A 串电源 · 分压误差）
            </button>
          </div>

          <div className="slab-controls">
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>电动势 E</span><b>{emf.toFixed(1)} V</b></span>
              <input type="range" min={1.5} max={6.0} step={0.1} value={emf} onChange={e => setEmf(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>电源内阻 r</span><b>{rInt.toFixed(1)} Ω</b></span>
              <input type="range" min={0.5} max={5.0} step={0.1} value={rInt} onChange={e => setRInt(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>电流表内阻 RA</span><b>{raEmf.toFixed(1)} Ω</b></span>
              <input type="range" min={0.5} max={3.0} step={0.1} value={raEmf} onChange={e => setRaEmf(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>电压表内阻 RV</span><b>{rvEmf} Ω</b></span>
              <input type="range" min={20} max={500} step={10} value={rvEmf} onChange={e => setRvEmf(Number(e.target.value))} />
            </label>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">测量电动势 E测<strong>{er.eMeas.toFixed(2)} V ({er.eBias === 'accurate' ? '准确' : '偏小'})</strong></div>
            <div className="slab-metric">测量内阻 r测<strong>{er.rMeas.toFixed(2)} Ω ({er.rBias === 'high' ? '偏大' : '偏小'})</strong></div>
            <div className="slab-metric">真实短路电流<strong>{er.iShortTrue.toFixed(2)} A</strong></div>
            <div className="slab-metric">测量短路电流<strong>{er.iShortMeas.toFixed(2)} A</strong></div>
          </div>

          <div className="slab-formula">
            <Formula
              value={
                wireMode === 'outer'
                  ? `E_{\\text{测}}=\\frac{R_V}{R_V+r}E=${er.eMeas.toFixed(2)}\\,\\text{V},\\quad r_{\\text{测}}=\\frac{rR_V}{r+R_V}=${er.rMeas.toFixed(2)}\\,\\Omega`
                  : `E_{\\text{测}}=E=${er.eMeas.toFixed(2)}\\,\\text{V},\\quad r_{\\text{测}}=r+R_A=${er.rMeas.toFixed(2)}\\,\\Omega`
              }
            />
          </div>
        </>
      )}
    </div>
  )
}

function VIMethodCanvas({
  rv,
  vi,
}: {
  rv: number
  vi: ReturnType<typeof simulateVIMethod>
}) {
  const W = 540
  const H = 268
  const innerBest = vi.recommended === 'inner'
  const outerBest = vi.recommended === 'outer'

  // Diverging bar chart centered at zeroX
  const zeroX = 270
  const halfBarMax = 156
  const scaleMaxPct = Math.max(20, Math.min(100, Math.max(Math.abs(vi.errInnerPct), Math.abs(vi.errOuterPct)) * 1.15))
  const barLen = (pct: number) => Math.min(halfBarMax, (Math.abs(pct) / scaleMaxPct) * halfBarMax)
  const innerLen = barLen(vi.errInnerPct)
  const outerLen = barLen(vi.errOuterPct)
  const innerClipped = Math.abs(vi.errInnerPct) > scaleMaxPct

  return (
    <div className="slab-canvas">
      <svg viewBox={`0 0 ${W} ${H}`} aria-label="伏安法内外接电路对比与相对误差柱状图">
        {/* Inner circuit box */}
        <rect
          x={18}
          y={14}
          width={244}
          height={120}
          rx="10"
          fill="var(--slab-bg-2)"
          stroke={innerBest ? 'var(--slab-ok)' : 'var(--slab-border)'}
          strokeWidth={innerBest ? 2 : 1.2}
        />
        <text x={32} y={34} fill="var(--slab-text)" fontSize="12" fontWeight="600">内接法（A 与 Rx 串联）</text>
        {innerBest && (
          <g>
            <rect x={210} y={20} width={40} height={18} rx="9" fill="var(--slab-ok-soft)" stroke="var(--slab-ok)" strokeWidth="1" />
            <text x={230} y={32.5} textAnchor="middle" fill="var(--slab-ok)" fontSize="10" fontWeight="600">推荐</text>
          </g>
        )}
        {/* Main series wire */}
        <line x1={42} y1={94} x2={236} y2={94} stroke="var(--slab-axis)" strokeWidth="1.8" />
        {/* Voltmeter across A + Rx */}
        <path d="M58,94 L58,56 L220,56 L220,94" fill="none" stroke="var(--slab-curve-a)" strokeWidth="1.6" />
        <circle cx={139} cy={56} r="12" fill="var(--slab-canvas)" stroke="var(--slab-curve-a)" strokeWidth="1.8" />
        <text x={139} y={60} textAnchor="middle" fill="var(--slab-curve-a)" fontSize="11" fontWeight="600">V</text>
        {/* Ammeter */}
        <circle cx={98} cy={94} r="12" fill="var(--slab-canvas)" stroke="var(--slab-curve-b)" strokeWidth="1.8" />
        <text x={98} y={98} textAnchor="middle" fill="var(--slab-curve-b)" fontSize="11" fontWeight="600">A</text>
        {/* Resistor Rx */}
        <rect x={150} y={84} width={46} height={20} fill="var(--slab-canvas)" stroke="var(--slab-text)" strokeWidth="1.6" />
        <text x={173} y={98} textAnchor="middle" fill="var(--slab-text)" fontSize="10.5">Rx</text>
        <text x={140} y={124} textAnchor="middle" fill="var(--slab-muted)" fontSize="10">
          分压误差：R测 = Rx + RA = {vi.rInner.toFixed(1)} Ω
        </text>

        {/* Outer circuit box */}
        <rect
          x={278}
          y={14}
          width={244}
          height={120}
          rx="10"
          fill="var(--slab-bg-2)"
          stroke={outerBest ? 'var(--slab-ok)' : 'var(--slab-border)'}
          strokeWidth={outerBest ? 2 : 1.2}
        />
        <text x={292} y={34} fill="var(--slab-text)" fontSize="12" fontWeight="600">外接法（V 与 Rx 并联）</text>
        {outerBest && (
          <g>
            <rect x={470} y={20} width={40} height={18} rx="9" fill="var(--slab-ok-soft)" stroke="var(--slab-ok)" strokeWidth="1" />
            <text x={490} y={32.5} textAnchor="middle" fill="var(--slab-ok)" fontSize="10" fontWeight="600">推荐</text>
          </g>
        )}
        {/* Main series wire */}
        <line x1={302} y1={94} x2={496} y2={94} stroke="var(--slab-axis)" strokeWidth="1.8" />
        {/* Ammeter outside voltmeter */}
        <circle cx={344} cy={94} r="12" fill="var(--slab-canvas)" stroke="var(--slab-curve-b)" strokeWidth="1.8" />
        <text x={344} y={98} textAnchor="middle" fill="var(--slab-curve-b)" fontSize="11" fontWeight="600">A</text>
        {/* Voltmeter across Rx only */}
        <path d="M388,94 L388,56 L476,56 L476,94" fill="none" stroke="var(--slab-curve-a)" strokeWidth="1.6" />
        <circle cx={432} cy={56} r="12" fill="var(--slab-canvas)" stroke="var(--slab-curve-a)" strokeWidth="1.8" />
        <text x={432} y={60} textAnchor="middle" fill="var(--slab-curve-a)" fontSize="11" fontWeight="600">V</text>
        {/* Resistor Rx */}
        <rect x={409} y={84} width={46} height={20} fill="var(--slab-canvas)" stroke="var(--slab-text)" strokeWidth="1.6" />
        <text x={432} y={98} textAnchor="middle" fill="var(--slab-text)" fontSize="10.5">Rx</text>
        <text x={400} y={124} textAnchor="middle" fill="var(--slab-muted)" fontSize="10">
          分流误差：R测 = Rx ∥ RV（RV={rv} Ω）
        </text>

        {/* Relative error dual bar chart */}
        <text x={W / 2} y={158} textAnchor="middle" fill="var(--slab-muted)" fontSize="11">
          相对误差对比（← 偏小 0% 偏大 →）
        </text>
        <line x1={zeroX} y1={168} x2={zeroX} y2={242} stroke="var(--slab-axis)" strokeWidth="1.5" />
        <line x1={zeroX - halfBarMax} y1={242} x2={zeroX + halfBarMax} y2={242} stroke="var(--slab-grid)" strokeWidth="1" />
        <text x={zeroX} y={256} textAnchor="middle" fill="var(--slab-muted)" fontSize="10">0%</text>
        <text x={zeroX - halfBarMax} y={256} textAnchor="middle" fill="var(--slab-muted)" fontSize="10">-{scaleMaxPct.toFixed(0)}%</text>
        <text x={zeroX + halfBarMax} y={256} textAnchor="middle" fill="var(--slab-muted)" fontSize="10">+{scaleMaxPct.toFixed(0)}%</text>

        {/* Inner error bar (positive / right) */}
        <text x={zeroX - 10} y={193} textAnchor="end" fill="var(--slab-text)" fontSize="11">内接法误差</text>
        <rect x={zeroX} y={178} width={Math.max(2, innerLen)} height={22} rx="4" fill="var(--slab-curve-b)" />
        <text
          x={zeroX + Math.max(2, innerLen) + 6}
          y={193}
          fill="var(--slab-curve-b)"
          fontSize="11"
          fontWeight="600"
        >
          +{vi.errInnerPct.toFixed(2)}%{innerClipped ? '▸' : ''}
        </text>

        {/* Outer error bar (negative / left) */}
        <text x={zeroX + 10} y={227} textAnchor="start" fill="var(--slab-text)" fontSize="11">外接法误差</text>
        <rect x={zeroX - Math.max(2, outerLen)} y={212} width={Math.max(2, outerLen)} height={22} rx="4" fill="var(--slab-curve-a)" />
        <text
          x={zeroX - Math.max(2, outerLen) - 6}
          y={227}
          textAnchor="end"
          fill="var(--slab-curve-a)"
          fontSize="11"
          fontWeight="600"
        >
          {vi.errOuterPct.toFixed(2)}%
        </text>
      </svg>
    </div>
  )
}

function EmfRCanvas({
  emf,
  rInt,
  er,
  wireMode,
}: {
  emf: number
  rInt: number
  er: ReturnType<typeof simulateEmfR>
  wireMode: WireMode
}) {
  const W = 540
  const H = 265

  // Right U-I graph
  const padL = 205
  const padR = 26
  const padT = 36
  const padB = 42
  const plotW = W - padL - padR
  const plotH = H - padT - padB

  const maxI = Math.max(1, Math.max(er.iShortTrue, er.iShortMeas) * 1.15)
  const maxU = Math.max(2, emf * 1.18)

  const mapX = (i: number) => padL + (i / maxI) * plotW
  const mapY = (u: number) => H - padB - (u / maxU) * plotH

  const isOuter = wireMode === 'outer'
  const measColor = isOuter ? 'var(--slab-curve-a)' : 'var(--slab-curve-b)'

  const trueD = er.trueLine.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${mapX(p.I).toFixed(1)},${mapY(p.U).toFixed(1)}`).join(' ')
  const measD = er.measLine.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${mapX(p.I).toFixed(1)},${mapY(p.U).toFixed(1)}`).join(' ')

  const xTicks = [0, 0.25, 0.5, 0.75, 1].map(f => f * maxI)
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(f => f * maxU)

  return (
    <div className="slab-canvas">
      <svg viewBox={`0 0 ${W} ${H}`} aria-label="测电源电动势与内阻 U-I 对比图">
        <line x1={164} y1={14} x2={164} y2={H - 14} stroke="var(--slab-grid)" strokeWidth="1" />

        {/* Left compact schematic */}
        <text x={88} y={26} textAnchor="middle" fill="var(--slab-text)" fontSize="11.5" fontWeight="600">
          {isOuter ? '外接（V 并电源）' : '内接（A 串电源）'}
        </text>
        {/* Loop */}
        <rect x={28} y={56} width={118} height={116} rx="6" fill="none" stroke="var(--slab-axis)" strokeWidth="1.6" />
        {/* Battery on left branch */}
        <rect x={20} y={96} width={16} height={36} fill="var(--slab-canvas)" />
        <line x1={18} y1={104} x2={38} y2={104} stroke="var(--slab-text)" strokeWidth="2.4" />
        <line x1={23} y1={112} x2={33} y2={112} stroke="var(--slab-text)" strokeWidth="1.6" />
        <line x1={18} y1={120} x2={38} y2={120} stroke="var(--slab-text)" strokeWidth="2.4" />
        <line x1={23} y1={128} x2={33} y2={128} stroke="var(--slab-text)" strokeWidth="1.6" />
        <text x={42} y={118} fill="var(--slab-muted)" fontSize="9.5">E,r</text>

        {/* Load R on right branch */}
        <rect x={137} y={96} width={18} height={36} fill="var(--slab-canvas)" stroke="var(--slab-text)" strokeWidth="1.5" />
        <text x={146} y={118} textAnchor="middle" fill="var(--slab-text)" fontSize="10">R</text>

        {/* Topology differs by mode */}
        {isOuter ? (
          <>
            {/* V directly across battery terminals */}
            <line x1={68} y1={56} x2={68} y2={172} stroke="var(--slab-curve-a)" strokeWidth="1.5" />
            <circle cx={68} cy={114} r="12" fill="var(--slab-canvas)" stroke="var(--slab-curve-a)" strokeWidth="1.8" />
            <text x={68} y={118} textAnchor="middle" fill="var(--slab-curve-a)" fontSize="11" fontWeight="600">V</text>
            {/* A on load branch (outside V) */}
            <circle cx={112} cy={56} r="12" fill="var(--slab-canvas)" stroke="var(--slab-curve-b)" strokeWidth="1.8" />
            <text x={112} y={60} textAnchor="middle" fill="var(--slab-curve-b)" fontSize="11" fontWeight="600">A</text>
          </>
        ) : (
          <>
            {/* A in series with battery */}
            <circle cx={66} cy={56} r="12" fill="var(--slab-canvas)" stroke="var(--slab-curve-b)" strokeWidth="1.8" />
            <text x={66} y={60} textAnchor="middle" fill="var(--slab-curve-b)" fontSize="11" fontWeight="600">A</text>
            {/* V across load R only (inside A) */}
            <line x1={106} y1={56} x2={106} y2={172} stroke="var(--slab-curve-a)" strokeWidth="1.5" />
            <circle cx={106} cy={114} r="12" fill="var(--slab-canvas)" stroke="var(--slab-curve-a)" strokeWidth="1.8" />
            <text x={106} y={118} textAnchor="middle" fill="var(--slab-curve-a)" fontSize="11" fontWeight="600">V</text>
          </>
        )}

        <text x={88} y={204} textAnchor="middle" fill={measColor} fontSize="10.5" fontWeight="600">
          {isOuter ? '误差源：V 分流' : '误差源：A 分压'}
        </text>
        <text x={88} y={222} textAnchor="middle" fill="var(--slab-muted)" fontSize="10">
          {isOuter ? '短路电流与真值重合' : '纵截距 E 与真值重合'}
        </text>

        {/* Legend */}
        <line x1={padL} y1={16} x2={padL + 22} y2={16} stroke="var(--slab-axis)" strokeWidth="2" strokeDasharray="5 4" />
        <text x={padL + 28} y={20} fill="var(--slab-muted)" fontSize="11">真实 U–I (斜率 -r)</text>
        <line x1={padL + 150} y1={16} x2={padL + 172} y2={16} stroke={measColor} strokeWidth="2.5" />
        <text x={padL + 178} y={20} fill="var(--slab-muted)" fontSize="11">测量 U–I (斜率 -r测)</text>

        {/* Grid */}
        {xTicks.map((t, idx) => (
          <g key={`ex-${idx}`}>
            <line x1={mapX(t)} y1={padT} x2={mapX(t)} y2={H - padB} stroke="var(--slab-grid)" strokeWidth="1" />
            <text x={mapX(t)} y={H - padB + 15} textAnchor="middle" fill="var(--slab-muted)" fontSize="9.5">{t.toFixed(1)}</text>
          </g>
        ))}
        {yTicks.map((t, idx) => (
          <g key={`ey-${idx}`}>
            <line x1={padL} y1={mapY(t)} x2={W - padR} y2={mapY(t)} stroke="var(--slab-grid)" strokeWidth="1" />
            <text x={padL - 8} y={mapY(t) + 3} textAnchor="end" fill="var(--slab-muted)" fontSize="9.5">{t.toFixed(1)}</text>
          </g>
        ))}

        {/* Axes */}
        <line x1={padL} y1={H - padB} x2={W - padR + 6} y2={H - padB} stroke="var(--slab-axis)" strokeWidth="1.5" />
        <line x1={padL} y1={H - padB} x2={padL} y2={padT - 8} stroke="var(--slab-axis)" strokeWidth="1.5" />
        <text x={W - padR} y={H - 10} textAnchor="end" fill="var(--slab-text)" fontSize="11">电流 I / A</text>
        <text x={padL - 8} y={padT - 12} textAnchor="start" fill="var(--slab-text)" fontSize="11">U / V</text>

        {/* Lines */}
        <path d={trueD} fill="none" stroke="var(--slab-axis)" strokeWidth="2" strokeDasharray="6 4" />
        <path d={measD} fill="none" stroke={measColor} strokeWidth="2.6" />

        {/* Intercept markers */}
        <circle cx={mapX(0)} cy={mapY(emf)} r="4" fill="var(--slab-axis)" />
        <text x={mapX(0) + 8} y={mapY(emf) - 4} fill="var(--slab-text)" fontSize="10">
          E={emf.toFixed(1)}
        </text>
        {isOuter && (
          <>
            <circle cx={mapX(0)} cy={mapY(er.eMeas)} r="4.5" fill={measColor} />
            <text x={mapX(0) + 8} y={mapY(er.eMeas) + 13} fill={measColor} fontSize="10">
              E测={er.eMeas.toFixed(2)}
            </text>
          </>
        )}

        <circle cx={mapX(er.iShortTrue)} cy={mapY(0)} r="4" fill="var(--slab-axis)" />
        {!isOuter && (
          <>
            <circle cx={mapX(er.iShortMeas)} cy={mapY(0)} r="4.5" fill={measColor} />
            <text x={mapX(er.iShortMeas)} y={H - padB - 10} textAnchor="middle" fill={measColor} fontSize="9.5">
              I短测
            </text>
          </>
        )}

        {/* Slope annotation */}
        <text
          x={mapX(er.iShortMeas * 0.56)}
          y={mapY(er.eMeas * 0.56) - 8}
          fill={measColor}
          fontSize="10.5"
          fontWeight="600"
        >
          |k| = r测 = {er.rMeas.toFixed(2)} Ω
        </text>
        <text
          x={mapX(er.iShortTrue * 0.62)}
          y={mapY(emf * 0.36) + 14}
          fill="var(--slab-muted)"
          fontSize="10"
        >
          (真 r={rInt.toFixed(1)} Ω)
        </text>
      </svg>
    </div>
  )
}
