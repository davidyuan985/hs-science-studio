import { useEffect, useMemo, useState } from 'react'
import { Formula } from '../../ui'
import type { LabComponentProps } from '../registry'
import { PredictBar } from '../PredictBar'
import {
  REGRESSION_PRESETS,
  simulateBinomialNormal,
  simulateMarkov,
  simulateRegression,
  type RegressionPresetId,
} from './probStatEngine'
import '../lab-shell.css'

type ProbStatSubMode = 'binomial-normal' | 'regression' | 'markov'

function parseSubMode(raw: unknown): ProbStatSubMode {
  if (raw === 'regression' || raw === 'markov' || raw === 'binomial-normal') return raw
  return 'binomial-normal'
}

export default function ProbStatLab({ lessonId, mode, preset, onSnapshot }: LabComponentProps) {
  const [subMode, setSubMode] = useState<ProbStatSubMode>(() => parseSubMode(preset?.subMode))

  // Binomial / Normal state
  const [nTrials, setNTrials] = useState(16)
  const [probP, setProbP] = useState(0.5)
  const [sigmaBand, setSigmaBand] = useState<1 | 2 | 3>(1)

  // Regression state
  const [regPresetId, setRegPresetId] = useState<RegressionPresetId>('positive')
  const [lastY, setLastY] = useState<number>(8.2)

  // Markov state
  const [p12, setP12] = useState(0.3)
  const [p21, setP21] = useState(0.5)
  const [p0State1, setP0State1] = useState(0.9)

  const binom = useMemo(
    () => simulateBinomialNormal({ n: nTrials, p: probP, sigmaBand }),
    [nTrials, probP, sigmaBand],
  )

  const activeRegPreset = useMemo(
    () => REGRESSION_PRESETS.find(item => item.id === regPresetId) ?? REGRESSION_PRESETS[0],
    [regPresetId],
  )

  const regPoints = useMemo(() => {
    const pts = activeRegPreset.points.map(pt => ({ ...pt }))
    if (pts.length > 0) {
      pts[pts.length - 1] = { ...pts[pts.length - 1], y: lastY }
    }
    return pts
  }, [activeRegPreset, lastY])

  const reg = useMemo(() => simulateRegression(regPoints), [regPoints])

  const markov = useMemo(
    () => simulateMarkov({ p12, p21, p0State1, steps: 15 }),
    [p12, p21, p0State1],
  )

  const selectRegPreset = (id: RegressionPresetId) => {
    setRegPresetId(id)
    const found = REGRESSION_PRESETS.find(item => item.id === id)
    if (found && found.points.length > 0) {
      setLastY(found.points[found.points.length - 1].y)
    }
  }

  useEffect(() => {
    if (subMode === 'binomial-normal') {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          subMode,
          n: binom.n,
          p: Number(binom.p.toFixed(2)),
          sigmaBand,
          mu: Number(binom.mu.toFixed(2)),
          variance: Number(binom.variance.toFixed(2)),
        },
        summary: `二项与正态逼近：B(${binom.n}, ${binom.p.toFixed(2)})，E(X)=${binom.mu.toFixed(2)}，D(X)=${binom.variance.toFixed(2)}，±${sigmaBand}σ 经验法则概率 ${binom.empiricalRule.probText}。`,
      })
    } else if (subMode === 'regression') {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          subMode,
          preset: regPresetId,
          lastY: Number(lastY.toFixed(1)),
          slope: Number(reg.slope.toFixed(3)),
          r: Number(reg.r.toFixed(3)),
          rSquared: Number(reg.rSquared.toFixed(3)),
        },
        summary: `一元线性回归(${activeRegPreset.label})：ŷ=${reg.slope.toFixed(2)}x+(${reg.intercept.toFixed(2)})，r=${reg.r.toFixed(3)}，R²=${reg.rSquared.toFixed(3)}。`,
      })
    } else {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          subMode,
          p12: Number(p12.toFixed(2)),
          p21: Number(p21.toFixed(2)),
          p0State1: Number(p0State1.toFixed(2)),
          pi1: Number(markov.pi1.toFixed(3)),
        },
        summary: `两状态马尔可夫链：p₁₂=${p12.toFixed(2)}，p₂₁=${p21.toFixed(2)} → 平稳分布 π₁=${markov.pi1.toFixed(3)}，π₂=${markov.pi2.toFixed(3)}。`,
      })
    }
  }, [subMode, binom, sigmaBand, regPresetId, lastY, reg, activeRegPreset.label, p12, p21, p0State1, markov, lessonId, mode, onSnapshot])

  // Binomial SVG geometry
  const BW = 540, BH = 250, BP_L = 46, BP_R = 20, BP_T = 22, BP_B = 34
  const maxY = Math.max(
    ...binom.bars.map(b => b.pmf),
    ...binom.normalCurve.map(pt => pt.y),
    0.05,
  ) * 1.15
  const bMapX = (x: number) => BP_L + ((x + 0.5) / (binom.n + 1)) * (BW - BP_L - BP_R)
  const bMapY = (y: number) => BH - BP_B - (y / maxY) * (BH - BP_T - BP_B)
  const barW = Math.max(3, ((BW - BP_L - BP_R) / (binom.n + 1)) * 0.72)

  const bandX1 = bMapX(Math.max(-0.5, binom.empiricalRule.lower))
  const bandX2 = bMapX(Math.min(binom.n + 0.5, binom.empiricalRule.upper))
  const normalPath = binom.normalCurve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'}${bMapX(pt.x).toFixed(1)},${bMapY(pt.y).toFixed(1)}`)
    .join(' ')

  // Regression SVG geometry
  const RW = 520, RH = 250, RP_L = 48, RP_R = 24, RP_T = 22, RP_B = 34
  const rxMin = 0, rxMax = 8, ryMin = 0, ryMax = 11
  const rMapX = (x: number) => RP_L + ((x - rxMin) / (rxMax - rxMin)) * (RW - RP_L - RP_R)
  const rMapY = (y: number) => RH - RP_B - ((Math.max(ryMin - 0.5, Math.min(ryMax + 0.5, y)) - ryMin) / (ryMax - ryMin)) * (RH - RP_T - RP_B)

  // Markov SVG geometry (state diagram top + convergence chart bottom)
  const MW = 560, MH = 270
  const mpL = 50, mpR = 24, mpT = 116, mpB = 32
  const mMapX = (n: number) => mpL + (n / 15) * (MW - mpL - mpR)
  const mMapY = (p: number) => MH - mpB - p * (MH - mpT - mpB)
  const markovPath = markov.steps
    .map((s, i) => `${i === 0 ? 'M' : 'L'}${mMapX(s.n).toFixed(1)},${mMapY(s.p1).toFixed(1)}`)
    .join(' ')

  return (
    <div className="slab">
      <div className="slab-head">
        <strong>概率分布、回归与马尔可夫链实验室</strong>
        <small>二项正态逼近 · 最小二乘残差 · 稳态收敛</small>
      </div>

      <PredictBar
        question="当一元线性回归中最后一个样本点 (xₙ, yₙ) 的纵坐标被大幅拉偏时，回归直线一定还会经过哪个点？"
        options={['第一个样本点 (x₁, y₁)', '样本中心点 (x̄, ȳ)', '坐标原点 (0, 0)']}
        correctIndex={1}
        explanation="由最小二乘正规方程可知 â = ȳ − b̂x̄，因此回归直线 ŷ = b̂x + â 恒过样本中心点 (x̄, ȳ)。不过异常点会把中心点自身拉动并显著改变斜率与 R²。"
      />

      <div className="slab-presets" role="group" aria-label="子实验切换">
        <button type="button" className="slab-chip" aria-pressed={subMode === 'binomial-normal'} onClick={() => setSubMode('binomial-normal')}>
          二项分布与正态 3σ
        </button>
        <button type="button" className="slab-chip" aria-pressed={subMode === 'regression'} onClick={() => setSubMode('regression')}>
          线性回归与残差
        </button>
        <button type="button" className="slab-chip" aria-pressed={subMode === 'markov'} onClick={() => setSubMode('markov')}>
          两状态马尔可夫链
        </button>
      </div>

      {subMode === 'binomial-normal' && (
        <>
          <div className="slab-presets" role="group" aria-label="正态原则区间">
            {([1, 2, 3] as const).map(b => (
              <button key={b} type="button" className="slab-chip" aria-pressed={sigmaBand === b} onClick={() => setSigmaBand(b)}>
                μ ± {b}σ（{b === 1 ? '68.27%' : b === 2 ? '95.45%' : '99.73%'}）
              </button>
            ))}
          </div>

          <div className="slab-canvas">
            <svg viewBox={`0 0 ${BW} ${BH}`} aria-label="二项分布柱状图与正态密度叠加图">
              {/* Band shading */}
              <rect
                x={bandX1}
                y={BP_T}
                width={Math.max(2, bandX2 - bandX1)}
                height={BH - BP_T - BP_B}
                fill="var(--slab-accent-soft)"
                opacity="0.6"
              />

              {/* Axes */}
              <line x1={BP_L} y1={BH - BP_B} x2={BW - BP_R} y2={BH - BP_B} stroke="var(--slab-axis)" strokeWidth="1.4" />
              <line x1={BP_L} y1={BP_T} x2={BP_L} y2={BH - BP_B} stroke="var(--slab-axis)" strokeWidth="1.4" />

              {/* Bars */}
              {binom.bars.map(bar => {
                const inside = bar.k >= binom.empiricalRule.lower - 1e-9 && bar.k <= binom.empiricalRule.upper + 1e-9
                const hPx = Math.max(0, BH - BP_B - bMapY(bar.pmf))
                return (
                  <rect
                    key={bar.k}
                    x={bMapX(bar.k) - barW / 2}
                    y={bMapY(bar.pmf)}
                    width={barW}
                    height={hPx}
                    rx="1.5"
                    fill={inside ? 'var(--slab-curve-a)' : 'var(--slab-muted)'}
                    opacity={inside ? '0.78' : '0.32'}
                  />
                )
              })}

              {/* X ticks */}
              {binom.bars
                .filter(b => binom.n <= 12 || b.k % 2 === 0)
                .map(b => (
                  <text key={'tx' + b.k} x={bMapX(b.k)} y={BH - BP_B + 15} textAnchor="middle" fill="var(--slab-muted)" fontSize="9.5">
                    {b.k}
                  </text>
                ))}

              {/* Normal PDF overlay */}
              <path d={normalPath} fill="none" stroke="var(--slab-curve-b)" strokeWidth="2.4" />

              {/* Mean line */}
              <line x1={bMapX(binom.mu)} y1={BP_T} x2={bMapX(binom.mu)} y2={BH - BP_B} stroke="var(--slab-ok)" strokeWidth="1.4" strokeDasharray="4 3" />
              <text x={bMapX(binom.mu)} y={BP_T - 6} textAnchor="middle" fill="var(--slab-ok)" fontSize="10.5" fontWeight="700">
                μ = {binom.mu.toFixed(1)}
              </text>

              {/* Y label */}
              <text x={BP_L - 6} y={BP_T + 8} textAnchor="end" fill="var(--slab-muted)" fontSize="9.5">{(maxY * 100).toFixed(0)}%</text>
              <text x={BP_L - 6} y={BH - BP_B + 3} textAnchor="end" fill="var(--slab-muted)" fontSize="9.5">0%</text>
            </svg>
          </div>

          <div className="slab-controls">
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>试验次数 n</span><b>{nTrials}</b></span>
              <input type="range" min={4} max={30} step={1} value={nTrials} onChange={e => setNTrials(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>成功概率 p</span><b>{probP.toFixed(2)}</b></span>
              <input type="range" min={0.1} max={0.9} step={0.05} value={probP} onChange={e => setProbP(Number(e.target.value))} />
            </label>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">期望 E(X) = np<strong>{binom.mu.toFixed(2)}</strong></div>
            <div className="slab-metric">方差 D(X) = np(1−p)<strong>{binom.variance.toFixed(2)}</strong></div>
            <div className="slab-metric">标准差 σ<strong>{binom.sigma.toFixed(2)}</strong></div>
            <div className="slab-metric">±{sigmaBand}σ 正态 / 离散<strong>{binom.empiricalRule.probText} / {(binom.empiricalRule.discreteProb * 100).toFixed(1)}%</strong></div>
          </div>

          <div className="slab-formula">
            <Formula value={`X \\sim B(${binom.n},\\,${binom.p.toFixed(2)}) \\approx N(${binom.mu.toFixed(2)},\\,${binom.sigma.toFixed(2)}^2)`} />
          </div>
          <p className="slab-note">{binom.normalApproxNote}。</p>
        </>
      )}

      {subMode === 'regression' && (
        <>
          <div className="slab-presets" role="group" aria-label="回归数据集预设">
            {REGRESSION_PRESETS.map(rp => (
              <button key={rp.id} type="button" className="slab-chip" aria-pressed={regPresetId === rp.id} onClick={() => selectRegPreset(rp.id)}>
                {rp.label}
              </button>
            ))}
          </div>

          <div className="slab-canvas">
            <svg viewBox={`0 0 ${RW} ${RH}`} aria-label="最小二乘线性回归与残差图">
              {[0, 2, 4, 6, 8].map(gx => (
                <g key={'rgx' + gx}>
                  <line x1={rMapX(gx)} y1={RP_T} x2={rMapX(gx)} y2={RH - RP_B} stroke="var(--slab-grid)" strokeWidth="1" />
                  <text x={rMapX(gx)} y={RH - RP_B + 15} textAnchor="middle" fill="var(--slab-muted)" fontSize="10.5">{gx}</text>
                </g>
              ))}
              {[0, 2, 4, 6, 8, 10].map(gy => (
                <g key={'rgy' + gy}>
                  <line x1={RP_L} y1={rMapY(gy)} x2={RW - RP_R} y2={rMapY(gy)} stroke="var(--slab-grid)" strokeWidth="1" />
                  <text x={RP_L - 7} y={rMapY(gy) + 4} textAnchor="end" fill="var(--slab-muted)" fontSize="10.5">{gy}</text>
                </g>
              ))}

              <line x1={RP_L} y1={RH - RP_B} x2={RW - RP_R} y2={RH - RP_B} stroke="var(--slab-axis)" strokeWidth="1.4" />
              <line x1={RP_L} y1={RP_T} x2={RP_L} y2={RH - RP_B} stroke="var(--slab-axis)" strokeWidth="1.4" />

              {/* Residual segments */}
              {reg.residuals.map((res, i) => (
                <line
                  key={'res' + i}
                  x1={rMapX(res.x)}
                  y1={rMapY(res.y)}
                  x2={rMapX(res.x)}
                  y2={rMapY(res.yHat)}
                  stroke="var(--slab-curve-b)"
                  strokeWidth="1.6"
                  strokeDasharray="3 2"
                />
              ))}

              {/* Regression line */}
              <line
                x1={rMapX(0.4)}
                y1={rMapY(reg.slope * 0.4 + reg.intercept)}
                x2={rMapX(7.6)}
                y2={rMapY(reg.slope * 7.6 + reg.intercept)}
                stroke="var(--slab-curve-a)"
                strokeWidth="2.6"
              />

              {/* Scatter points */}
              {reg.points.map((pt, i) => {
                const isLast = i === reg.points.length - 1
                return (
                  <circle
                    key={'pt' + i}
                    cx={rMapX(pt.x)}
                    cy={rMapY(pt.y)}
                    r={isLast ? 6.2 : 4.6}
                    fill={isLast ? 'var(--slab-warn)' : 'var(--slab-curve-c)'}
                    stroke="var(--slab-bg)"
                    strokeWidth="1.6"
                  />
                )
              })}

              {/* Centroid (xBar, yBar) */}
              <circle cx={rMapX(reg.xBar)} cy={rMapY(reg.yBar)} r="6" fill="none" stroke="var(--slab-ok)" strokeWidth="2.2" />
              <line x1={rMapX(reg.xBar) - 9} y1={rMapY(reg.yBar)} x2={rMapX(reg.xBar) + 9} y2={rMapY(reg.yBar)} stroke="var(--slab-ok)" strokeWidth="1.5" />
              <text x={rMapX(reg.xBar) + 10} y={rMapY(reg.yBar) - 8} fill="var(--slab-ok)" fontSize="10.5" fontWeight="700">
                (x̄, ȳ)=({reg.xBar.toFixed(1)}, {reg.yBar.toFixed(1)})
              </text>
            </svg>
          </div>

          <div className="slab-controls">
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>微调末点 (x=7) 的 y 值</span><b>{lastY.toFixed(1)}</b></span>
              <input type="range" min={0.5} max={10.5} step={0.1} value={lastY} onChange={e => setLastY(Number(e.target.value))} />
            </label>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">斜率 b̂ / 截距 â<strong>{reg.slope.toFixed(3)} / {reg.intercept.toFixed(2)}</strong></div>
            <div className="slab-metric">相关系数 r<strong>{reg.r.toFixed(3)}</strong></div>
            <div className="slab-metric">决定系数 R²<strong>{reg.rSquared.toFixed(3)}</strong></div>
            <div className="slab-metric">残差平方和 SSE<strong>{reg.sse.toFixed(2)}</strong></div>
          </div>

          <div className="slab-formula">
            <Formula value={`\\hat{y} = ${reg.slope.toFixed(2)}x ${reg.intercept >= 0 ? '+' : '-'} ${Math.abs(reg.intercept).toFixed(2)},\\quad R^2 = ${reg.rSquared.toFixed(3)}`} />
          </div>
          <p className="slab-note">{activeRegPreset.description}；当前判定：{reg.fitText}。虚线为各点残差 eᵢ = yᵢ − ŷᵢ，黄色大点为可拖动末点。</p>
        </>
      )}

      {subMode === 'markov' && (
        <>
          <div className="slab-canvas">
            <svg viewBox={`0 0 ${MW} ${MH}`} aria-label="两状态马尔可夫链转移图与收敛曲线">
              <defs>
                <marker id="mkArrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
                  <path d="M0,0 L8,3 L0,6 Z" fill="var(--slab-accent)" />
                </marker>
              </defs>

              {/* State diagram (top) */}
              <circle cx={190} cy={52} r={24} fill="var(--slab-accent-soft)" stroke="var(--slab-curve-a)" strokeWidth="2.2" />
              <text x={190} y={56} textAnchor="middle" fill="var(--slab-text)" fontSize="12" fontWeight="700">状态 1</text>

              <circle cx={370} cy={52} r={24} fill="var(--slab-warn-soft)" stroke="var(--slab-curve-b)" strokeWidth="2.2" />
              <text x={370} y={56} textAnchor="middle" fill="var(--slab-text)" fontSize="12" fontWeight="700">状态 2</text>

              {/* Self loops */}
              <path d="M168,38 C135,10 135,92 168,66" fill="none" stroke="var(--slab-muted)" strokeWidth="1.5" />
              <text x={126} y={56} textAnchor="end" fill="var(--slab-muted)" fontSize="10.5">1−p₁₂={markov.p11.toFixed(2)}</text>

              <path d="M392,38 C425,10 425,92 392,66" fill="none" stroke="var(--slab-muted)" strokeWidth="1.5" />
              <text x={434} y={56} textAnchor="start" fill="var(--slab-muted)" fontSize="10.5">1−p₂₁={markov.p22.toFixed(2)}</text>

              {/* Cross arrows */}
              <path d="M214,42 Q280,14 344,42" fill="none" stroke="var(--slab-accent)" strokeWidth="1.8" markerEnd="url(#mkArrow)" />
              <text x={280} y={24} textAnchor="middle" fill="var(--slab-accent)" fontSize="10.5" fontWeight="700">p₁₂ = {p12.toFixed(2)}</text>

              <path d="M346,62 Q280,90 216,62" fill="none" stroke="var(--slab-accent)" strokeWidth="1.8" markerEnd="url(#mkArrow)" />
              <text x={280} y={88} textAnchor="middle" fill="var(--slab-accent)" fontSize="10.5" fontWeight="700">p₂₁ = {p21.toFixed(2)}</text>

              {/* Divider */}
              <line x1={18} y1={100} x2={MW - 18} y2={100} stroke="var(--slab-border)" strokeWidth="1" />

              {/* Convergence plot (bottom) */}
              {[0, 0.25, 0.5, 0.75, 1].map(gv => (
                <g key={'mgv' + gv}>
                  <line x1={mpL} y1={mMapY(gv)} x2={MW - mpR} y2={mMapY(gv)} stroke="var(--slab-grid)" strokeWidth="1" />
                  <text x={mpL - 7} y={mMapY(gv) + 4} textAnchor="end" fill="var(--slab-muted)" fontSize="10">{gv.toFixed(2)}</text>
                </g>
              ))}
              {[0, 3, 6, 9, 12, 15].map(gn => (
                <text key={'mgn' + gn} x={mMapX(gn)} y={MH - mpB + 15} textAnchor="middle" fill="var(--slab-muted)" fontSize="10">n={gn}</text>
              ))}
              <line x1={mpL} y1={MH - mpB} x2={MW - mpR} y2={MH - mpB} stroke="var(--slab-axis)" strokeWidth="1.4" />
              <line x1={mpL} y1={mpT} x2={mpL} y2={MH - mpB} stroke="var(--slab-axis)" strokeWidth="1.4" />

              {/* Stationary distribution line */}
              <line x1={mpL} y1={mMapY(markov.pi1)} x2={MW - mpR} y2={mMapY(markov.pi1)} stroke="var(--slab-ok)" strokeWidth="1.6" strokeDasharray="5 4" />
              <text x={MW - mpR - 4} y={Math.max(mpT + 10, mMapY(markov.pi1) - 6)} textAnchor="end" fill="var(--slab-ok)" fontSize="10.5" fontWeight="700">
                π₁ = {markov.pi1.toFixed(3)}
              </text>

              {/* P_n(1) trajectory */}
              <path d={markovPath} fill="none" stroke="var(--slab-curve-a)" strokeWidth="2.5" />
              {markov.steps.map(s => (
                <circle key={s.n} cx={mMapX(s.n)} cy={mMapY(s.p1)} r="3.4" fill="var(--slab-curve-a)" stroke="var(--slab-bg)" strokeWidth="1" />
              ))}
            </svg>
          </div>

          <div className="slab-controls">
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>转移概率 p₁₂ (1→2)</span><b>{p12.toFixed(2)}</b></span>
              <input type="range" min={0.05} max={0.95} step={0.05} value={p12} onChange={e => setP12(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>转移概率 p₂₁ (2→1)</span><b>{p21.toFixed(2)}</b></span>
              <input type="range" min={0.05} max={0.95} step={0.05} value={p21} onChange={e => setP21(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>初始概率 P₀(1)</span><b>{p0State1.toFixed(2)}</b></span>
              <input type="range" min={0} max={1} step={0.05} value={p0State1} onChange={e => setP0State1(Number(e.target.value))} />
            </label>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">稳态 π₁<strong>{markov.pi1.toFixed(3)}</strong></div>
            <div className="slab-metric">稳态 π₂<strong>{markov.pi2.toFixed(3)}</strong></div>
            <div className="slab-metric">次特征值 λ₂<strong>{markov.lambda2.toFixed(2)}</strong></div>
            <div className="slab-metric">近似收敛步数<strong>n ≈ {markov.convergedStep}</strong></div>
          </div>

          <div className="slab-formula">
            <Formula value={`\\pi_1 = \\frac{p_{21}}{p_{12}+p_{21}} = \\frac{${p21.toFixed(2)}}{${(p12 + p21).toFixed(2)}} = ${markov.pi1.toFixed(3)},\\quad P_{n+1}(1) = (1-p_{12}-p_{21})P_n(1)+p_{21}`} />
          </div>
          <p className="slab-note">
            无论初始概率 P₀(1) 取何值，只要 p₁₂, p₂₁ ∈ (0,1)，状态概率都将趋于同一平稳分布 π₁；当 λ₂ = 1 − p₁₂ − p₂₁ &lt; 0 时呈振荡收敛。
          </p>
        </>
      )}
    </div>
  )
}
