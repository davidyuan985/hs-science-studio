import { useEffect, useMemo, useState } from 'react'
import { Formula } from '../../ui'
import type { LabComponentProps } from '../registry'
import { PredictBar } from '../PredictBar'
import {
  simulateExpLog,
  simulateNike,
  simulateQuadInterval,
  simulateTrigWave,
} from './funcTrigEngine'
import '../lab-shell.css'

type FuncTrigSubMode = 'quad-ineq' | 'trig-wave' | 'exp-log'
type QuadViewMode = 'quad' | 'nike'

function parseSubMode(raw: unknown): FuncTrigSubMode {
  if (raw === 'trig-wave' || raw === 'exp-log' || raw === 'quad-ineq') return raw
  return 'quad-ineq'
}

export default function FuncTrigLab({ lessonId, mode, preset, onSnapshot }: LabComponentProps) {
  const [subMode, setSubMode] = useState<FuncTrigSubMode>(() => parseSubMode(preset?.subMode))

  // Quad & Nike state
  const [quadView, setQuadView] = useState<QuadViewMode>('quad')
  const [a, setA] = useState(1)
  const [h, setH] = useState(0.5)
  const [k, setK] = useState(-1.5)
  const [boundL, setBoundL] = useState(-1.5)
  const [boundR, setBoundR] = useState(2.5)
  const [nikeP, setNikeP] = useState(2.0)

  // Trig state
  const [amp, setAmp] = useState(1.2)
  const [omega, setOmega] = useState(1.0)
  const [phi, setPhi] = useState(0.0)
  const [offsetB, setOffsetB] = useState(0.0)
  const [theta, setTheta] = useState(1.05)

  // Exp-Log state
  const [base, setBase] = useState(2.0)
  const [shiftC, setShiftC] = useState(1.2)

  const quad = useMemo(
    () => simulateQuadInterval({ a, h, k, L: boundL, R: boundR }),
    [a, h, k, boundL, boundR],
  )
  const nike = useMemo(() => simulateNike({ p: nikeP }), [nikeP])
  const trig = useMemo(
    () => simulateTrigWave({ A: amp, omega, phi, B: offsetB, theta }),
    [amp, omega, phi, offsetB, theta],
  )
  const expLog = useMemo(() => simulateExpLog({ base, c: shiftC }), [base, shiftC])

  useEffect(() => {
    if (subMode === 'quad-ineq') {
      if (quadView === 'quad') {
        onSnapshot?.({
          mode,
          lessonId,
          params: {
            subMode,
            view: 'quad',
            a: Number(a.toFixed(2)),
            h: Number(h.toFixed(2)),
            k: Number(k.toFixed(2)),
            L: Number(quad.L.toFixed(2)),
            R: Number(quad.R.toFixed(2)),
            axisCase: quad.axisCase,
            minVal: Number(quad.minValue.toFixed(2)),
            maxVal: Number(quad.maxValue.toFixed(2)),
          },
          summary: `二次函数闭区间：f(x)=${a.toFixed(1)}(x−${h.toFixed(1)})²+(${k.toFixed(1)}) 在 [${quad.L.toFixed(1)}, ${quad.R.toFixed(1)}] 属 ${quad.axisCase}，最小值 ${quad.minValue.toFixed(2)}，最大值 ${quad.maxValue.toFixed(2)}。`,
        })
      } else {
        onSnapshot?.({
          mode,
          lessonId,
          params: {
            subMode,
            view: 'nike',
            p: Number(nike.p.toFixed(2)),
            minX: Number(nike.minX.toFixed(2)),
            minY: Number(nike.minY.toFixed(2)),
          },
          summary: `对勾函数：y = x + ${nike.p.toFixed(2)}/x (x>0) 在 (${nike.minX.toFixed(2)}, ${nike.minY.toFixed(2)}) 取均值不等式最小值。`,
        })
      }
    } else if (subMode === 'trig-wave') {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          subMode,
          A: Number(amp.toFixed(2)),
          omega: Number(omega.toFixed(2)),
          phi: Number(phi.toFixed(2)),
          B: Number(offsetB.toFixed(2)),
          theta: Number(theta.toFixed(2)),
          period: Number(trig.period.toFixed(2)),
        },
        summary: `三角函数联动：T=${trig.period.toFixed(2)}，相位平移=${trig.phaseShift.toFixed(2)}，最值 [${trig.minValue.toFixed(2)}, ${trig.maxValue.toFixed(2)}]，sinθ=${trig.sinTheta.toFixed(2)}。`,
      })
    } else {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          subMode,
          base: Number(expLog.base.toFixed(2)),
          c: Number(shiftC.toFixed(2)),
          monotonicity: expLog.monotonicity,
          zeroCount: expLog.zeroCount,
        },
        summary: `指对对称与零点：a=${expLog.base.toFixed(2)}（${expLog.monotonicityText}），aˣ − x − (${shiftC.toFixed(2)}) = 0 共有 ${expLog.zeroCount} 个实根。`,
      })
    }
  }, [subMode, quadView, a, h, k, quad, nike, amp, omega, phi, offsetB, theta, trig, expLog, shiftC, lessonId, mode, onSnapshot])

  const handleBaseChange = (raw: number) => {
    if (Math.abs(raw - 1) < 0.08) {
      setBase(raw >= base ? 1.1 : 0.9)
    } else {
      setBase(raw)
    }
  }

  // Quad SVG helpers
  const QW = 520, QH = 250, QP_L = 44, QP_R = 24, QP_T = 22, QP_B = 34
  const qxMin = -5, qxMax = 5, qyMin = -5, qyMax = 7
  const qMapX = (x: number) => QP_L + ((x - qxMin) / (qxMax - qxMin)) * (QW - QP_L - QP_R)
  const qMapY = (y: number) => QH - QP_B - ((Math.max(qyMin - 1, Math.min(qyMax + 1, y)) - qyMin) / (qyMax - qyMin)) * (QH - QP_T - QP_B)
  const makePath = (pts: Array<{ x: number; y: number }>, mx: (x: number) => number, my: (y: number) => number) =>
    pts.map((pt, i) => `${i === 0 ? 'M' : 'L'}${mx(pt.x).toFixed(1)},${my(pt.y).toFixed(1)}`).join(' ')

  // Nike SVG helpers
  const nxMin = 0, nxMax = 6, nyMin = 0, nyMax = 9
  const nMapX = (x: number) => QP_L + ((x - nxMin) / (nxMax - nxMin)) * (QW - QP_L - QP_R)
  const nMapY = (y: number) => QH - QP_B - ((Math.max(0, Math.min(nyMax + 0.5, y)) - nyMin) / (nyMax - nyMin)) * (QH - QP_T - QP_B)

  // Trig SVG helpers (unit circle left + wave right)
  const TW = 600, TH = 250
  const ccx = 95, ccy = 126, cr = 72
  const wx0 = 212, wx1 = 578, wyMid = 126, wyScale = 44
  const txMin = -Math.PI, txMax = 3 * Math.PI
  const tMapX = (x: number) => wx0 + ((x - txMin) / (txMax - txMin)) * (wx1 - wx0)
  const tMapY = (y: number) => Math.max(18, Math.min(TH - 24, wyMid - y * wyScale))
  const waveDotVisible = trig.waveX >= txMin && trig.waveX <= txMax
  const circPtX = ccx + trig.cosTheta * cr
  const circPtY = ccy - trig.sinTheta * cr

  // Exp-Log SVG helpers
  const EW = 520, EH = 260, EP_L = 44, EP_R = 24, EP_T = 22, EP_B = 34
  const exMin = -3, exMax = 5, eyMin = -3, eyMax = 5
  const eMapX = (x: number) => EP_L + ((x - exMin) / (exMax - exMin)) * (EW - EP_L - EP_R)
  const eMapY = (y: number) => EH - EP_B - ((Math.max(eyMin - 0.8, Math.min(eyMax + 0.8, y)) - eyMin) / (eyMax - eyMin)) * (EH - EP_T - EP_B)

  const rootsText = expLog.roots.length ? expLog.roots.map(r => r.toFixed(2)).join(', ') : '无'

  return (
    <div className="slab">
      <div className="slab-head">
        <strong>函数、三角与指对零点实验室</strong>
        <small>闭区间最值 · 单位圆波形联动 · 反函数与二分求根</small>
      </div>

      <PredictBar
        question="当指数/对数函数的底数从 a > 1 降到 0 < a < 1 时，方程 aˣ − x − c = 0 的实根个数规律会怎样变化？"
        options={['仍可能 0 / 1 / 2 个', '恒为恰好 1 个实根', '一定没有实根']}
        correctIndex={1}
        explanation="0 < a < 1 时，g'(x) = aˣ·ln a − 1 < 0 恒成立，因此 g(x) = aˣ − x − c 在 ℝ 上严格递减且值域为 ℝ，对任意 c 都恰好有 1 个实根。"
      />

      <div className="slab-presets" role="group" aria-label="子实验切换">
        <button type="button" className="slab-chip" aria-pressed={subMode === 'quad-ineq'} onClick={() => setSubMode('quad-ineq')}>
          二次区间与对勾函数
        </button>
        <button type="button" className="slab-chip" aria-pressed={subMode === 'trig-wave'} onClick={() => setSubMode('trig-wave')}>
          单位圆与三角波形
        </button>
        <button type="button" className="slab-chip" aria-pressed={subMode === 'exp-log'} onClick={() => setSubMode('exp-log')}>
          指对对称与零点
        </button>
      </div>

      {subMode === 'quad-ineq' && (
        <>
          <div className="slab-presets" role="group" aria-label="二次/对勾切换">
            <button type="button" className="slab-chip" aria-pressed={quadView === 'quad'} onClick={() => setQuadView('quad')}>
              二次函数闭区间 [L, R]
            </button>
            <button type="button" className="slab-chip" aria-pressed={quadView === 'nike'} onClick={() => setQuadView('nike')}>
              对勾函数 y = x + p/x
            </button>
          </div>

          {quadView === 'quad' ? (
            <>
              <div className="slab-canvas">
                <svg viewBox={`0 0 ${QW} ${QH}`} aria-label="二次函数闭区间最值图">
                  {[-4, -2, 0, 2, 4].map(gx => (
                    <g key={'qgx' + gx}>
                      <line x1={qMapX(gx)} y1={QP_T} x2={qMapX(gx)} y2={QH - QP_B} stroke="var(--slab-grid)" strokeWidth="1" />
                      <text x={qMapX(gx)} y={QH - QP_B + 15} textAnchor="middle" fill="var(--slab-muted)" fontSize="10.5">{gx}</text>
                    </g>
                  ))}
                  {[-4, -2, 0, 2, 4, 6].map(gy => (
                    <g key={'qgy' + gy}>
                      <line x1={QP_L} y1={qMapY(gy)} x2={QW - QP_R} y2={qMapY(gy)} stroke="var(--slab-grid)" strokeWidth="1" />
                      <text x={QP_L - 7} y={qMapY(gy) + 4} textAnchor="end" fill="var(--slab-muted)" fontSize="10.5">{gy}</text>
                    </g>
                  ))}

                  {/* Shaded [L, R] interval */}
                  <rect
                    x={qMapX(quad.L)}
                    y={QP_T}
                    width={Math.max(2, qMapX(quad.R) - qMapX(quad.L))}
                    height={QH - QP_T - QP_B}
                    fill="var(--slab-accent-soft)"
                    opacity="0.45"
                  />

                  {/* Axes */}
                  <line x1={QP_L} y1={qMapY(0)} x2={QW - QP_R} y2={qMapY(0)} stroke="var(--slab-axis)" strokeWidth="1.4" />
                  <line x1={qMapX(0)} y1={QP_T} x2={qMapX(0)} y2={QH - QP_B} stroke="var(--slab-axis)" strokeWidth="1.4" />

                  {/* Symmetry axis */}
                  <line x1={qMapX(h)} y1={QP_T} x2={qMapX(h)} y2={QH - QP_B} stroke="var(--slab-warn)" strokeWidth="1.4" strokeDasharray="5 4" />
                  <text x={Math.min(QW - QP_R - 4, Math.max(QP_L + 4, qMapX(h) + 5))} y={QP_T + 12} fill="var(--slab-warn)" fontSize="10.5" fontWeight="650">
                    x = {h.toFixed(1)}
                  </text>

                  {/* Full parabola & highlighted interval segment */}
                  <path d={makePath(quad.sampleAll, qMapX, qMapY)} fill="none" stroke="var(--slab-muted)" strokeWidth="1.5" opacity="0.55" />
                  <path d={makePath(quad.sampleSeg, qMapX, qMapY)} fill="none" stroke="var(--slab-curve-a)" strokeWidth="3" />

                  {/* Vertex, Min, Max markers */}
                  <circle cx={qMapX(h)} cy={qMapY(k)} r="4.5" fill="var(--slab-warn)" stroke="var(--slab-bg)" strokeWidth="1.5" />
                  <circle cx={qMapX(quad.minPoint.x)} cy={qMapY(quad.minPoint.y)} r="5.5" fill="var(--slab-ok)" stroke="var(--slab-bg)" strokeWidth="1.6" />
                  <circle cx={qMapX(quad.maxPoint.x)} cy={qMapY(quad.maxPoint.y)} r="5.5" fill="var(--slab-curve-b)" stroke="var(--slab-bg)" strokeWidth="1.6" />

                  <text x={QP_L + 8} y={QH - QP_B - 8} fill="var(--slab-ok)" fontSize="10.5" fontWeight="650">
                    ● 最小值 ({quad.minPoint.x.toFixed(1)}, {quad.minPoint.y.toFixed(2)})
                  </text>
                  <text x={QW - QP_R - 8} y={QH - QP_B - 8} textAnchor="end" fill="var(--slab-curve-b)" fontSize="10.5" fontWeight="650">
                    ● 最大值 ({quad.maxPoint.x.toFixed(1)}, {quad.maxPoint.y.toFixed(2)})
                  </text>
                </svg>
              </div>

              <div className="slab-controls">
                <label className="slab-ctrl">
                  <span className="slab-ctrl-row"><span>开口系数 a</span><b>{a.toFixed(1)}</b></span>
                  <input type="range" min={-2} max={2} step={0.1} value={a} onChange={e => setA(Number(e.target.value))} />
                </label>
                <label className="slab-ctrl">
                  <span className="slab-ctrl-row"><span>对称轴 h</span><b>{h.toFixed(1)}</b></span>
                  <input type="range" min={-3.5} max={3.5} step={0.1} value={h} onChange={e => setH(Number(e.target.value))} />
                </label>
                <label className="slab-ctrl">
                  <span className="slab-ctrl-row"><span>顶点纵坐标 k</span><b>{k.toFixed(1)}</b></span>
                  <input type="range" min={-4} max={4} step={0.1} value={k} onChange={e => setK(Number(e.target.value))} />
                </label>
                <label className="slab-ctrl">
                  <span className="slab-ctrl-row"><span>左端点 L</span><b>{boundL.toFixed(1)}</b></span>
                  <input type="range" min={-4} max={3} step={0.1} value={boundL} onChange={e => setBoundL(Number(e.target.value))} />
                </label>
                <label className="slab-ctrl">
                  <span className="slab-ctrl-row"><span>右端点 R</span><b>{boundR.toFixed(1)}</b></span>
                  <input type="range" min={-3} max={4} step={0.1} value={boundR} onChange={e => setBoundR(Number(e.target.value))} />
                </label>
              </div>

              <div className="slab-metrics">
                <div className="slab-metric">轴与区间位置<strong>{quad.axisCase}</strong></div>
                <div className="slab-metric">区间最小值<strong>{quad.minValue.toFixed(2)} (x={quad.minPoint.x.toFixed(1)})</strong></div>
                <div className="slab-metric">区间最大值<strong>{quad.maxValue.toFixed(2)} (x={quad.maxPoint.x.toFixed(1)})</strong></div>
                <div className="slab-metric">区间中点 mid<strong>{quad.mid.toFixed(2)}</strong></div>
              </div>

              <div className="slab-formula">
                <Formula value={`f(x) = ${a.toFixed(1)}(x ${h >= 0 ? '-' : '+'} ${Math.abs(h).toFixed(1)})^2 ${k >= 0 ? '+' : '-'} ${Math.abs(k).toFixed(1)},\\quad x \\in [${quad.L.toFixed(1)},\\, ${quad.R.toFixed(1)}]`} />
              </div>
              <p className="slab-note">{quad.axisCaseText}；{quad.discriminantNote}。</p>
            </>
          ) : (
            <>
              <div className="slab-canvas">
                <svg viewBox={`0 0 ${QW} ${QH}`} aria-label="对勾函数均值不等式图像">
                  {[0, 1, 2, 3, 4, 5, 6].map(gx => (
                    <g key={'ngx' + gx}>
                      <line x1={nMapX(gx)} y1={QP_T} x2={nMapX(gx)} y2={QH - QP_B} stroke="var(--slab-grid)" strokeWidth="1" />
                      <text x={nMapX(gx)} y={QH - QP_B + 15} textAnchor="middle" fill="var(--slab-muted)" fontSize="10.5">{gx}</text>
                    </g>
                  ))}
                  {[0, 2, 4, 6, 8].map(gy => (
                    <g key={'ngy' + gy}>
                      <line x1={QP_L} y1={nMapY(gy)} x2={QW - QP_R} y2={nMapY(gy)} stroke="var(--slab-grid)" strokeWidth="1" />
                      <text x={QP_L - 7} y={nMapY(gy) + 4} textAnchor="end" fill="var(--slab-muted)" fontSize="10.5">{gy}</text>
                    </g>
                  ))}
                  <line x1={QP_L} y1={nMapY(0)} x2={QW - QP_R} y2={nMapY(0)} stroke="var(--slab-axis)" strokeWidth="1.4" />
                  <line x1={nMapX(0)} y1={QP_T} x2={nMapX(0)} y2={QH - QP_B} stroke="var(--slab-axis)" strokeWidth="1.4" />

                  {/* Asymptote y = x */}
                  <line
                    x1={nMapX(0)}
                    y1={nMapY(0)}
                    x2={nMapX(nxMax)}
                    y2={nMapY(nxMax)}
                    stroke="var(--slab-warn)"
                    strokeWidth="1.5"
                    strokeDasharray="5 4"
                  />
                  <text x={nMapX(4.8)} y={nMapY(4.8) - 8} fill="var(--slab-warn)" fontSize="10.5" fontWeight="650">渐近线 y = x</text>

                  {/* Nike curve */}
                  <path d={makePath(nike.samples, nMapX, nMapY)} fill="none" stroke="var(--slab-curve-a)" strokeWidth="2.8" />

                  {/* Minimum point */}
                  <line x1={nMapX(nike.minX)} y1={nMapY(0)} x2={nMapX(nike.minX)} y2={nMapY(nike.minY)} stroke="var(--slab-ok)" strokeWidth="1.2" strokeDasharray="3 3" />
                  <line x1={nMapX(0)} y1={nMapY(nike.minY)} x2={nMapX(nike.minX)} y2={nMapY(nike.minY)} stroke="var(--slab-ok)" strokeWidth="1.2" strokeDasharray="3 3" />
                  <circle cx={nMapX(nike.minX)} cy={nMapY(nike.minY)} r="5.5" fill="var(--slab-ok)" stroke="var(--slab-bg)" strokeWidth="1.8" />
                  <text x={nMapX(nike.minX) + 8} y={nMapY(nike.minY) + 16} fill="var(--slab-ok)" fontSize="11" fontWeight="700">
                    ({nike.minX.toFixed(2)}, {nike.minY.toFixed(2)})
                  </text>
                </svg>
              </div>

              <div className="slab-controls">
                <label className="slab-ctrl">
                  <span className="slab-ctrl-row"><span>参数 p（p &gt; 0）</span><b>{nikeP.toFixed(2)}</b></span>
                  <input type="range" min={0.25} max={9} step={0.25} value={nikeP} onChange={e => setNikeP(Number(e.target.value))} />
                </label>
              </div>

              <div className="slab-metrics">
                <div className="slab-metric">取等横坐标 √p<strong>{nike.minX.toFixed(2)}</strong></div>
                <div className="slab-metric">最小值 2√p<strong>{nike.minY.toFixed(2)}</strong></div>
                <div className="slab-metric">斜渐近线<strong>y = x</strong></div>
                <div className="slab-metric">单调分界<strong>(0, √p] ↓, [√p, +∞) ↑</strong></div>
              </div>

              <div className="slab-formula">
                <Formula value={`y = x + \\frac{${nikeP.toFixed(2)}}{x} \\ge 2\\sqrt{${nikeP.toFixed(2)}} = ${nike.minY.toFixed(2)} \\quad (x > 0)`} />
              </div>
              <p className="slab-note">{nike.amgmText}。</p>
            </>
          )}
        </>
      )}

      {subMode === 'trig-wave' && (
        <>
          <div className="slab-canvas">
            <svg viewBox={`0 0 ${TW} ${TH}`} aria-label="单位圆与正弦波形联动图">
              {/* Unit circle panel */}
              <text x={ccx} y={20} textAnchor="middle" fill="var(--slab-text)" fontSize="11.5" fontWeight="700">单位圆 (cosθ, sinθ)</text>
              <line x1={ccx - cr - 14} y1={ccy} x2={ccx + cr + 14} y2={ccy} stroke="var(--slab-axis)" strokeWidth="1.2" />
              <line x1={ccx} y1={ccy - cr - 14} x2={ccx} y2={ccy + cr + 14} stroke="var(--slab-axis)" strokeWidth="1.2" />
              <circle cx={ccx} cy={ccy} r={cr} fill="none" stroke="var(--slab-curve-c)" strokeWidth="1.8" />
              <line x1={ccx} y1={ccy} x2={circPtX} y2={circPtY} stroke="var(--slab-accent)" strokeWidth="2.2" />
              <line x1={circPtX} y1={ccy} x2={circPtX} y2={circPtY} stroke="var(--slab-curve-b)" strokeWidth="2" strokeDasharray="3 3" />
              <circle cx={circPtX} cy={circPtY} r="5.5" fill="var(--slab-curve-b)" stroke="var(--slab-bg)" strokeWidth="1.6" />
              <text x={ccx} y={TH - 14} textAnchor="middle" fill="var(--slab-muted)" fontSize="10.5">
                θ = {theta.toFixed(2)} rad ({((theta * 180) / Math.PI).toFixed(0)}°)
              </text>

              {/* Divider */}
              <line x1={194} y1={14} x2={194} y2={TH - 14} stroke="var(--slab-border)" strokeWidth="1" />

              {/* Wave panel */}
              <text x={(wx0 + wx1) / 2} y={20} textAnchor="middle" fill="var(--slab-text)" fontSize="11.5" fontWeight="700">
                y = A sin(ωx + φ) + B
              </text>
              {[-Math.PI, 0, Math.PI, 2 * Math.PI, 3 * Math.PI].map((xv, i) => (
                <g key={'tx' + i}>
                  <line x1={tMapX(xv)} y1={32} x2={tMapX(xv)} y2={TH - 28} stroke="var(--slab-grid)" strokeWidth="1" />
                  <text x={tMapX(xv)} y={TH - 12} textAnchor="middle" fill="var(--slab-muted)" fontSize="10.5">
                    {['−π', '0', 'π', '2π', '3π'][i]}
                  </text>
                </g>
              ))}
              <line x1={wx0} y1={tMapY(0)} x2={wx1} y2={tMapY(0)} stroke="var(--slab-axis)" strokeWidth="1.3" />
              <line x1={wx0} y1={tMapY(offsetB)} x2={wx1} y2={tMapY(offsetB)} stroke="var(--slab-warn)" strokeWidth="1.1" strokeDasharray="4 4" />

              <path d={makePath(trig.samples, tMapX, tMapY)} fill="none" stroke="var(--slab-curve-a)" strokeWidth="2.5" />

              {waveDotVisible && (
                <>
                  <line
                    x1={tMapX(trig.waveX)}
                    y1={tMapY(0)}
                    x2={tMapX(trig.waveX)}
                    y2={tMapY(trig.waveY)}
                    stroke="var(--slab-curve-b)"
                    strokeWidth="1.4"
                    strokeDasharray="3 3"
                  />
                  <line
                    x1={wx0}
                    y1={tMapY(trig.waveY)}
                    x2={tMapX(trig.waveX)}
                    y2={tMapY(trig.waveY)}
                    stroke="var(--slab-curve-b)"
                    strokeWidth="1.1"
                    strokeDasharray="3 3"
                  />
                  <circle cx={tMapX(trig.waveX)} cy={tMapY(trig.waveY)} r="5.5" fill="var(--slab-curve-b)" stroke="var(--slab-bg)" strokeWidth="1.6" />
                </>
              )}
              {!waveDotVisible && (
                <text x={wx1 - 6} y={42} textAnchor="end" fill="var(--slab-warn)" fontSize="10.5">
                  对应点 x={trig.waveX.toFixed(2)} 在窗外
                </text>
              )}
            </svg>
          </div>

          <div className="slab-controls">
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>振幅 A</span><b>{amp.toFixed(1)}</b></span>
              <input type="range" min={0.3} max={2.0} step={0.1} value={amp} onChange={e => setAmp(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>角频率 ω</span><b>{omega.toFixed(2)}</b></span>
              <input type="range" min={0.5} max={2.5} step={0.05} value={omega} onChange={e => setOmega(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>初相 φ (rad)</span><b>{phi.toFixed(2)}</b></span>
              <input type="range" min={-3.14} max={3.14} step={0.1} value={phi} onChange={e => setPhi(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>偏置 B</span><b>{offsetB.toFixed(1)}</b></span>
              <input type="range" min={-1.2} max={1.2} step={0.1} value={offsetB} onChange={e => setOffsetB(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>相位角 θ (rad)</span><b>{theta.toFixed(2)}</b></span>
              <input type="range" min={0} max={6.28} step={0.05} value={theta} onChange={e => setTheta(Number(e.target.value))} />
            </label>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">周期 T = 2π/ω<strong>{trig.period.toFixed(2)}</strong></div>
            <div className="slab-metric">平移量 −φ/ω<strong>{trig.phaseShift.toFixed(2)}</strong></div>
            <div className="slab-metric">最值 [min, max]<strong>[{trig.minValue.toFixed(2)}, {trig.maxValue.toFixed(2)}]</strong></div>
            <div className="slab-metric">(cosθ, sinθ)<strong>({trig.cosTheta.toFixed(2)}, {trig.sinTheta.toFixed(2)})</strong></div>
          </div>

          <div className="slab-formula">
            <Formula value={`y = ${amp.toFixed(1)}\\sin(${omega.toFixed(2)}x ${phi >= 0 ? '+' : '-'} ${Math.abs(phi).toFixed(2)}) ${offsetB >= 0 ? '+' : '-'} ${Math.abs(offsetB).toFixed(1)},\\quad T = \\frac{2\\pi}{${omega.toFixed(2)}} \\approx ${trig.period.toFixed(2)}`} />
          </div>
          <p className="slab-note">
            左图单位圆上的纵坐标 sin θ 经振幅 A 拉伸与偏置 B 平移后，对应波形上的点 x = (θ − φ)/ω。记住“左加右减”针对的是自变量 x 本身：φ &gt; 0 时整条曲线向左平移 φ/ω。
          </p>
        </>
      )}

      {subMode === 'exp-log' && (
        <>
          <div className="slab-canvas">
            <svg viewBox={`0 0 ${EW} ${EH}`} aria-label="指数与对数函数关于 y=x 对称及零点图">
              {[-2, -1, 0, 1, 2, 3, 4].map(gx => (
                <g key={'egx' + gx}>
                  <line x1={eMapX(gx)} y1={EP_T} x2={eMapX(gx)} y2={EH - EP_B} stroke="var(--slab-grid)" strokeWidth="1" />
                  <text x={eMapX(gx)} y={EH - EP_B + 15} textAnchor="middle" fill="var(--slab-muted)" fontSize="10.5">{gx}</text>
                </g>
              ))}
              {[-2, 0, 2, 4].map(gy => (
                <g key={'egy' + gy}>
                  <line x1={EP_L} y1={eMapY(gy)} x2={EW - EP_R} y2={eMapY(gy)} stroke="var(--slab-grid)" strokeWidth="1" />
                  <text x={EP_L - 7} y={eMapY(gy) + 4} textAnchor="end" fill="var(--slab-muted)" fontSize="10.5">{gy}</text>
                </g>
              ))}

              <line x1={EP_L} y1={eMapY(0)} x2={EW - EP_R} y2={eMapY(0)} stroke="var(--slab-axis)" strokeWidth="1.3" />
              <line x1={eMapX(0)} y1={EP_T} x2={eMapX(0)} y2={EH - EP_B} stroke="var(--slab-axis)" strokeWidth="1.3" />

              {/* Symmetry axis y = x */}
              <line x1={eMapX(-3)} y1={eMapY(-3)} x2={eMapX(5)} y2={eMapY(5)} stroke="var(--slab-muted)" strokeWidth="1.2" strokeDasharray="5 4" />
              <text x={eMapX(4.1)} y={eMapY(4.45)} fill="var(--slab-muted)" fontSize="10.5">y = x</text>

              {/* Line y = x + c for zero finding */}
              <line
                x1={eMapX(-3)}
                y1={eMapY(-3 + shiftC)}
                x2={eMapX(5)}
                y2={eMapY(5 + shiftC)}
                stroke="var(--slab-warn)"
                strokeWidth="1.8"
                strokeDasharray="6 3"
              />

              {/* Exp and Log curves */}
              <path d={makePath(expLog.expSamples, eMapX, eMapY)} fill="none" stroke="var(--slab-curve-a)" strokeWidth="2.5" />
              <path d={makePath(expLog.logSamples, eMapX, eMapY)} fill="none" stroke="var(--slab-curve-c)" strokeWidth="2.5" />

              {/* Intersection roots of a^x = x + c */}
              {expLog.roots.map((r, i) => {
                const ry = Math.pow(expLog.base, r)
                if (r < exMin - 0.2 || r > exMax + 0.2 || ry < eyMin - 0.5 || ry > eyMax + 0.5) return null
                return (
                  <g key={'root' + i}>
                    <circle cx={eMapX(r)} cy={eMapY(ry)} r="5.5" fill="var(--slab-curve-b)" stroke="var(--slab-bg)" strokeWidth="1.6" />
                    <text x={eMapX(r) + 7} y={eMapY(ry) - 7} fill="var(--slab-curve-b)" fontSize="10.5" fontWeight="700">
                      x≈{r.toFixed(2)}
                    </text>
                  </g>
                )
              })}

              {/* Legend */}
              <text x={EP_L + 8} y={EP_T + 14} fill="var(--slab-curve-a)" fontSize="10.5" fontWeight="700">— y = aˣ</text>
              <text x={EP_L + 72} y={EP_T + 14} fill="var(--slab-curve-c)" fontSize="10.5" fontWeight="700">— y = logₐx</text>
              <text x={EP_L + 150} y={EP_T + 14} fill="var(--slab-warn)" fontSize="10.5" fontWeight="700">-- y = x + c</text>
            </svg>
          </div>

          <div className="slab-controls">
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>底数 a（跳过 1）</span><b>{expLog.base.toFixed(2)}</b></span>
              <input type="range" min={0.25} max={3.5} step={0.05} value={base} onChange={e => handleBaseChange(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>直线截距 c（aˣ = x + c）</span><b>{shiftC.toFixed(2)}</b></span>
              <input type="range" min={-2.0} max={3.5} step={0.1} value={shiftC} onChange={e => setShiftC(Number(e.target.value))} />
            </label>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">单调性<strong>{expLog.monotonicity === 'increasing' ? '严格递增' : '严格递减'}</strong></div>
            <div className="slab-metric">实根个数<strong>{expLog.zeroCount}</strong></div>
            <div className="slab-metric">近似实根<strong>{rootsText}</strong></div>
            <div className="slab-metric">过定点<strong>(0,1) ↔ (1,0)</strong></div>
          </div>

          <div className="slab-formula">
            <Formula value={`y = ${expLog.base.toFixed(2)}^x \\iff x = \\log_{${expLog.base.toFixed(2)}} y,\\qquad ${expLog.base.toFixed(2)}^x - x - (${shiftC.toFixed(2)}) = 0`} />
          </div>
          <p className="slab-note">{expLog.monotonicityText}；{expLog.zeroNote}。</p>
        </>
      )}
    </div>
  )
}
