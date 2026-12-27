import { useEffect, useMemo, useState } from 'react'
import { Formula } from '../../ui'
import type { LabComponentProps } from '../registry'
import { PredictBar } from '../PredictBar'
import {
  VSEPR_COMPARISON_TRIO,
  VSEPR_MOLECULES,
  buildValenceOrbitalBoxes,
  getPeriodicAnomalies,
  getPeriodicElement,
  getPeriodicTrend,
  simulateVsepr,
  type PeriodicMetric,
  type VseprBond,
  type VseprMoleculeId,
} from './structurePeriodicEngine'
import '../lab-shell.css'

type SubMode = 'vsepr' | 'periodic'

function parseSubMode(raw: unknown): SubMode {
  if (raw === 'periodic' || raw === 'vsepr') return raw
  return 'vsepr'
}

const METRIC_OPTIONS: Array<{ id: PeriodicMetric; label: string }> = [
  { id: 'radius', label: '原子半径 (pm)' },
  { id: 'ionization', label: '第一电离能 I₁' },
  { id: 'electronegativity', label: '电负性 χ' },
]

function renderBond(bond: VseprBond, cx: number, cy: number) {
  const x2 = cx + bond.x
  const y2 = cy + bond.y
  const len = Math.hypot(bond.x, bond.y) || 1
  const ux = bond.x / len
  const uy = bond.y / len
  const nx = -uy
  const ny = ux
  const rStart = 20
  const rEnd = 17
  const sx = cx + ux * rStart
  const sy = cy + uy * rStart
  const ex = cx + ux * (len - rEnd)
  const ey = cy + uy * (len - rEnd)

  if (bond.order === 2) {
    const off = 3.8
    return (
      <g key={bond.id}>
        <line
          x1={sx + nx * off}
          y1={sy + ny * off}
          x2={ex + nx * off}
          y2={ey + ny * off}
          stroke="var(--slab-axis)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <line
          x1={sx - nx * off}
          y1={sy - ny * off}
          x2={ex - nx * off}
          y2={ey - ny * off}
          stroke="var(--slab-axis)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </g>
    )
  }

  if (bond.style === 'wedge') {
    const w = 6.5
    const p1 = `${sx.toFixed(1)},${sy.toFixed(1)}`
    const p2 = `${(ex + nx * w).toFixed(1)},${(ey + ny * w).toFixed(1)}`
    const p3 = `${(ex - nx * w).toFixed(1)},${(ey - ny * w).toFixed(1)}`
    return <polygon key={bond.id} points={`${p1} ${p2} ${p3}`} fill="var(--slab-text)" />
  }

  if (bond.style === 'dash') {
    const bars = 6
    return (
      <g key={bond.id}>
        {Array.from({ length: bars }, (_, idx) => {
          const t = (idx + 1) / (bars + 0.5)
          const px = sx + (ex - sx) * t
          const py = sy + (ey - sy) * t
          const half = 1.6 + t * 4.8
          return (
            <line
              key={idx}
              x1={px + nx * half}
              y1={py + ny * half}
              x2={px - nx * half}
              y2={py - ny * half}
              stroke="var(--slab-muted)"
              strokeWidth="2"
              strokeLinecap="round"
            />
          )
        })}
      </g>
    )
  }

  return (
    <line
      key={bond.id}
      x1={sx}
      y1={sy}
      x2={ex}
      y2={ey}
      stroke="var(--slab-axis)"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
  )
}

