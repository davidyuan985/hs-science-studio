import { useEffect, useMemo, useState } from 'react'
import { Formula } from '../../ui'
import type { LabComponentProps } from '../registry'
import { PredictBar } from '../PredictBar'
import {
  FUNCTIONAL_EDGES,
  FUNCTIONAL_NODES,
  NMR_PRESET_FORMULAS,
  REAGENTS,
  buildNmrSpectrumLines,
  calculateUnsaturation,
  getIsomersByFormula,
  getReagentInfo,
  summarizeIsomerNmr,
  type FunctionalEdge,
  type NmrPresetFormula,
  type ReagentId,
} from './organicEngine'
import '../lab-shell.css'

type SubMode = 'functional-map' | 'isomer-nmr'

function parseSubMode(raw: unknown): SubMode {
  if (raw === 'isomer-nmr' || raw === 'functional-map') return raw
  return 'functional-map'
}

function getEdgeGeometry(edge: FunctionalEdge) {
  const from = FUNCTIONAL_NODES.find(n => n.id === edge.from)!
  const to = FUNCTIONAL_NODES.find(n => n.id === edge.to)!
  const dx = to.x - from.x
  const dy = to.y - from.y
  const len = Math.hypot(dx, dy) || 1
  const ux = dx / len
  const uy = dy / len
  const nx = -uy
  const ny = ux
  const off = edge.curveOffset ?? 0
  const mx = (from.x + to.x) / 2 + nx * off
  const my = (from.y + to.y) / 2 + ny * off

  // Shorten ends slightly so arrowheads land outside node borders
  const rStart = 30
  const rEnd = 33
  const sx = from.x + ux * rStart + nx * (off * 0.22)
  const sy = from.y + uy * rStart + ny * (off * 0.22)
  const ex = to.x - ux * rEnd + nx * (off * 0.22)
  const ey = to.y - uy * rEnd + ny * (off * 0.22)

  return {
    d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
    lx: 0.25 * sx + 0.5 * mx + 0.25 * ex,
    ly: 0.25 * sy + 0.5 * my + 0.25 * ey,
  }
}

