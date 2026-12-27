import { useEffect, useMemo, useState } from 'react'
import { Formula } from '../../ui'
import type { LabComponentProps } from '../registry'
import { PredictBar } from '../PredictBar'
import {
  simulateComplexProduct,
  simulateSequence,
  simulateSets,
  simulateVector,
} from './seqVecSetEngine'
import '../lab-shell.css'

type SeqVecSetSubMode = 'sequence' | 'vector-complex' | 'sets-venn'
type VecCompView = 'vector' | 'complex'

function parseSubMode(raw: unknown): SeqVecSetSubMode {
  if (raw === 'vector-complex' || raw === 'sets-venn' || raw === 'sequence') return raw
  return 'sequence'
}

export default function SeqVecSetLab({ lessonId, mode, preset, onSnapshot }: LabComponentProps) {
  const [subMode, setSubMode] = useState<SeqVecSetSubMode>(() => parseSubMode(preset?.subMode))

  // Sequence state
  const [seqP, setSeqP] = useState(0.55)
  const [seqQ, setSeqQ] = useState(2.0)
  const [seqA1, setSeqA1] = useState(0.5)

  // Vector & Complex state
  const [vecView, setVecView] = useState<VecCompView>('vector')
  const [ax, setAx] = useState(3.0)
  const [ay, setAy] = useState(2.5)
  const [bx, setBx] = useState(4.0)
  const [by, setBy] = useState(0.5)
  const [r1, setR1] = useState(1.8)
  const [deg1, setDeg1] = useState(35)
  const [r2, setR2] = useState(1.5)
  const [deg2, setDeg2] = useState(50)

  // Sets state
  const [a1, setA1] = useState(-1.0)
  const [a2, setA2] = useState(2.0)
  const [b1, setB1] = useState(-2.5)
  const [b2, setB2] = useState(3.5)

  const seq = useMemo(
    () => simulateSequence({ p: seqP, q: seqQ, a1: seqA1, count: 10 }),
    [seqP, seqQ, seqA1],
  )
  const vec = useMemo(() => simulateVector({ ax, ay, bx, by }), [ax, ay, bx, by])
  const cplx = useMemo(
    () => simulateComplexProduct({ r1, deg1, r2, deg2 }),
    [r1, deg1, r2, deg2],
  )
  const sets = useMemo(() => simulateSets({ a1, a2, b1, b2 }), [a1, a2, b1, b2])

  useEffect(() => {
    if (subMode === 'sequence') {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          subMode,
          p: Number(seqP.toFixed(2)),
          q: Number(seqQ.toFixed(2)),
          a1: Number(seqA1.toFixed(2)),
          convergence: seq.convergence,
          fixedPoint: seq.fixedPoint === null ? 'none' : Number(seq.fixedPoint.toFixed(2)),
        },
        summary: `数列递推：aₙ₊₁=${seqP.toFixed(2)}aₙ+(${seqQ.toFixed(2)})，a₁=${seqA1.toFixed(2)} → ${seq.convergenceText}。`,
      })
    } else if (subMode === 'vector-complex') {
      if (vecView === 'vector') {
        onSnapshot?.({
          mode,
          lessonId,
          params: {
            subMode,
            view: 'vector',
            ax: Number(ax.toFixed(1)),
            ay: Number(ay.toFixed(1)),
            bx: Number(bx.toFixed(1)),
            by: Number(by.toFixed(1)),
            dot: Number(vec.dot.toFixed(2)),
            angleDeg: Number(vec.angleDeg.toFixed(1)),
          },
          summary: `平面向量：a·b=${vec.dot.toFixed(2)}，夹角 ${vec.angleDeg.toFixed(1)}°，投影=${vec.projScalar.toFixed(2)}（${vec.relationText}）。`,
        })
      } else {
        onSnapshot?.({
          mode,
          lessonId,
          params: {
            subMode,
            view: 'complex',
            r1: Number(r1.toFixed(2)),
            deg1: Number(deg1.toFixed(0)),
            r2: Number(r2.toFixed(2)),
            deg2: Number(deg2.toFixed(0)),
            prodR: Number(cplx.product.r.toFixed(2)),
            prodDeg: Number(cplx.product.deg.toFixed(0)),
          },
          summary: `复数乘法几何意义：|z₁z₂|=${cplx.product.r.toFixed(2)}（|z₁||z₂|=${cplx.modulusCheck.toFixed(2)}），辐角相加=${cplx.angleSumDeg.toFixed(0)}°。`,
        })
      }
    } else {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          subMode,
          a1: Number(a1.toFixed(1)),
          a2: Number(a2.toFixed(1)),
          b1: Number(b1.toFixed(1)),
          b2: Number(b2.toFixed(1)),
          relation: sets.relation,
          aEmpty: sets.A.empty ? 'yes' : 'no',
          bEmpty: sets.B.empty ? 'yes' : 'no',
        },
        summary: `集合与逻辑：A=${sets.A.text}，B=${sets.B.text}，A∩B=${sets.intersection.text} → ${sets.logicText}。`,
      })
    }
  }, [subMode, seqP, seqQ, seqA1, seq, vecView, ax, ay, bx, by, vec, r1, deg1, r2, deg2, cplx, a1, a2, b1, b2, sets, lessonId, mode, onSnapshot])

  // Sequence cobweb & partial sum SVG geometry
  const SW = 580, SH = 250
  const termVals = seq.terms.map(t => t.a).filter(Number.isFinite)
  const rawMin = Math.min(0, ...termVals, seq.fixedPoint ?? 0)
  const rawMax = Math.max(4, ...termVals, seq.fixedPoint ?? 4)
  const span = Math.max(4, rawMax - rawMin)
  const cwMin = Math.max(-15, Math.min(rawMin - span * 0.12, -0.5))
  const cwMax = Math.min(25, Math.max(rawMax + span * 0.12, 4.5))
  const cwX0 = 36, cwX1 = 278, cwY0 = 24, cwY1 = SH - 32
  const cwMapX = (x: number) => cwX0 + ((Math.max(cwMin, Math.min(cwMax, x)) - cwMin) / (cwMax - cwMin)) * (cwX1 - cwX0)
  const cwMapY = (y: number) => cwY1 - ((Math.max(cwMin, Math.min(cwMax, y)) - cwMin) / (cwMax - cwMin)) * (cwY1 - cwY0)

  const sumVals = seq.terms.map(t => t.S)
  const sMin = Math.min(0, ...sumVals)
  const sMax = Math.max(1, ...sumVals)
  const sbX0 = 326, sbX1 = 562, sbY0 = 24, sbY1 = SH - 32
  const sbMapY = (s: number) => sbY1 - ((s - sMin) / Math.max(1e-6, sMax - sMin)) * (sbY1 - sbY0)
  const sbZeroY = sbMapY(0)
  const sbStep = (sbX1 - sbX0) / seq.terms.length

  // Vector SVG geometry
  const VW = 520, VH = 250
  const vcx = 260, vcy = 132, vScale = 24
  const vMapX = (x: number) => vcx + x * vScale
  const vMapY = (y: number) => vcy - y * vScale

  // Complex SVG geometry
  const cScale = 26
  const cMapX = (x: number) => vcx + x * cScale
  const cMapY = (y: number) => vcy - y * cScale

  // Sets real-line SVG geometry
  const LW = 560, LH = 230, LP_L = 86, LP_R = 26
  const lxMin = -6, lxMax = 6
  const lMapX = (x: number) => LP_L + ((Math.max(lxMin, Math.min(lxMax, x)) - lxMin) / (lxMax - lxMin)) * (LW - LP_L - LP_R)

  const renderBar = (y: number, start: number, end: number, color: string, label: string, empty: boolean) => (
    <g>
      <text x={LP_L - 10} y={y + 4} textAnchor="end" fill="var(--slab-text)" fontSize="11.5" fontWeight="650">{label}</text>
      <line x1={LP_L} y1={y} x2={LW - LP_R} y2={y} stroke="var(--slab-grid)" strokeWidth="2" />
      {empty ? (
        <text x={(LP_L + LW - LP_R) / 2} y={y - 6} textAnchor="middle" fill="var(--slab-bad)" fontSize="11" fontWeight="700">∅（空集）</text>
      ) : (
        <>
          <line x1={lMapX(start)} y1={y} x2={lMapX(end)} y2={y} stroke={color} strokeWidth="7" strokeLinecap="round" />
          <circle cx={lMapX(start)} cy={y} r="4.2" fill={color} stroke="var(--slab-bg)" strokeWidth="1.2" />
          <circle cx={lMapX(end)} cy={y} r="4.2" fill={color} stroke="var(--slab-bg)" strokeWidth="1.2" />
        </>
      )}
    </g>
  )

  return (
    <div className="slab">
      <div className="slab-head">
        <strong>数列递推、向量复数与集合逻辑实验室</strong>
        <small>蛛网图收敛 · 数量积与旋转拉伸 · 空集陷阱诊断</small>
      </div>

      <PredictBar
        question="当集合 A = [a₁, a₂] 满足 a₁ > a₂（即 A = ∅）而 B 非空时，x ∈ A 是 x ∈ B 的什么条件？"
        options={['充分不必要条件', '必要不充分条件', '既不充分也不必要']}
        correctIndex={0}
        explanation="空集是任何非空集合的真子集（∅ ⊊ B），因此“若 x ∈ A 则 x ∈ B”在逻辑上恒为真（前件永假），故为充分不必要条件。解含参子集问题时最容易漏掉 A = ∅。"
      />

      <div className="slab-presets" role="group" aria-label="子实验切换">
        <button type="button" className="slab-chip" aria-pressed={subMode === 'sequence'} onClick={() => setSubMode('sequence')}>
          数列递推蛛网图
        </button>
        <button type="button" className="slab-chip" aria-pressed={subMode === 'vector-complex'} onClick={() => setSubMode('vector-complex')}>
          向量与复数几何
        </button>
        <button type="button" className="slab-chip" aria-pressed={subMode === 'sets-venn'} onClick={() => setSubMode('sets-venn')}>
          区间集合与充要逻辑
        </button>
      </div>

      {subMode === 'sequence' && (
        <>
          <div className="slab-canvas">
            <svg viewBox={`0 0 ${SW} ${SH}`} aria-label="数列递推蛛网图与前n项和柱状图">
              {/* Left: Cobweb */}
              <text x={(cwX0 + cwX1) / 2} y={15} textAnchor="middle" fill="var(--slab-text)" fontSize="11.5" fontWeight="700">
                蛛网图：aₙ₊₁ = p·aₙ + q
              </text>
              <line x1={cwX0} y1={cwY1} x2={cwX1} y2={cwY1} stroke="var(--slab-axis)" strokeWidth="1.2" />
              <line x1={cwX0} y1={cwY0} x2={cwX0} y2={cwY1} stroke="var(--slab-axis)" strokeWidth="1.2" />

              {/* y = x */}
              <line x1={cwMapX(cwMin)} y1={cwMapY(cwMin)} x2={cwMapX(cwMax)} y2={cwMapY(cwMax)} stroke="var(--slab-muted)" strokeWidth="1.2" strokeDasharray="4 4" />
              {/* y = p x + q */}
              <line x1={cwMapX(cwMin)} y1={cwMapY(seqP * cwMin + seqQ)} x2={cwMapX(cwMax)} y2={cwMapY(seqP * cwMax + seqQ)} stroke="var(--slab-curve-a)" strokeWidth="2" />

              {/* Cobweb segments */}
              {seq.cobweb.map((seg, i) => (
                <line
                  key={'cw' + i}
                  x1={cwMapX(seg.x1)}
                  y1={cwMapY(seg.y1)}
                  x2={cwMapX(seg.x2)}
                  y2={cwMapY(seg.y2)}
                  stroke="var(--slab-curve-b)"
                  strokeWidth="1.4"
                  opacity="0.88"
                />
              ))}

              {/* Fixed point */}
              {seq.fixedPoint !== null && seq.fixedPoint >= cwMin && seq.fixedPoint <= cwMax && (
                <circle cx={cwMapX(seq.fixedPoint)} cy={cwMapY(seq.fixedPoint)} r="4.8" fill="var(--slab-ok)" stroke="var(--slab-bg)" strokeWidth="1.4" />
              )}
              <text x={cwX0 + 4} y={cwY1 + 16} fill="var(--slab-muted)" fontSize="10">{cwMin.toFixed(1)}</text>
              <text x={cwX1 - 4} y={cwY1 + 16} textAnchor="end" fill="var(--slab-muted)" fontSize="10">{cwMax.toFixed(1)}</text>

              {/* Divider */}
              <line x1={298} y1={14} x2={298} y2={SH - 14} stroke="var(--slab-border)" strokeWidth="1" />

              {/* Right: Partial sum S_n */}
              <text x={(sbX0 + sbX1) / 2} y={15} textAnchor="middle" fill="var(--slab-text)" fontSize="11.5" fontWeight="700">
                前 n 项和 Sₙ
              </text>
              <line x1={sbX0} y1={sbZeroY} x2={sbX1} y2={sbZeroY} stroke="var(--slab-axis)" strokeWidth="1.2" />
              {seq.terms.map((t, idx) => {
                const bx = sbX0 + idx * sbStep + 4
                const bw = Math.max(8, sbStep - 8)
                const yVal = sbMapY(t.S)
                const top = Math.min(yVal, sbZeroY)
                const hPx = Math.max(1, Math.abs(sbZeroY - yVal))
                return (
                  <g key={'sn' + t.n}>
                    <rect x={bx} y={top} width={bw} height={hPx} rx="2" fill="var(--slab-curve-c)" opacity="0.82" />
                    <text x={bx + bw / 2} y={sbY1 + 16} textAnchor="middle" fill="var(--slab-muted)" fontSize="9.5">{t.n}</text>
                  </g>
                )
              })}
            </svg>
          </div>

          <div className="slab-controls">
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>公比系数 p</span><b>{seqP.toFixed(2)}</b></span>
              <input type="range" min={-1.3} max={1.3} step={0.05} value={seqP} onChange={e => setSeqP(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>常数项 q</span><b>{seqQ.toFixed(1)}</b></span>
              <input type="range" min={-3} max={4} step={0.2} value={seqQ} onChange={e => setSeqQ(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>首项 a₁</span><b>{seqA1.toFixed(1)}</b></span>
              <input type="range" min={-3} max={6} step={0.2} value={seqA1} onChange={e => setSeqA1(Number(e.target.value))} />
            </label>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">不动点 x*<strong>{seq.fixedPoint === null ? '无（等差）' : seq.fixedPoint.toFixed(2)}</strong></div>
            <div className="slab-metric">a₅<strong>{seq.terms[4]?.a.toFixed(2) ?? '—'}</strong></div>
            <div className="slab-metric">a₁₀<strong>{seq.terms[9]?.a.toFixed(2) ?? '—'}</strong></div>
            <div className="slab-metric">S₁₀<strong>{seq.terms[9]?.S.toFixed(2) ?? '—'}</strong></div>
          </div>

          <div className="slab-formula">
            <Formula value={seq.isArithmetic ? `a_{n+1} = a_n ${seqQ >= 0 ? '+' : '-'} ${Math.abs(seqQ).toFixed(2)} \\quad (\\text{等差数列})` : `a_{n+1} - x^* = ${seqP.toFixed(2)}(a_n - x^*),\\quad x^* = \\frac{${seqQ.toFixed(2)}}{1-${seqP.toFixed(2)}} \\approx ${seq.fixedPoint!.toFixed(2)}`} />
          </div>
          <p className="slab-note">{seq.convergenceText}。</p>
        </>
      )}

      {subMode === 'vector-complex' && (
        <>
          <div className="slab-presets" role="group" aria-label="向量或复数切换">
            <button type="button" className="slab-chip" aria-pressed={vecView === 'vector'} onClick={() => setVecView('vector')}>
              2D 向量数量积与投影
            </button>
            <button type="button" className="slab-chip" aria-pressed={vecView === 'complex'} onClick={() => setVecView('complex')}>
              复数乘法旋转与伸缩
            </button>
          </div>

          {vecView === 'vector' ? (
            <>
              <div className="slab-canvas">
                <svg viewBox={`0 0 ${VW} ${VH}`} aria-label="平面向量数量积与投影图">
                  <defs>
                    <marker id="vecA" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
                      <path d="M0,0 L8,3 L0,6 Z" fill="var(--slab-curve-a)" />
                    </marker>
                    <marker id="vecB" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
                      <path d="M0,0 L8,3 L0,6 Z" fill="var(--slab-curve-b)" />
                    </marker>
                  </defs>
                  {[-6, -4, -2, 0, 2, 4, 6].map(g => (
                    <line key={'vgx' + g} x1={vMapX(g)} y1={16} x2={vMapX(g)} y2={VH - 16} stroke="var(--slab-grid)" strokeWidth="1" />
                  ))}
                  {[-4, -2, 0, 2, 4].map(g => (
                    <line key={'vgy' + g} x1={30} y1={vMapY(g)} x2={VW - 30} y2={vMapY(g)} stroke="var(--slab-grid)" strokeWidth="1" />
                  ))}
                  <line x1={30} y1={vcy} x2={VW - 30} y2={vcy} stroke="var(--slab-axis)" strokeWidth="1.3" />
                  <line x1={vcx} y1={16} x2={vcx} y2={VH - 16} stroke="var(--slab-axis)" strokeWidth="1.3" />

                  {/* Projection line and drop perpendicular */}
                  {vec.normB > 1e-6 && (
                    <>
                      <line x1={vcx} y1={vcy} x2={vMapX(vec.projX)} y2={vMapY(vec.projY)} stroke="var(--slab-ok)" strokeWidth="4" opacity="0.7" />
                      <line x1={vMapX(ax)} y1={vMapY(ay)} x2={vMapX(vec.projX)} y2={vMapY(vec.projY)} stroke="var(--slab-ok)" strokeWidth="1.4" strokeDasharray="4 3" />
                    </>
                  )}

                  {/* Vector a & b */}
                  <line x1={vcx} y1={vcy} x2={vMapX(ax)} y2={vMapY(ay)} stroke="var(--slab-curve-a)" strokeWidth="2.6" markerEnd="url(#vecA)" />
                  <line x1={vcx} y1={vcy} x2={vMapX(bx)} y2={vMapY(by)} stroke="var(--slab-curve-b)" strokeWidth="2.6" markerEnd="url(#vecB)" />

                  <text x={vMapX(ax) + 8} y={vMapY(ay) - 6} fill="var(--slab-curve-a)" fontSize="11.5" fontWeight="700">a({ax.toFixed(1)}, {ay.toFixed(1)})</text>
                  <text x={vMapX(bx) + 8} y={vMapY(by) + 14} fill="var(--slab-curve-b)" fontSize="11.5" fontWeight="700">b({bx.toFixed(1)}, {by.toFixed(1)})</text>
                </svg>
              </div>

              <div className="slab-controls">
                <label className="slab-ctrl">
                  <span className="slab-ctrl-row"><span>aₓ</span><b>{ax.toFixed(1)}</b></span>
                  <input type="range" min={-5} max={5} step={0.5} value={ax} onChange={e => setAx(Number(e.target.value))} />
                </label>
                <label className="slab-ctrl">
                  <span className="slab-ctrl-row"><span>aᵧ</span><b>{ay.toFixed(1)}</b></span>
                  <input type="range" min={-4} max={4} step={0.5} value={ay} onChange={e => setAy(Number(e.target.value))} />
                </label>
                <label className="slab-ctrl">
                  <span className="slab-ctrl-row"><span>bₓ</span><b>{bx.toFixed(1)}</b></span>
                  <input type="range" min={-5} max={5} step={0.5} value={bx} onChange={e => setBx(Number(e.target.value))} />
                </label>
                <label className="slab-ctrl">
                  <span className="slab-ctrl-row"><span>bᵧ</span><b>{by.toFixed(1)}</b></span>
                  <input type="range" min={-4} max={4} step={0.5} value={by} onChange={e => setBy(Number(e.target.value))} />
                </label>
              </div>

              <div className="slab-metrics">
                <div className="slab-metric">数量积 a·b<strong>{vec.dot.toFixed(2)}</strong></div>
                <div className="slab-metric">夹角 θ<strong>{vec.angleDeg.toFixed(1)}°</strong></div>
                <div className="slab-metric">投影标量 |a|cosθ<strong>{vec.projScalar.toFixed(2)}</strong></div>
                <div className="slab-metric">极化恒等式校验<strong>Δ = {vec.polarizationDiff.toFixed(4)}</strong></div>
              </div>

              <div className="slab-formula">
                <Formula value={`|\\vec{a}+\\vec{b}|^2 - |\\vec{a}-\\vec{b}|^2 = ${vec.polarizationLhs.toFixed(2)} = 4(\\vec{a}\\cdot\\vec{b})`} />
              </div>
              <p className="slab-note">{vec.relationText}。绿色粗段为向量 a 在 b 方向上的投影向量。</p>
            </>
          ) : (
            <>
              <div className="slab-canvas">
                <svg viewBox={`0 0 ${VW} ${VH}`} aria-label="复平面复数乘法几何图">
                  <defs>
                    <marker id="cp1" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
                      <path d="M0,0 L8,3 L0,6 Z" fill="var(--slab-curve-a)" />
                    </marker>
                    <marker id="cp2" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
                      <path d="M0,0 L8,3 L0,6 Z" fill="var(--slab-curve-c)" />
                    </marker>
                    <marker id="cpP" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
                      <path d="M0,0 L8,3 L0,6 Z" fill="var(--slab-curve-b)" />
                    </marker>
                  </defs>
                  {[1, 2, 3, 4].map(rad => (
                    <circle key={'cr' + rad} cx={vcx} cy={vcy} r={rad * cScale} fill="none" stroke="var(--slab-grid)" strokeWidth="1" />
                  ))}
                  <line x1={30} y1={vcy} x2={VW - 30} y2={vcy} stroke="var(--slab-axis)" strokeWidth="1.3" />
                  <line x1={vcx} y1={14} x2={vcx} y2={VH - 14} stroke="var(--slab-axis)" strokeWidth="1.3" />

                  <line x1={vcx} y1={vcy} x2={cMapX(cplx.z1.re)} y2={cMapY(cplx.z1.im)} stroke="var(--slab-curve-a)" strokeWidth="2.4" markerEnd="url(#cp1)" />
                  <line x1={vcx} y1={vcy} x2={cMapX(cplx.z2.re)} y2={cMapY(cplx.z2.im)} stroke="var(--slab-curve-c)" strokeWidth="2.4" markerEnd="url(#cp2)" />
                  <line x1={vcx} y1={vcy} x2={cMapX(cplx.product.re)} y2={cMapY(cplx.product.im)} stroke="var(--slab-curve-b)" strokeWidth="2.8" markerEnd="url(#cpP)" />

                  <text x={cMapX(cplx.z1.re) + 6} y={cMapY(cplx.z1.im) - 6} fill="var(--slab-curve-a)" fontSize="11" fontWeight="700">z₁</text>
                  <text x={cMapX(cplx.z2.re) + 6} y={cMapY(cplx.z2.im) - 6} fill="var(--slab-curve-c)" fontSize="11" fontWeight="700">z₂</text>
                  <text x={cMapX(cplx.product.re) + 8} y={cMapY(cplx.product.im) + 4} fill="var(--slab-curve-b)" fontSize="11" fontWeight="700">z₁z₂</text>
                  <text x={VW - 34} y={vcy - 6} textAnchor="end" fill="var(--slab-muted)" fontSize="10.5">Re</text>
                  <text x={vcx + 8} y={24} fill="var(--slab-muted)" fontSize="10.5">Im</text>
                </svg>
              </div>

              <div className="slab-controls">
                <label className="slab-ctrl">
                  <span className="slab-ctrl-row"><span>|z₁|</span><b>{r1.toFixed(1)}</b></span>
                  <input type="range" min={0.5} max={2.5} step={0.1} value={r1} onChange={e => setR1(Number(e.target.value))} />
                </label>
                <label className="slab-ctrl">
                  <span className="slab-ctrl-row"><span>arg(z₁) (°)</span><b>{deg1}°</b></span>
                  <input type="range" min={-180} max={180} step={5} value={deg1} onChange={e => setDeg1(Number(e.target.value))} />
                </label>
                <label className="slab-ctrl">
                  <span className="slab-ctrl-row"><span>|z₂|</span><b>{r2.toFixed(1)}</b></span>
                  <input type="range" min={0.5} max={2.2} step={0.1} value={r2} onChange={e => setR2(Number(e.target.value))} />
                </label>
                <label className="slab-ctrl">
                  <span className="slab-ctrl-row"><span>arg(z₂) (°)</span><b>{deg2}°</b></span>
                  <input type="range" min={-180} max={180} step={5} value={deg2} onChange={e => setDeg2(Number(e.target.value))} />
                </label>
              </div>

              <div className="slab-metrics">
                <div className="slab-metric">|z₁z₂| = |z₁||z₂|<strong>{cplx.product.r.toFixed(2)}</strong></div>
                <div className="slab-metric">辐角相加<strong>{cplx.angleSumDeg.toFixed(0)}° (主值 {cplx.product.deg.toFixed(0)}°)</strong></div>
                <div className="slab-metric">z₁z₂ 实部 Re<strong>{cplx.product.re.toFixed(2)}</strong></div>
                <div className="slab-metric">z₁z₂ 虚部 Im<strong>{cplx.product.im.toFixed(2)}</strong></div>
              </div>

              <div className="slab-formula">
                <Formula value={`z_1 z_2 = ${cplx.product.r.toFixed(2)}\\,(\\cos ${cplx.product.deg.toFixed(0)}^\\circ + i\\sin ${cplx.product.deg.toFixed(0)}^\\circ)`} />
              </div>
              <p className="slab-note">复数乘法的几何本质是“模长相乘、辐角相加”——绕原点旋转 arg(z₂) 并按 |z₂| 倍缩放。</p>
            </>
          )}
        </>
      )}

      {subMode === 'sets-venn' && (
        <>
          <div className="slab-canvas">
            <svg viewBox={`0 0 ${LW} ${LH}`} aria-label="实数轴区间集合运算图">
              {[-6, -4, -2, 0, 2, 4, 6].map(tx => (
                <g key={'stx' + tx}>
                  <line x1={lMapX(tx)} y1={18} x2={lMapX(tx)} y2={LH - 28} stroke="var(--slab-grid)" strokeWidth="1" />
                  <text x={lMapX(tx)} y={LH - 10} textAnchor="middle" fill="var(--slab-muted)" fontSize="10.5">{tx}</text>
                </g>
              ))}

              {renderBar(36, sets.A.start, sets.A.end, 'var(--slab-curve-a)', 'A', sets.A.empty)}
              {renderBar(72, sets.B.start, sets.B.end, 'var(--slab-curve-c)', 'B', sets.B.empty)}
              {renderBar(108, sets.intersection.start, sets.intersection.end, 'var(--slab-ok)', 'A ∩ B', sets.intersection.empty)}

              {/* A ∪ B */}
              <g>
                <text x={LP_L - 10} y={148} textAnchor="end" fill="var(--slab-text)" fontSize="11.5" fontWeight="650">A ∪ B</text>
                <line x1={LP_L} y1={144} x2={LW - LP_R} y2={144} stroke="var(--slab-grid)" strokeWidth="2" />
                {sets.unionIntervals.length === 0 ? (
                  <text x={(LP_L + LW - LP_R) / 2} y={138} textAnchor="middle" fill="var(--slab-bad)" fontSize="11" fontWeight="700">∅（空集）</text>
                ) : (
                  sets.unionIntervals.map((u, idx) => (
                    <line key={'u' + idx} x1={lMapX(u.start)} y1={144} x2={lMapX(u.end)} y2={144} stroke="var(--slab-accent)" strokeWidth="7" strokeLinecap="round" />
                  ))
                )}
              </g>

              {/* ∁_ℝ A */}
              <g>
                <text x={LP_L - 10} y={184} textAnchor="end" fill="var(--slab-text)" fontSize="11.5" fontWeight="650">∁ℝA</text>
                <line x1={LP_L} y1={180} x2={LW - LP_R} y2={180} stroke="var(--slab-grid)" strokeWidth="2" />
                {sets.complementASegments.map((seg, idx) => (
                  <line key={'ca' + idx} x1={lMapX(seg.start)} y1={180} x2={lMapX(seg.end)} y2={180} stroke="var(--slab-curve-b)" strokeWidth="6" />
                ))}
              </g>
            </svg>
          </div>

          <div className="slab-controls">
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>A 左端点 a₁</span><b>{a1.toFixed(1)}</b></span>
              <input type="range" min={-5} max={5} step={0.5} value={a1} onChange={e => setA1(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>A 右端点 a₂（&lt;a₁为空集）</span><b>{a2.toFixed(1)}</b></span>
              <input type="range" min={-5} max={5} step={0.5} value={a2} onChange={e => setA2(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>B 左端点 b₁</span><b>{b1.toFixed(1)}</b></span>
              <input type="range" min={-5} max={5} step={0.5} value={b1} onChange={e => setB1(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>B 右端点 b₂（&lt;b₁为空集）</span><b>{b2.toFixed(1)}</b></span>
              <input type="range" min={-5} max={5} step={0.5} value={b2} onChange={e => setB2(Number(e.target.value))} />
            </label>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">A ∩ B<strong>{sets.intersection.text}</strong></div>
            <div className="slab-metric">A ∪ B<strong>{sets.unionIntervals.length ? sets.unionIntervals.map(u => u.text).join(' ∪ ') : '∅'}</strong></div>
            <div className="slab-metric">∁ℝA<strong>{sets.complementA}</strong></div>
            <div className="slab-metric">包含关系<strong>{sets.relation}</strong></div>
          </div>

          <p className="slab-note">
            {sets.logicText}
            {sets.emptyWarning ? ` — ${sets.emptyWarning}` : ''}
          </p>
        </>
      )}
    </div>
  )
}