export default function StructurePeriodicLab({ lessonId, mode, preset, onSnapshot }: LabComponentProps) {
  const [subMode, setSubMode] = useState<SubMode>(() => parseSubMode(preset?.subMode))
  const [moleculeId, setMoleculeId] = useState<VseprMoleculeId>('CH4')
  const [period, setPeriod] = useState<2 | 3>(2)
  const [metric, setMetric] = useState<PeriodicMetric>('ionization')
  const [selectedSymbol, setSelectedSymbol] = useState<string>('N')

  const mol = useMemo(() => simulateVsepr(moleculeId), [moleculeId])
  const trend = useMemo(() => getPeriodicTrend(metric, period), [metric, period])
  const element = useMemo(() => {
    const el = getPeriodicElement(selectedSymbol)
    if (el.period !== period) {
      return getPeriodicElement(period === 2 ? 'N' : 'P')
    }
    return el
  }, [selectedSymbol, period])

  const orbitalBoxes = useMemo(
    () => buildValenceOrbitalBoxes(element.period, element.valenceS, element.valenceP),
    [element],
  )
  const anomalies = useMemo(() => getPeriodicAnomalies().filter(a => a.period === period), [period])

  useEffect(() => {
    if (subMode === 'vsepr') {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          subMode,
          moleculeId: mol.id,
          stericNumber: mol.stericNumber,
          lonePairs: mol.lonePairs,
          hybridization: mol.hybridization,
          bondAngle: mol.bondAngleDeg,
          polarity: mol.polarity,
        },
        summary: `VSEPR 构型(${mol.formula})：${mol.bondingPairs}σ+${mol.lonePairs}孤对 → ${mol.hybridization}，${mol.molecularGeometry}，键角 ${mol.bondAngleText}，${mol.polarityText}。`,
      })
    } else {
      const valText =
        metric === 'radius'
          ? `${element.radiusPm} pm`
          : metric === 'ionization'
            ? `${element.firstIonizationKj} kJ/mol`
            : element.electronegativity === null
              ? 'N/A'
              : `${element.electronegativity}`
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          subMode,
          period,
          metric,
          symbol: element.symbol,
          atomicNumber: element.atomicNumber,
          valenceShell: element.valenceShell,
        },
        summary: `元素周期律(第${period}周期 · ${trend.label})：选中 ${element.symbol}（${valText}），价电子构型 ${element.valenceShell}。`,
      })
    }
  }, [subMode, mol, period, metric, element, trend.label, lessonId, mode, onSnapshot])

  const handleSwitchPeriod = (next: 2 | 3) => {
    setPeriod(next)
    setSelectedSymbol(next === 2 ? 'N' : 'P')
  }

  // VSEPR SVG geometry
  const VW = 540
  const VH = 264
  const VCX = 270
  const VCY = 132

  // Periodic chart SVG geometry
  const PW = 540
  const PH = 248
  const PL = 56
  const PR = 26
  const PT = 28
  const PB = 42
  const validValues = trend.points
    .map(p => p.value)
    .filter((v): v is number => v !== null)
  const rawMin = validValues.length ? Math.min(...validValues) : 0
  const rawMax = validValues.length ? Math.max(...validValues) : 1
  const yPad = (rawMax - rawMin) * 0.16 || 1
  const yMin = metric === 'electronegativity' ? 0 : Math.max(0, rawMin - yPad)
  const yMax = metric === 'electronegativity' ? 4.4 : rawMax + yPad
  const mapPX = (idx: number) => PL + (idx / (trend.points.length - 1)) * (PW - PL - PR)
  const mapPY = (v: number) => PH - PB - ((v - yMin) / (yMax - yMin || 1)) * (PH - PT - PB)

  // Build main polyline (excluding noble gas for radius & electronegativity)
  const mainSegments: string[] = []
  let activeSeg: string[] = []
  trend.points.forEach((pt, idx) => {
    if (pt.value === null || (metric === 'radius' && pt.isNobleGas)) {
      if (activeSeg.length) {
        mainSegments.push(activeSeg.join(' '))
        activeSeg = []
      }
      return
    }
    const cmd = activeSeg.length === 0 ? 'M' : 'L'
    activeSeg.push(`${cmd}${mapPX(idx).toFixed(1)},${mapPY(pt.value).toFixed(1)}`)
  })
  if (activeSeg.length) mainSegments.push(activeSeg.join(' '))

  // Optional dashed connector to noble gas van der Waals radius
  const lastMain = trend.points[trend.points.length - 2]
  const lastNoble = trend.points[trend.points.length - 1]
  const hasVdWDash =
    metric === 'radius' &&
    lastMain?.value !== null &&
    lastNoble?.value !== null &&
    lastNoble?.isNobleGas

  return (
    <div className="slab">
      <div className="slab-head">
        <strong>物质结构与元素周期律实验室</strong>
        <small>VSEPR 2.5D 构型 · 周期趋势与价电子轨道</small>
      </div>

      <PredictBar
        question="为什么 CH₄、NH₃、H₂O 的中心原子均为 sp³ 杂化，但键角却依次减小（109.5° → 107° → 104.5°）？"
        options={['孤电子对数依次增加，排斥更强', '中心原子半径依次变大', '成键电子对数依次增加']}
        correctIndex={0}
        explanation="价层电子对互斥强度满足 lp–lp > lp–bp > bp–bp。三者价层电子对总数均为 4，孤电子对分别为 0、1、2 对，因此对成键电子对的压缩逐渐增强。"
      />

      <div className="slab-presets" role="group" aria-label="子实验切换">
        <button
          type="button"
          className="slab-chip"
          aria-pressed={subMode === 'vsepr'}
          onClick={() => setSubMode('vsepr')}
        >
          VSEPR 构型与杂化 (sp/sp²/sp³)
        </button>
        <button
          type="button"
          className="slab-chip"
          aria-pressed={subMode === 'periodic'}
          onClick={() => setSubMode('periodic')}
        >
          周期律趋势与价电子轨道
        </button>
      </div>

      {subMode === 'vsepr' && (
        <>
          <div className="slab-presets" role="group" aria-label="选择分子或离子">
            {VSEPR_MOLECULES.map(m => (
              <button
                key={m.id}
                type="button"
                className="slab-chip"
                aria-pressed={moleculeId === m.id}
                onClick={() => setMoleculeId(m.id)}
              >
                {m.formula}
              </button>
            ))}
          </div>

          <div className="slab-canvas">
            <svg viewBox={`0 0 ${VW} ${VH}`} aria-label={`${mol.formula} 的 2.5D VSEPR 构型图`}>
              <defs>
                <radialGradient id="vsepr-lp-grad" cx="50%" cy="50%" r="55%">
                  <stop offset="0%" stopColor="var(--slab-curve-c)" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="var(--slab-curve-c)" stopOpacity="0.1" />
                </radialGradient>
              </defs>

              {/* Title badge */}
              <text x="16" y="24" fill="var(--slab-text)" fontSize="13" fontWeight="700">
                {mol.formula}（{mol.name}） · {mol.molecularGeometry}
              </text>
              <text x={VW - 16} y="24" textAnchor="end" fill="var(--slab-accent)" fontSize="12.5" fontWeight="700">
                键角 {mol.bondAngleText}
              </text>

              {/* Subtle 3D reference ring for tetrahedral/planar feel */}
              <circle
                cx={VCX}
                cy={VCY}
                r="98"
                fill="none"
                stroke="var(--slab-grid)"
                strokeWidth="1"
                strokeDasharray="4 4"
              />

              {/* Bond angle cue arc for simple planar/bent/linear */}
              {mol.id === 'CO2' && (
                <path
                  d={`M ${VCX - 42} ${VCY} A 42 42 0 0 1 ${VCX + 42} ${VCY}`}
                  fill="none"
                  stroke="var(--slab-ok)"
                  strokeWidth="1.6"
                  strokeDasharray="3 3"
                />
              )}
              {mol.id === 'CO2' && (
                <text x={VCX} y={VCY - 48} textAnchor="middle" fill="var(--slab-ok)" fontSize="11" fontWeight="700">
                  180°
                </text>
              )}
              {mol.id === 'BF3' && (
                <>
                  <path
                    d={`M ${VCX} ${VCY - 40} A 40 40 0 0 1 ${VCX + 34.6} ${VCY + 20}`}
                    fill="none"
                    stroke="var(--slab-ok)"
                    strokeWidth="1.6"
                    strokeDasharray="3 3"
                  />
                  <text x={VCX + 46} y={VCY - 12} fill="var(--slab-ok)" fontSize="11" fontWeight="700">
                    120°
                  </text>
                </>
              )}
              {(mol.id === 'SO2' || mol.id === 'H2O') && (
                <>
                  <path
                    d={`M ${VCX - 32} ${VCY + 24} A 40 40 0 0 0 ${VCX + 32} ${VCY + 24}`}
                    fill="none"
                    stroke="var(--slab-curve-b)"
                    strokeWidth="1.8"
                  />
                  <text x={VCX} y={VCY + 56} textAnchor="middle" fill="var(--slab-curve-b)" fontSize="11.5" fontWeight="700">
                    {mol.bondAngleText}
                  </text>
                </>
              )}

              {/* Lone pair lobes */}
              {mol.lonePairCoords.map(lp => {
                const rad = (lp.angleDeg * Math.PI) / 180
                const lx = VCX + Math.cos(rad) * lp.distance
                const ly = VCY + Math.sin(rad) * lp.distance
                const rot = lp.angleDeg + 90
                return (
                  <g key={lp.id} transform={`translate(${lx.toFixed(1)}, ${ly.toFixed(1)}) rotate(${rot})`}>
                    <ellipse
                      cx="0"
                      cy="0"
                      rx="18"
                      ry="28"
                      fill="url(#vsepr-lp-grad)"
                      stroke="var(--slab-curve-c)"
                      strokeWidth="1.3"
                      strokeDasharray="3 2"
                    />
                    <circle cx="-5.5" cy="-6" r="3" fill="var(--slab-curve-c)" />
                    <circle cx="5.5" cy="-6" r="3" fill="var(--slab-curve-c)" />
                  </g>
                )
              })}

              {/* Bonds */}
              {mol.bonds.map(b => renderBond(b, VCX, VCY))}

              {/* Ligand atoms */}
              {mol.bonds.map(b => (
                <g key={`atom-${b.id}`}>
                  <circle
                    cx={VCX + b.x}
                    cy={VCY + b.y}
                    r="16.5"
                    fill="var(--slab-bg-2)"
                    stroke="var(--slab-curve-a)"
                    strokeWidth="2"
                  />
                  <text
                    x={VCX + b.x}
                    y={VCY + b.y + 4.5}
                    textAnchor="middle"
                    fill="var(--slab-text)"
                    fontSize="12.5"
                    fontWeight="700"
                  >
                    {b.label}
                  </text>
                </g>
              ))}

              {/* Central atom */}
              <circle
                cx={VCX}
                cy={VCY}
                r="21"
                fill="var(--slab-accent-soft)"
                stroke="var(--slab-accent)"
                strokeWidth="2.4"
              />
              <text
                x={VCX}
                y={VCY + 5}
                textAnchor="middle"
                fill="var(--slab-accent)"
                fontSize="15"
                fontWeight="800"
              >
                {mol.centralAtom}
              </text>

              {/* Ion charge bracket for NH4+ */}
              {mol.chargeText && (
                <g>
                  <path
                    d={`M ${VCX - 118} 44 L ${VCX - 128} 44 L ${VCX - 128} 214 L ${VCX - 118} 214`}
                    fill="none"
                    stroke="var(--slab-muted)"
                    strokeWidth="1.6"
                  />
                  <path
                    d={`M ${VCX + 118} 44 L ${VCX + 128} 44 L ${VCX + 128} 214 L ${VCX + 118} 214`}
                    fill="none"
                    stroke="var(--slab-muted)"
                    strokeWidth="1.6"
                  />
                  <text x={VCX + 138} y="56" fill="var(--slab-accent)" fontSize="16" fontWeight="800">
                    {mol.chargeText}
                  </text>
                </g>
              )}

              {/* Bottom legend */}
              <g transform="translate(16, 246)">
                <line x1="0" y1="-4" x2="18" y2="-4" stroke="var(--slab-axis)" strokeWidth="2.4" />
                <text x="23" y="0" fill="var(--slab-muted)" fontSize="10.5">纸面键</text>
                <polygon points="72,-4 90,-8 90,0" fill="var(--slab-text)" />
                <text x="95" y="0" fill="var(--slab-muted)" fontSize="10.5">实楔（朝外）</text>
                <line x1="172" y1="-4" x2="190" y2="-4" stroke="var(--slab-muted)" strokeWidth="2" strokeDasharray="2 3" />
                <text x="195" y="0" fill="var(--slab-muted)" fontSize="10.5">虚楔（朝内）</text>
                <ellipse cx="278" cy="-4" rx="8" ry="5" fill="var(--slab-curve-c)" opacity="0.35" stroke="var(--slab-curve-c)" strokeWidth="1" />
                <text x="291" y="0" fill="var(--slab-muted)" fontSize="10.5">孤电子对 (lp)</text>
              </g>
            </svg>
          </div>

          {/* Side-by-side comparison trio bar */}
          <div className="slab-note" style={{ marginBottom: 10 }}>
            <strong style={{ display: 'block', marginBottom: 6 }}>经典等电子域对比：CH₄ (109.5°) &gt; NH₃ (≈107°) &gt; H₂O (≈104.5°)</strong>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
              {VSEPR_COMPARISON_TRIO.map(id => {
                const item = simulateVsepr(id)
                const active = moleculeId === id
                return (
                  <button
                    key={id}
                    type="button"
                    className="slab-chip"
                    aria-pressed={active}
                    onClick={() => setMoleculeId(id)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      padding: '7px 8px',
                      borderRadius: 'var(--radius-sm)',
                      gap: 2,
                    }}
                  >
                    <strong>{item.formula}</strong>
                    <span style={{ fontSize: 11.5 }}>{item.lonePairs} 对孤电子 · {item.bondAngleText}</span>
                    <span style={{ fontSize: 11, color: 'var(--slab-muted)' }}>{item.molecularGeometry}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">σ 成键 / 孤对<strong>{mol.bondingPairs} / {mol.lonePairs}</strong></div>
            <div className="slab-metric">电子域数 (SN)<strong>{mol.stericNumber}（{mol.electronGeometry}）</strong></div>
            <div className="slab-metric">杂化方式<strong>{mol.hybridization}</strong></div>
            <div className="slab-metric">实测/教材键角<strong>{mol.bondAngleText}</strong></div>
            <div className="slab-metric">分子极性<strong>{mol.polarityText}</strong></div>
          </div>

          <div className="slab-formula">
            <Formula value={mol.formulaLatex} />
          </div>
          <p className="slab-note">
            <strong>偶极解析：</strong>{mol.dipoleExplanation}<br />
            <strong>排斥规律：</strong>{mol.repulsionNote}
          </p>
        </>
      )}

      {subMode === 'periodic' && (
        <>
          <div className="slab-presets" role="group" aria-label="切换周期">
            <button
              type="button"
              className="slab-chip"
              aria-pressed={period === 2}
              onClick={() => handleSwitchPeriod(2)}
            >
              第 2 周期（Li – Ne）
            </button>
            <button
              type="button"
              className="slab-chip"
              aria-pressed={period === 3}
              onClick={() => handleSwitchPeriod(3)}
            >
              第 3 周期（Na – Ar）
            </button>
          </div>

          <div className="slab-presets" role="group" aria-label="切换周期性质">
            {METRIC_OPTIONS.map(opt => (
              <button
                key={opt.id}
                type="button"
                className="slab-chip"
                aria-pressed={metric === opt.id}
                onClick={() => setMetric(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="slab-canvas">
            <svg viewBox={`0 0 ${PW} ${PH}`} aria-label={`第${period}周期${trend.label}趋势图`}>
              {/* Horizontal grid */}
              {[0, 0.25, 0.5, 0.75, 1].map(frac => {
                const v = yMin + (yMax - yMin) * frac
                const gy = mapPY(v)
                return (
                  <g key={frac}>
                    <line x1={PL} y1={gy} x2={PW - PR} y2={gy} stroke="var(--slab-grid)" strokeWidth="1" />
                    <text x={PL - 8} y={gy + 4} textAnchor="end" fill="var(--slab-muted)" fontSize="10.5">
                      {metric === 'electronegativity' ? v.toFixed(1) : Math.round(v)}
                    </text>
                  </g>
                )
              })}

              {/* Axes */}
              <line x1={PL} y1={PH - PB} x2={PW - PR} y2={PH - PB} stroke="var(--slab-axis)" strokeWidth="1.5" />
              <line x1={PL} y1={PT} x2={PL} y2={PH - PB} stroke="var(--slab-axis)" strokeWidth="1.5" />
              <text x="16" y={PT - 8} fill="var(--slab-muted)" fontSize="10.5">
                {trend.label}（{trend.unit}）
              </text>

              {/* Main trend curve */}
              {mainSegments.map((d, i) => (
                <path key={i} d={d} fill="none" stroke="var(--slab-curve-a)" strokeWidth="2.4" />
              ))}

              {/* Dashed link to noble gas van der Waals radius */}
              {hasVdWDash && lastMain.value !== null && lastNoble.value !== null && (
                <line
                  x1={mapPX(trend.points.length - 2)}
                  y1={mapPY(lastMain.value)}
                  x2={mapPX(trend.points.length - 1)}
                  y2={mapPY(lastNoble.value)}
                  stroke="var(--slab-muted)"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
              )}

              {/* Anomaly highlight brackets for ionization */}
              {metric === 'ionization' &&
                anomalies.map(a => {
                  const i1 = trend.points.findIndex(p => p.symbol === a.higher)
                  const i2 = trend.points.findIndex(p => p.symbol === a.lower)
                  if (i1 < 0 || i2 < 0) return null
                  const p1 = trend.points[i1]
                  const p2 = trend.points[i2]
                  if (p1.value === null || p2.value === null) return null
                  const mx = (mapPX(i1) + mapPX(i2)) / 2
                  const my = Math.min(mapPY(p1.value), mapPY(p2.value)) - 22
                  return (
                    <g key={`${a.higher}-${a.lower}`}>
                      <line
                        x1={mapPX(i1)}
                        y1={mapPY(p1.value)}
                        x2={mapPX(i2)}
                        y2={mapPY(p2.value)}
                        stroke="var(--slab-curve-b)"
                        strokeWidth="3.2"
                      />
                      <text x={mx} y={Math.max(18, my)} textAnchor="middle" fill="var(--slab-curve-b)" fontSize="10.5" fontWeight="700">
                        {a.higher}&gt;{a.lower}
                      </text>
                    </g>
                  )
                })}

              {/* Element points */}
              {trend.points.map((pt, idx) => {
                const cx = mapPX(idx)
                const isSelected = pt.symbol === element.symbol
                return (
                  <g
                    key={pt.symbol}
                    style={{ cursor: 'pointer' }}
                    onClick={() => setSelectedSymbol(pt.symbol)}
                  >
                    {/* X axis label */}
                    <text
                      x={cx}
                      y={PH - PB + 16}
                      textAnchor="middle"
                      fill={isSelected ? 'var(--slab-accent)' : 'var(--slab-text)'}
                      fontSize={isSelected ? '12.5' : '11.5'}
                      fontWeight={isSelected ? '800' : '600'}
                    >
                      {pt.symbol}
                    </text>
                    <text x={cx} y={PH - PB + 29} textAnchor="middle" fill="var(--slab-muted)" fontSize="9.5">
                      Z={pt.atomicNumber}
                    </text>

                    {pt.value === null ? (
                      <text x={cx} y={PH - PB - 12} textAnchor="middle" fill="var(--slab-muted)" fontSize="10">
                        N/A
                      </text>
                    ) : (
                      <>
                        {isSelected && (
                          <line
                            x1={cx}
                            y1={mapPY(pt.value)}
                            x2={cx}
                            y2={PH - PB}
                            stroke="var(--slab-accent)"
                            strokeWidth="1.2"
                            strokeDasharray="3 3"
                          />
                        )}
                        <circle
                          cx={cx}
                          cy={mapPY(pt.value)}
                          r={isSelected ? 7.5 : 5.5}
                          fill={
                            metric === 'radius' && pt.isNobleGas
                              ? 'var(--slab-canvas)'
                              : pt.isAnomalyPeak
                                ? 'var(--slab-curve-b)'
                                : isSelected
                                  ? 'var(--slab-accent)'
                                  : 'var(--slab-curve-a)'
                          }
                          stroke={isSelected ? 'var(--slab-text)' : pt.isAnomalyPeak ? 'var(--slab-curve-b)' : 'var(--slab-curve-a)'}
                          strokeWidth={isSelected ? 2.4 : 2}
                        />
                        <text
                          x={cx}
                          y={
                            pt.isAnomalyDip
                              ? mapPY(pt.value) + 17
                              : Math.max(PT - 10, mapPY(pt.value) - 10)
                          }
                          textAnchor="middle"
                          fill={isSelected ? 'var(--slab-accent)' : 'var(--slab-text)'}
                          fontSize="10"
                          fontWeight={isSelected ? '700' : '500'}
                        >
                          {metric === 'electronegativity' ? pt.value.toFixed(2) : pt.value}
                        </text>
                      </>
                    )}
                  </g>
                )
              })}
            </svg>
          </div>

          <div className="slab-presets" role="group" aria-label="选择元素查看价电子轨道">
            {trend.points.map(pt => (
              <button
                key={pt.symbol}
                type="button"
                className="slab-chip"
                aria-pressed={element.symbol === pt.symbol}
                onClick={() => setSelectedSymbol(pt.symbol)}
                style={{ minHeight: 30, padding: '3px 10px', fontSize: 12 }}
              >
                {pt.symbol} ({pt.name})
              </button>
            ))}
          </div>

          {/* Valence orbital box diagram */}
          <div className="slab-canvas" style={{ padding: '10px 12px' }}>
            <svg viewBox="0 0 500 92" aria-label={`${element.symbol} 价电子轨道表示式`}>
              <text x="6" y="18" fill="var(--slab-text)" fontSize="12.5" fontWeight="700">
                {element.symbol}（{element.name}，Z={element.atomicNumber}，{element.groupLabel} 族） · 电子排布：{element.electronConfig}
              </text>
              {orbitalBoxes.map((box, idx) => {
                const bx = idx === 0 ? 18 : 96 + (idx - 1) * 56
                const by = 32
                return (
                  <g key={box.subshell}>
                    <rect
                      x={bx}
                      y={by}
                      width="48"
                      height="36"
                      rx="4"
                      fill="var(--slab-bg-2)"
                      stroke={idx === 0 ? 'var(--slab-curve-a)' : 'var(--slab-curve-b)'}
                      strokeWidth="1.8"
                    />
                    <text
                      x={bx + 24}
                      y={by + 25}
                      textAnchor="middle"
                      fill="var(--slab-text)"
                      fontSize="18"
                      fontWeight="700"
                    >
                      {box.arrows.join(' ')}
                    </text>
                    <text
                      x={bx + 24}
                      y={by + 51}
                      textAnchor="middle"
                      fill="var(--slab-muted)"
                      fontSize="10.5"
                      fontWeight="600"
                    >
                      {box.subshell}
                    </text>
                  </g>
                )
              })}
              <text x="292" y="54" fill="var(--slab-muted)" fontSize="11.5">
                价电子：{element.valenceShell}（遵循洪特规则优先分占↑）
              </text>
            </svg>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">原子半径<strong>{element.radiusPm} pm（{element.isNobleGas ? '范德华' : '主族'}）</strong></div>
            <div className="slab-metric">第一电离能 I₁<strong>{element.firstIonizationKj} kJ/mol</strong></div>
            <div className="slab-metric">电负性 χ<strong>{element.electronegativity === null ? 'N/A（稀有气体）' : element.electronegativity.toFixed(2)}</strong></div>
            <div className="slab-metric">核外电子排布<strong>{element.electronConfig}</strong></div>
          </div>

          <p className="slab-note">
            <strong>规律提示：</strong>{trend.caveat}
            {element.anomalyNote && (
              <>
                <br />
                <strong>反常解析：</strong>{element.anomalyNote}
              </>
            )}
          </p>
        </>
      )}
    </div>
  )
}