export default function OrganicLab({ lessonId, mode, preset, onSnapshot }: LabComponentProps) {
  const [subMode, setSubMode] = useState<SubMode>(() => parseSubMode(preset?.subMode))
  const [reagentId, setReagentId] = useState<ReagentId>('naoh-h2o')

  // Unsaturation calculator inputs
  const [cCount, setCCount] = useState(4)
  const [hCount, setHCount] = useState(10)
  const [nCount, setNCount] = useState(0)
  const [oCount, setOCount] = useState(1)
  const [xCount, setXCount] = useState(0)

  // NMR explorer state
  const [presetFormula, setPresetFormula] = useState<NmrPresetFormula>('C4H10O')
  const [isomerId, setIsomerId] = useState<string>('2-butanol')

  const reagent = useMemo(() => getReagentInfo(reagentId), [reagentId])
  const unsat = useMemo(
    () => calculateUnsaturation({ C: cCount, H: hCount, N: nCount, O: oCount, X: xCount }),
    [cCount, hCount, nCount, oCount, xCount],
  )
  const isomers = useMemo(() => getIsomersByFormula(presetFormula), [presetFormula])
  const nmrSummary = useMemo(() => summarizeIsomerNmr(isomerId), [isomerId])
  const nmrLines = useMemo(() => buildNmrSpectrumLines(nmrSummary.isomer.signals), [nmrSummary])

  const handleSelectFormula = (f: NmrPresetFormula) => {
    setPresetFormula(f)
    const list = getIsomersByFormula(f)
    if (list.length > 0) setIsomerId(list[0].id)
    if (f === 'C4H10O') {
      setCCount(4); setHCount(10); setNCount(0); setOCount(1); setXCount(0)
    } else if (f === 'C4H8O2') {
      setCCount(4); setHCount(8); setNCount(0); setOCount(2); setXCount(0)
    } else {
      setCCount(8); setHCount(10); setNCount(0); setOCount(0); setXCount(0)
    }
  }

  useEffect(() => {
    if (subMode === 'functional-map') {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          subMode,
          reagentId: reagent.id,
          reactionType: reagent.reactionType,
        },
        summary: `有机官能团转化(${reagent.label})：${reagent.reactionType} — ${reagent.equation}`,
      })
    } else {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          subMode,
          formula: nmrSummary.isomer.formula,
          isomerId: nmrSummary.isomer.id,
          omega: unsat.omega === null ? 'invalid' : unsat.omega,
          groupCount: nmrSummary.groupCount,
          ratio: nmrSummary.simplifiedRatioText,
          chiralCount: nmrSummary.chiralCount,
        },
        summary: `同分异构与 ¹H-NMR(${nmrSummary.isomer.name})：Ω=${unsat.omega ?? '无效'}，等效氢 ${nmrSummary.groupCount} 组，峰面积比 ${nmrSummary.simplifiedRatioText}，手性碳 ${nmrSummary.chiralCount} 个。`,
      })
    }
  }, [subMode, reagent, nmrSummary, unsat.omega, lessonId, mode, onSnapshot])

  // NMR SVG geometry (12 -> 0 ppm right-to-left)
  const NW = 540
  const NH = 224
  const NPL = 36
  const NPR = 24
  const NPT = 34
  const NPB = 38
  const PPM_MAX = 12
  const mapShift = (ppm: number) => NPL + ((PPM_MAX - ppm) / PPM_MAX) * (NW - NPL - NPR)
  const baseY = NH - NPB
  const maxPeakH = baseY - NPT - 24

  // Sort signals high -> low shift for staggering close labels
  const sortedSignals = useMemo(
    () => [...nmrSummary.isomer.signals].sort((a, b) => b.shiftPpm - a.shiftPpm),
    [nmrSummary],
  )
  const labelOffsets = useMemo(() => {
    const offsets: number[] = []
    for (let i = 0; i < sortedSignals.length; i++) {
      let tier = 0
      for (let j = 0; j < i; j++) {
        if (Math.abs(mapShift(sortedSignals[i].shiftPpm) - mapShift(sortedSignals[j].shiftPpm)) < 68) {
          tier = Math.max(tier, offsets[j] + 1)
        }
      }
      offsets.push(tier % 3)
    }
    return offsets
  }, [sortedSignals])

  return (
    <div className="slab">
      <div className="slab-head">
        <strong>有机官能团转化与波谱解析实验室</strong>
        <small>官能团转化网络 · 不饱和度 Ω · ¹H-NMR 模拟谱</small>
      </div>

      <PredictBar
        question="同一卤代烃（如溴乙烷 CH₃CH₂Br）分别与 NaOH 水溶液和 NaOH 乙醇溶液共热时，反应类型有何不同？"
        options={['水溶液取代（水解），乙醇溶液消去', '水溶液消去，乙醇溶液取代', '两者均发生取代生成乙醇']}
        correctIndex={0}
        explanation="记住口诀「水取醇消」：NaOH/H₂O Δ 发生水解（取代）生成醇；NaOH/EtOH Δ 发生消去生成烯烃（需有 β-H）。"
      />

      <div className="slab-presets" role="group" aria-label="子实验切换">
        <button
          type="button"
          className="slab-chip"
          aria-pressed={subMode === 'functional-map'}
          onClick={() => setSubMode('functional-map')}
        >
          官能团转化网络与试剂鉴别
        </button>
        <button
          type="button"
          className="slab-chip"
          aria-pressed={subMode === 'isomer-nmr'}
          onClick={() => setSubMode('isomer-nmr')}
        >
          不饱和度 Ω 与 ¹H-NMR 异构体
        </button>
      </div>

      {subMode === 'functional-map' && (
        <>
          <div className="slab-presets" role="group" aria-label="选择反应试剂与条件">
            {REAGENTS.map(r => (
              <button
                key={r.id}
                type="button"
                className="slab-chip"
                aria-pressed={reagentId === r.id}
                onClick={() => setReagentId(r.id)}
              >
                {r.label}
              </button>
            ))}
          </div>

          <div className="slab-canvas">
            <svg viewBox="0 0 544 260" aria-label="有机官能团转化网络图">
              <defs>
                <marker id="org-arr-muted" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
                  <path d="M0,0 L7,3.5 L0,7 z" fill="var(--slab-muted)" opacity="0.45" />
                </marker>
                <marker id="org-arr-active" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                  <path d="M0,0 L8,4 L0,8 z" fill="var(--slab-curve-b)" />
                </marker>
              </defs>

              <text x="16" y="20" fill="var(--slab-text)" fontSize="12" fontWeight="700">
                当前试剂：{reagent.label} · {reagent.reactionType}
              </text>

              {/* Edges */}
              {FUNCTIONAL_EDGES.map(edge => {
                const isActive = reagent.activeEdgeIds.includes(edge.id)
                const geom = getEdgeGeometry(edge)
                return (
                  <g key={edge.id}>
                    <path
                      d={geom.d}
                      fill="none"
                      stroke={isActive ? 'var(--slab-curve-b)' : 'var(--slab-muted)'}
                      strokeWidth={isActive ? 2.8 : 1.3}
                      strokeOpacity={isActive ? 1 : 0.35}
                      markerEnd={isActive ? 'url(#org-arr-active)' : 'url(#org-arr-muted)'}
                    />
                    {isActive && (
                      <g>
                        <rect
                          x={geom.lx - 26}
                          y={geom.ly - 10}
                          width="52"
                          height="18"
                          rx="9"
                          fill="var(--slab-canvas)"
                          stroke="var(--slab-curve-b)"
                          strokeWidth="1"
                        />
                        <text
                          x={geom.lx}
                          y={geom.ly + 3}
                          textAnchor="middle"
                          fill="var(--slab-curve-b)"
                          fontSize="10"
                          fontWeight="700"
                        >
                          {edge.label}
                        </text>
                      </g>
                    )}
                  </g>
                )
              })}

              {/* Nodes */}
              {FUNCTIONAL_NODES.map(node => {
                const active = reagent.highlightNodes.includes(node.id)
                return (
                  <g key={node.id}>
                    <rect
                      x={node.x - 36}
                      y={node.y - 23}
                      width="72"
                      height="46"
                      rx="10"
                      fill={active ? 'var(--slab-accent-soft)' : 'var(--slab-bg-2)'}
                      stroke={active ? 'var(--slab-accent)' : 'var(--slab-border)'}
                      strokeWidth={active ? 2.4 : 1.4}
                    />
                    <text
                      x={node.x}
                      y={node.y - 3}
                      textAnchor="middle"
                      fill={active ? 'var(--slab-accent)' : 'var(--slab-text)'}
                      fontSize="13.5"
                      fontWeight="700"
                    >
                      {node.label}
                    </text>
                    <text
                      x={node.x}
                      y={node.y + 13}
                      textAnchor="middle"
                      fill="var(--slab-muted)"
                      fontSize="10.5"
                    >
                      {node.groupFormula}
                    </text>
                  </g>
                )
              })}

              <text x="16" y="248" fill="var(--slab-muted)" fontSize="10.5">
                提示：高亮橙红箭头为当前试剂可触发的代表性转化；灰色细线为网络中的其他常规转化路径。
              </text>
            </svg>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">当前试剂<strong>{reagent.label}</strong></div>
            <div className="slab-metric">反应类型<strong>{reagent.reactionType}</strong></div>
            <div className="slab-metric">触发转化边数<strong>{reagent.activeEdgeIds.length || '仅酸碱鉴别'}</strong></div>
          </div>

          <div className="slab-formula">
            <Formula value={reagent.equationLatex} />
          </div>
          <p className="slab-note">
            <strong>代表方程式：</strong>{reagent.equation}
            {reagent.secondaryEquation && (
              <>
                <br />
                <strong>补充转化：</strong>{reagent.secondaryEquation}
              </>
            )}
            <br />
            <strong>条件陷阱：</strong>{reagent.conditionPitfall}
            <br />
            <strong>经典鉴别现象：</strong>{reagent.idTestResult}
          </p>
        </>
      )}

      {subMode === 'isomer-nmr' && (
        <>
          {/* Unsaturation Degree Calculator */}
          <div className="slab-note" style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 8 }}>
              <strong>不饱和度计算器：Ω = (2C + 2 + N − H − X) / 2（氧原子 O 不影响 Ω）</strong>
              <span
                style={{
                  fontWeight: 700,
                  color: unsat.valid ? 'var(--slab-accent)' : 'var(--slab-bad)',
                }}
              >
                {unsat.formulaText} → {unsat.valid ? `Ω = ${unsat.omega}` : '分子式无效'}
              </span>
            </div>

            <div className="slab-controls" style={{ marginBottom: 8 }}>
              <label className="slab-ctrl">
                <div className="slab-ctrl-row"><span>碳 C</span><b>{cCount}</b></div>
                <input type="range" min={1} max={12} step={1} value={cCount} onChange={e => setCCount(Number(e.target.value))} />
              </label>
              <label className="slab-ctrl">
                <div className="slab-ctrl-row"><span>氢 H</span><b>{hCount}</b></div>
                <input type="range" min={0} max={26} step={1} value={hCount} onChange={e => setHCount(Number(e.target.value))} />
              </label>
              <label className="slab-ctrl">
                <div className="slab-ctrl-row"><span>氮 N</span><b>{nCount}</b></div>
                <input type="range" min={0} max={4} step={1} value={nCount} onChange={e => setNCount(Number(e.target.value))} />
              </label>
              <label className="slab-ctrl">
                <div className="slab-ctrl-row"><span>氧 O（不影响 Ω）</span><b>{oCount}</b></div>
                <input type="range" min={0} max={6} step={1} value={oCount} onChange={e => setOCount(Number(e.target.value))} />
              </label>
              <label className="slab-ctrl">
                <div className="slab-ctrl-row"><span>卤素 X (F/Cl/Br/I)</span><b>{xCount}</b></div>
                <input type="range" min={0} max={4} step={1} value={xCount} onChange={e => setXCount(Number(e.target.value))} />
              </label>
            </div>

            <div style={{ fontSize: 12.5, color: unsat.valid ? 'var(--slab-muted)' : 'var(--slab-bad)' }}>
              {unsat.valid ? unsat.structureHint : unsat.errorText}
            </div>
          </div>

          {/* Preset formulas */}
          <div className="slab-presets" role="group" aria-label="选择经典分子式">
            {NMR_PRESET_FORMULAS.map(f => (
              <button
                key={f.id}
                type="button"
                className="slab-chip"
                aria-pressed={presetFormula === f.id}
                onClick={() => handleSelectFormula(f.id)}
              >
                {f.label}（Ω={f.omega}）
              </button>
            ))}
          </div>

          {/* Isomer picker */}
          <div className="slab-presets" role="group" aria-label="选择同分异构体">
            {isomers.map(item => (
              <button
                key={item.id}
                type="button"
                className="slab-chip"
                aria-pressed={isomerId === item.id}
                onClick={() => setIsomerId(item.id)}
                style={{ minHeight: 32, fontSize: 12 }}
              >
                {item.name}{item.chiralCount > 0 ? ' ★含手性碳' : ''}
              </button>
            ))}
          </div>

          {/* Simulated 1H-NMR Spectrum SVG */}
          <div className="slab-canvas">
            <svg viewBox={`0 0 ${NW} ${NH}`} aria-label={`${nmrSummary.isomer.name} 的模拟 ¹H-NMR 谱图`}>
              <text x="16" y="20" fill="var(--slab-text)" fontSize="12.5" fontWeight="700">
                {nmrSummary.isomer.name}：{nmrSummary.isomer.structuralFormula}
              </text>
              <text x={NW - 16} y="20" textAnchor="end" fill="var(--slab-accent)" fontSize="11.5" fontWeight="700">
                模拟 ¹H-NMR（低场 ← → 高场）
              </text>

              {/* Baseline & shift axis (12 -> 0 ppm) */}
              <line x1={NPL} y1={baseY} x2={NW - NPR} y2={baseY} stroke="var(--slab-axis)" strokeWidth="1.6" />
              {Array.from({ length: 13 }, (_, ppm) => {
                const x = mapShift(ppm)
                return (
                  <g key={ppm}>
                    <line x1={x} y1={baseY} x2={x} y2={baseY + 5} stroke="var(--slab-axis)" strokeWidth="1.2" />
                    <line x1={x} y1={NPT} x2={x} y2={baseY} stroke="var(--slab-grid)" strokeWidth="0.7" />
                    <text x={x} y={baseY + 18} textAnchor="middle" fill="var(--slab-muted)" fontSize="10.5">
                      {ppm}
                    </text>
                  </g>
                )
              })}
              <text x={(NPL + NW - NPR) / 2} y={NH - 6} textAnchor="middle" fill="var(--slab-text)" fontSize="11.5">
                化学位移 δ (ppm)
              </text>

              {/* TMS reference peak at 0 ppm */}
              <line x1={mapShift(0)} y1={baseY} x2={mapShift(0)} y2={baseY - 12} stroke="var(--slab-muted)" strokeWidth="1.4" strokeDasharray="2 2" />

              {/* Peak sticks */}
              {nmrLines.map((ln, idx) => {
                const x = mapShift(ln.shiftPpm)
                const y = baseY - ln.height * maxPeakH
                return (
                  <line
                    key={idx}
                    x1={x}
                    y1={baseY}
                    x2={x}
                    y2={y}
                    stroke="var(--slab-curve-a)"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                )
              })}

              {/* Peak annotations */}
              {sortedSignals.map((sig, idx) => {
                const x = mapShift(sig.shiftPpm)
                const maxH = nmrSummary.isomer.signals.reduce((m, s) => Math.max(m, s.protons), 1)
                const baseHeight = 0.22 + 0.78 * (sig.protons / maxH)
                const py = baseY - baseHeight * maxPeakH
                const ly = Math.max(38, py - 8 - labelOffsets[idx] * 14)
                const clampedX = Math.max(NPL + 32, Math.min(NW - NPR - 32, x))
                return (
                  <g key={`${sig.shiftPpm}-${sig.label}`}>
                    {Math.abs(ly - (py - 8)) > 4 && (
                      <line x1={x} y1={py - 2} x2={clampedX} y2={ly + 2} stroke="var(--slab-muted)" strokeWidth="0.8" strokeDasharray="2 2" />
                    )}
                    <text x={clampedX} y={ly} textAnchor="middle" fill="var(--slab-text)" fontSize="9.8" fontWeight="700">
                      {sig.protons}H({sig.multiplicity}) {sig.shiftPpm.toFixed(2)}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">等效氢组数<strong>{nmrSummary.groupCount} 组</strong></div>
            <div className="slab-metric">信号峰组数<strong>{nmrSummary.peakCount} 峰组</strong></div>
            <div className="slab-metric">峰面积比（最简）<strong>{nmrSummary.simplifiedRatioText}{nmrSummary.simplifiedRatioText !== nmrSummary.ratioText ? `（原 ${nmrSummary.ratioText}）` : ''}</strong></div>
            <div className="slab-metric">手性碳原子数<strong>{nmrSummary.chiralCount} 个</strong></div>
          </div>

          <p className="slab-note">
            <strong>手性与解析：</strong>{nmrSummary.isomer.chiralNote}
            {nmrSummary.isomer.caveat && (
              <>
                <br />
                <strong>说明：</strong>{nmrSummary.isomer.caveat}
              </>
            )}
          </p>
        </>
      )}
    </div>
  )
}
