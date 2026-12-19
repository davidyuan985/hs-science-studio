import JXG from 'jsxgraph'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Formula } from '../../ui'
import type { LabSnapshot } from '../../platform/schema'
import {
  buildLineEllipseLatex,
  computeFixedLinePoint,
  computeFocusMetrics,
  computeLineEllipse,
  roundNum,
} from './math'
import './conic-lab.css'

export type ConicLabMode = 'line-ellipse' | 'focus-eccentricity' | 'fixed-invariant'

type ConicLabProps = {
  lessonId: string
  mode: ConicLabMode
  preset?: Record<string, number | string>
  onSnapshot?: (snapshot: LabSnapshot) => void
}

const TEAL = '#12785f'
const BLUE = '#3b67c4'
const ORANGE = '#d9691e'
const MUTED = '#8aa19b'
const TRACE = '#c8d6e6'

function numPreset(preset: Record<string, number | string> | undefined, key: string, fallback: number): number {
  const val = preset?.[key]
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback
}

function strPreset(preset: Record<string, number | string> | undefined, key: string, fallback: string): string {
  const val = preset?.[key]
  return typeof val === 'string' ? val : fallback
}

export default function ConicLab({ lessonId, mode, preset, onSnapshot }: ConicLabProps) {
  const boardId = 'cl' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const boardRef = useRef<JXG.Board | null>(null)
  const snapshotRef = useRef(onSnapshot)
  snapshotRef.current = onSnapshot

  // Mode 1: line-ellipse
  const a2 = numPreset(preset, 'a2', 4)
  const b2 = numPreset(preset, 'b2', 3)
  const initK = numPreset(preset, 'k', 1)
  const initM = numPreset(preset, 'm', lessonId === 'vietaChord' ? 1 : 0)
  const [k, setK] = useState(initK)
  const [m, setM] = useState(initM)
  const [showProj, setShowProj] = useState(lessonId === 'vietaChord')

  // Mode 2: focus-eccentricity
  const initCurve = strPreset(preset, 'curve', 'ellipse') as 'ellipse' | 'hyperbola' | 'parabola'
  const [curve, setCurve] = useState<'ellipse' | 'hyperbola' | 'parabola'>(initCurve)
  const [semiA, setSemiA] = useState(numPreset(preset, 'a', initCurve === 'hyperbola' ? 2 : 5))
  const [semiC, setSemiC] = useState(numPreset(preset, 'c', initCurve === 'hyperbola' ? 3 : 3))
  const [pParam, setPParam] = useState(numPreset(preset, 'p', 2))
  const [angleDeg, setAngleDeg] = useState(initCurve === 'parabola' ? 95 : 55)

  // Mode 3: fixed-invariant
  const fx = numPreset(preset, 'fx', -2)
  const fy = numPreset(preset, 'fy', -1)
  const [fixedK, setFixedK] = useState(numPreset(preset, 'k', 0.5))
  const [traces, setTraces] = useState<number[]>([-1.5, -0.5, 0.5, 1.5])
  const [showProof, setShowProof] = useState(false)
  const [resetTick, setResetTick] = useState(0)

  const lineMetrics = useMemo(() => computeLineEllipse(a2, b2, k, m), [a2, b2, k, m])
  const focusMetrics = useMemo(
    () => computeFocusMetrics(curve, semiA, semiC, pParam, angleDeg),
    [curve, semiA, semiC, pParam, angleDeg],
  )
  const fixedMeta = useMemo(() => computeFixedLinePoint(fixedK, fx, fy), [fixedK, fx, fy])

  // Notify AI companion about current lab state.
  useEffect(() => {
    if (!snapshotRef.current) return
    if (mode === 'line-ellipse') {
      snapshotRef.current({
        mode,
        lessonId,
        params: { a2, b2, k: roundNum(k, 2), m: roundNum(m, 2), delta: roundNum(lineMetrics.disc, 2) },
        summary: `椭圆 x²/${a2}+y²/${b2}=1 与直线 y=${roundNum(k, 2)}x+${roundNum(m, 2)}，Δ=${roundNum(lineMetrics.disc, 2)}（${lineMetrics.state}），|AB|=${roundNum(lineMetrics.chordLength, 2)}`,
      })
    } else if (mode === 'focus-eccentricity') {
      snapshotRef.current({
        mode,
        lessonId,
        params:
          curve === 'parabola'
            ? { curve, p: roundNum(pParam, 2), px: roundNum(focusMetrics.px, 2), py: roundNum(focusMetrics.py, 2) }
            : {
                curve,
                a: roundNum(focusMetrics.a, 2),
                b: roundNum(focusMetrics.b, 2),
                c: roundNum(focusMetrics.c, 2),
                e: roundNum(focusMetrics.e, 2),
              },
        summary:
          curve === 'parabola'
            ? `抛物线 y²=${roundNum(2 * pParam, 2)}x，|PF|=${roundNum(focusMetrics.pf1, 2)}，到准线距离=${roundNum(focusMetrics.pf2, 2)}`
            : `${curve === 'ellipse' ? '椭圆' : '双曲线'} a=${roundNum(focusMetrics.a, 2)}, b=${roundNum(focusMetrics.b, 2)}, c=${roundNum(focusMetrics.c, 2)}, e=${roundNum(focusMetrics.e, 2)}`,
      })
    } else {
      snapshotRef.current({
        mode,
        lessonId,
        params: { k: roundNum(fixedK, 2), fx, fy, traces: traces.length },
        summary: `定点直线簇 y=k(x${fx >= 0 ? '-' + fx : '+' + Math.abs(fx)})${fy >= 0 ? '+' + fy : fy}，当前 k=${roundNum(fixedK, 2)}，定点 (${fx},${fy})`,
      })
    }
  }, [mode, lessonId, a2, b2, k, m, lineMetrics, curve, pParam, focusMetrics, fixedK, fx, fy, traces.length])

  // Render JSXGraph board declaratively when geometry parameters change.
  useEffect(() => {
    const el = document.getElementById(boardId)
    if (!el) return
    if (boardRef.current) {
      JXG.JSXGraph.freeBoard(boardRef.current)
      boardRef.current = null
    }

    const box: [number, number, number, number] =
      mode === 'focus-eccentricity'
        ? curve === 'parabola'
          ? [-4, 5, 8, -5]
          : [-7.5, 5.5, 7.5, -5.5]
        : mode === 'fixed-invariant'
          ? [-6, 4.5, 4.5, -4.5]
          : [-4.2, 3.2, 4.2, -3.2]

    const board = JXG.JSXGraph.initBoard(boardId, {
      boundingbox: box,
      showNavigation: false,
      showCopyright: false,
      axis: true,
      grid: false,
      keepaspectratio: true,
      pan: { enabled: true, needTwoFingers: false },
      zoom: { wheel: true, needShift: false },
    })
    boardRef.current = board

    const fixedOpts = { fixed: true, highlight: false, withLabel: false }

    if (mode === 'line-ellipse') {
      const a = Math.sqrt(a2)
      const b = Math.sqrt(b2)
      board.create('curve', [(t: number) => a * Math.cos(t), (t: number) => b * Math.sin(t), 0, Math.PI * 2], {
        ...fixedOpts,
        strokeColor: TEAL,
        strokeWidth: 2.4,
        fillColor: '#e7f5ef',
        fillOpacity: 0.45,
      })
      const lineColor =
        lineMetrics.state === 'intersect' ? BLUE : lineMetrics.state === 'tangent' ? '#2c5bc4' : ORANGE
      board.create('line', [[0, m], [1, k + m]], {
        ...fixedOpts,
        strokeColor: lineColor,
        strokeWidth: 2.2,
      })

      if (lineMetrics.roots.length === 2) {
        const [pA, pB] = lineMetrics.roots
        if (showProj) {
          const corner: [number, number] = [pB[0], pA[1]]
          board.create('segment', [pA, corner], {
            ...fixedOpts,
            strokeColor: BLUE,
            dash: 2,
            strokeWidth: 1.8,
          })
          board.create('segment', [corner, pB], {
            ...fixedOpts,
            strokeColor: TEAL,
            dash: 2,
            strokeWidth: 1.8,
          })
          board.create('segment', [pA, pB], {
            ...fixedOpts,
            strokeColor: ORANGE,
            strokeWidth: 3,
          })
          board.create('text', [(pA[0] + pB[0]) / 2, pA[1] - 0.25, `|x₁-x₂|=${roundNum(lineMetrics.dx, 2)}`], {
            fixed: true,
            color: BLUE,
            fontSize: 11,
          })
        }
        // Origin distance perpendicular
        const footX = (-k * m) / (1 + k * k)
        const footY = k * footX + m
        board.create('segment', [[0, 0], [footX, footY]], {
          ...fixedOpts,
          strokeColor: MUTED,
          dash: 1,
          strokeWidth: 1.4,
        })
        board.create('point', pA, { fixed: true, name: 'A', size: 3.5, color: ORANGE })
        board.create('point', pB, { fixed: true, name: 'B', size: 3.5, color: ORANGE })
        if (lineMetrics.midpoint) {
          board.create('point', lineMetrics.midpoint, { fixed: true, name: 'M', size: 2.5, color: TEAL })
        }
      } else if (lineMetrics.roots.length === 1) {
        board.create('point', lineMetrics.roots[0], { fixed: true, name: 'T', size: 4, color: BLUE })
      }
    } else if (mode === 'focus-eccentricity') {
      const fm = focusMetrics
      if (fm.curve === 'ellipse') {
        board.create(
          'curve',
          [(t: number) => fm.a * Math.cos(t), (t: number) => fm.b * Math.sin(t), 0, Math.PI * 2],
          { ...fixedOpts, strokeColor: TEAL, strokeWidth: 2.4, fillColor: '#e7f5ef', fillOpacity: 0.35 },
        )
        board.create('point', [-fm.c, 0], { fixed: true, name: 'F₁', size: 3.5, color: ORANGE })
        board.create('point', [fm.c, 0], { fixed: true, name: 'F₂', size: 3.5, color: ORANGE })
        board.create('point', [0, fm.b], { fixed: true, name: 'B', size: 2.5, color: BLUE })
        board.create('point', [fm.px, fm.py], { fixed: true, name: 'P', size: 4, color: BLUE })
        board.create('segment', [[-fm.c, 0], [fm.px, fm.py]], { ...fixedOpts, strokeColor: ORANGE, strokeWidth: 2 })
        board.create('segment', [[fm.c, 0], [fm.px, fm.py]], { ...fixedOpts, strokeColor: BLUE, strokeWidth: 2 })
        board.create('segment', [[0, 0], [fm.c, 0]], { ...fixedOpts, strokeColor: MUTED, dash: 2 })
        board.create('segment', [[0, 0], [0, fm.b]], { ...fixedOpts, strokeColor: MUTED, dash: 2 })
        board.create('segment', [[0, fm.b], [fm.c, 0]], { ...fixedOpts, strokeColor: TEAL, dash: 2 })
      } else if (fm.curve === 'hyperbola') {
        for (const sign of [-1, 1]) {
          board.create(
            'curve',
            [(t: number) => sign * fm.a * Math.cosh(t), (t: number) => fm.b * Math.sinh(t), -1.35, 1.35],
            { ...fixedOpts, strokeColor: TEAL, strokeWidth: 2.4 },
          )
        }
        // Asymptotes
        board.create('line', [[0, 0], [fm.a, fm.b]], { ...fixedOpts, strokeColor: TRACE, dash: 2, strokeWidth: 1.3 })
        board.create('line', [[0, 0], [fm.a, -fm.b]], { ...fixedOpts, strokeColor: TRACE, dash: 2, strokeWidth: 1.3 })
        board.create('point', [-fm.c, 0], { fixed: true, name: 'F₁', size: 3.5, color: ORANGE })
        board.create('point', [fm.c, 0], { fixed: true, name: 'F₂', size: 3.5, color: ORANGE })
        board.create('point', [fm.a, 0], { fixed: true, name: 'A₂', size: 2.5, color: BLUE })
        board.create('point', [fm.px, fm.py], { fixed: true, name: 'P', size: 4, color: BLUE })
        board.create('segment', [[-fm.c, 0], [fm.px, fm.py]], { ...fixedOpts, strokeColor: ORANGE, strokeWidth: 2 })
        board.create('segment', [[fm.c, 0], [fm.px, fm.py]], { ...fixedOpts, strokeColor: BLUE, strokeWidth: 2 })
      } else {
        board.create(
          'curve',
          [(t: number) => (t * t) / (2 * fm.p), (t: number) => t, -5, 5],
          { ...fixedOpts, strokeColor: TEAL, strokeWidth: 2.4 },
        )
        board.create('line', [[-fm.p / 2, -5], [-fm.p / 2, 5]], {
          ...fixedOpts,
          strokeColor: BLUE,
          dash: 2,
          strokeWidth: 1.8,
        })
        board.create('point', [fm.p / 2, 0], { fixed: true, name: 'F', size: 3.5, color: ORANGE })
        board.create('point', [fm.px, fm.py], { fixed: true, name: 'P', size: 4, color: BLUE })
        board.create('point', [-fm.p / 2, fm.py], { fixed: true, name: 'H', size: 2.5, color: TEAL })
        board.create('segment', [[fm.px, fm.py], [fm.p / 2, 0]], { ...fixedOpts, strokeColor: ORANGE, strokeWidth: 2.1 })
        board.create('segment', [[fm.px, fm.py], [-fm.p / 2, fm.py]], {
          ...fixedOpts,
          strokeColor: TEAL,
          strokeWidth: 2.1,
        })
      }
    } else {
      // fixed-invariant
      const a = Math.sqrt(a2)
      const b = Math.sqrt(b2)
      board.create('curve', [(t: number) => a * Math.cos(t), (t: number) => b * Math.sin(t), 0, Math.PI * 2], {
        ...fixedOpts,
        strokeColor: TEAL,
        strokeWidth: 1.8,
        fillColor: '#eaf5f0',
        fillOpacity: 0.3,
      })
      for (const tk of traces) {
        board.create('line', [[fx, fy], [fx + 1, fy + tk]], {
          ...fixedOpts,
          strokeColor: TRACE,
          dash: 2,
          strokeWidth: 1.4,
        })
      }
      board.create('line', [[fx, fy], [fx + 1, fy + fixedK]], {
        ...fixedOpts,
        strokeColor: BLUE,
        strokeWidth: 2.4,
      })
      board.create('point', [fx, fy], { fixed: true, name: `(${fx}, ${fy})`, size: 4.5, color: ORANGE })
    }

    return () => {
      if (boardRef.current) {
        JXG.JSXGraph.freeBoard(boardRef.current)
        boardRef.current = null
      }
    }
  }, [boardId, mode, a2, b2, k, m, showProj, lineMetrics, curve, focusMetrics, fx, fy, fixedK, traces, resetTick])

  const resetView = () => {
    setResetTick(t => t + 1)
  }

  return (
    <div className="conic-lab" data-conic-lab={mode}>
      <div className="conic-lab-head">
        <strong>
          {mode === 'line-ellipse'
            ? '三联动实验 · 直线与椭圆（Δ / 韦达 / 弦长）'
            : mode === 'focus-eccentricity'
              ? '三联动实验 · 焦点定义与离心率约束'
              : '三联动实验 · 参数扫描与定点残影'}
        </strong>
        {mode === 'line-ellipse' && (
          <span
            className={
              'conic-lab-badge' +
              (lineMetrics.state === 'tangent'
                ? ' is-tangent'
                : lineMetrics.state === 'disjoint'
                  ? ' is-disjoint'
                  : '')
            }
          >
            {lineMetrics.state === 'intersect' ? 'Δ > 0 相交' : lineMetrics.state === 'tangent' ? 'Δ = 0 相切' : 'Δ < 0 相离'}
          </span>
        )}
      </div>

      <div id={boardId} className="conic-lab-board" aria-label="二次曲线互动坐标系（支持拖拽与滚轮缩放）" />

      {mode === 'line-ellipse' && (
        <>
          <div className="conic-lab-controls">
            <label className="conic-lab-slider">
              <span className="conic-lab-slider-top">
                <span>斜率 k</span>
                <strong>{roundNum(k, 2)}</strong>
              </span>
              <input type="range" min={-2.5} max={2.5} step={0.1} value={k} onChange={e => setK(+e.target.value)} />
            </label>
            <label className="conic-lab-slider">
              <span className="conic-lab-slider-top">
                <span>截距 m</span>
                <strong>{roundNum(m, 2)}</strong>
              </span>
              <input type="range" min={-4} max={4} step={0.1} value={m} onChange={e => setM(+e.target.value)} />
            </label>
          </div>

          <div className="conic-lab-actions">
            <button type="button" aria-pressed={showProj} onClick={() => setShowProj(v => !v)}>
              {showProj ? '隐藏投影直角三角形' : '对比 |x₁-x₂| 与 |AB|'}
            </button>
            <button
              type="button"
              onClick={() => {
                setK(1)
                setM(roundNum(Math.sqrt(b2 + a2), 2))
              }}
            >
              相切边界 Δ=0
            </button>
            <button
              type="button"
              onClick={() => {
                setK(1)
                setM(3.2)
              }}
            >
              错因演示：Δ&lt;0 相离
            </button>
            <button type="button" onClick={resetView}>
              复位视野
            </button>
          </div>

          <div className="conic-lab-algebra">
            <div>
              联立消元：<Formula value={buildLineEllipseLatex(lineMetrics)} />
            </div>
            <div className="conic-lab-metrics">
              <div className="conic-lab-metric">
                <small>判别式 Δ</small>
                <strong>{roundNum(lineMetrics.disc, 2)}</strong>
              </div>
              <div className="conic-lab-metric">
                <small>x₁ + x₂</small>
                <strong>{roundNum(lineMetrics.sumRoots, 2)}</strong>
              </div>
              <div className="conic-lab-metric">
                <small>x₁ · x₂</small>
                <strong>{roundNum(lineMetrics.prodRoots, 2)}</strong>
              </div>
              <div className="conic-lab-metric">
                <small>水平跨度 |x₁−x₂|</small>
                <strong>{lineMetrics.state === 'intersect' ? roundNum(lineMetrics.dx, 2) : '—'}</strong>
              </div>
              <div className="conic-lab-metric">
                <small>真实弦长 |AB|</small>
                <strong>{lineMetrics.state === 'intersect' ? roundNum(lineMetrics.chordLength, 2) : '—'}</strong>
              </div>
              <div className="conic-lab-metric">
                <small>面积 S△OAB</small>
                <strong>{lineMetrics.state === 'intersect' ? roundNum(lineMetrics.triangleArea, 2) : '—'}</strong>
              </div>
            </div>
            {lineMetrics.state === 'disjoint' && (
              <p className="conic-lab-warn">当前 Δ &lt; 0：直线与椭圆无实交点，此时不能直接套用韦达定理求弦长。</p>
            )}
            {lineMetrics.state === 'intersect' && showProj && (
              <p className="conic-lab-proof">
                斜率因子 √(1+k²) = √(1+{roundNum(k * k, 2)}) ≈ {roundNum(Math.sqrt(1 + k * k), 2)}，所以 |AB| = {roundNum(lineMetrics.chordLength, 2)}，而非水平投影 {roundNum(lineMetrics.dx, 2)}。
              </p>
            )}
          </div>
        </>
      )}

      {mode === 'focus-eccentricity' && (
        <>
          <div className="conic-lab-actions">
            {(['ellipse', 'hyperbola', 'parabola'] as const).map(c => (
              <button
                key={c}
                type="button"
                aria-pressed={curve === c}
                onClick={() => {
                  setCurve(c)
                  if (c === 'ellipse') {
                    setSemiA(5)
                    setSemiC(3)
                    setAngleDeg(55)
                  } else if (c === 'hyperbola') {
                    setSemiA(2)
                    setSemiC(3)
                    setAngleDeg(60)
                  } else {
                    setPParam(2)
                    setAngleDeg(95)
                  }
                }}
              >
                {c === 'ellipse' ? '椭圆' : c === 'hyperbola' ? '双曲线' : '抛物线'}
              </button>
            ))}
            <button type="button" onClick={resetView}>
              复位视野
            </button>
          </div>

          <div className="conic-lab-controls">
            {curve !== 'parabola' ? (
              <>
                <label className="conic-lab-slider">
                  <span className="conic-lab-slider-top">
                    <span>半实/长轴 a</span>
                    <strong>{roundNum(focusMetrics.a, 2)}</strong>
                  </span>
                  <input
                    type="range"
                    min={curve === 'ellipse' ? 2.5 : 1.2}
                    max={6}
                    step={0.1}
                    value={semiA}
                    onChange={e => setSemiA(+e.target.value)}
                  />
                </label>
                <label className="conic-lab-slider">
                  <span className="conic-lab-slider-top">
                    <span>半焦距 c</span>
                    <strong>{roundNum(focusMetrics.c, 2)}</strong>
                  </span>
                  <input
                    type="range"
                    min={curve === 'ellipse' ? 0 : semiA + 0.3}
                    max={curve === 'ellipse' ? Math.max(0.2, semiA - 0.15) : 6.5}
                    step={0.1}
                    value={focusMetrics.c}
                    onChange={e => setSemiC(+e.target.value)}
                  />
                </label>
              </>
            ) : (
              <label className="conic-lab-slider">
                <span className="conic-lab-slider-top">
                  <span>焦准距 p</span>
                  <strong>{roundNum(pParam, 2)}</strong>
                </span>
                <input
                  type="range"
                  min={0.6}
                  max={4}
                  step={0.2}
                  value={pParam}
                  onChange={e => setPParam(+e.target.value)}
                />
              </label>
            )}
            <label className="conic-lab-slider">
              <span className="conic-lab-slider-top">
                <span>动点 P 位置</span>
                <strong>{angleDeg}°</strong>
              </span>
              <input
                type="range"
                min={curve === 'parabola' ? -150 : 0}
                max={curve === 'parabola' ? 150 : 360}
                step={5}
                value={angleDeg}
                onChange={e => setAngleDeg(+e.target.value)}
              />
            </label>
          </div>

          <div className="conic-lab-algebra">
            <div className="conic-lab-metrics">
              {curve === 'parabola' ? (
                <>
                  <div className="conic-lab-metric">
                    <small>焦点 F</small>
                    <strong>({roundNum(pParam / 2, 2)}, 0)</strong>
                  </div>
                  <div className="conic-lab-metric">
                    <small>|PF|</small>
                    <strong>{roundNum(focusMetrics.pf1, 2)}</strong>
                  </div>
                  <div className="conic-lab-metric">
                    <small>P 到准线距离</small>
                    <strong>{roundNum(focusMetrics.pf2, 2)}</strong>
                  </div>
                </>
              ) : (
                <>
                  <div className="conic-lab-metric">
                    <small>离心率 e = c/a</small>
                    <strong>{roundNum(focusMetrics.e, 3)}</strong>
                  </div>
                  <div className="conic-lab-metric">
                    <small>半轴 b</small>
                    <strong>{roundNum(focusMetrics.b, 2)}</strong>
                  </div>
                  <div className="conic-lab-metric">
                    <small>|PF₁| / |PF₂|</small>
                    <strong>
                      {roundNum(focusMetrics.pf1, 2)} / {roundNum(focusMetrics.pf2, 2)}
                    </strong>
                  </div>
                  <div className="conic-lab-metric">
                    <small>{curve === 'ellipse' ? '|PF₁|+|PF₂| = 2a' : '||PF₁|−|PF₂|| = 2a'}</small>
                    <strong>{roundNum(focusMetrics.invariantValue, 2)}</strong>
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}

      {mode === 'fixed-invariant' && (
        <>
          <div className="conic-lab-controls">
            <label className="conic-lab-slider">
              <span className="conic-lab-slider-top">
                <span>参数斜率 k</span>
                <strong>{roundNum(fixedK, 2)}</strong>
              </span>
              <input
                type="range"
                min={-2.5}
                max={2.5}
                step={0.1}
                value={fixedK}
                onChange={e => setFixedK(+e.target.value)}
              />
            </label>
          </div>
          <div className="conic-lab-actions">
            <button
              type="button"
              onClick={() => setTraces(prev => (prev.includes(fixedK) ? prev : [...prev.slice(-7), fixedK]))}
            >
              留下当前位置残影
            </button>
            <button type="button" onClick={() => setTraces([])}>
              清空残影
            </button>
            <button type="button" aria-pressed={showProof} onClick={() => setShowProof(v => !v)}>
              {showProof ? '收起代数消参' : '查看代数消参过程'}
            </button>
            <button type="button" onClick={resetView}>
              复位视野
            </button>
          </div>
          <div className="conic-lab-algebra">
            <div>
              当前直线：
              <Formula
                value={`y=${roundNum(fixedMeta.k, 2)}x${fixedMeta.intercept >= 0 ? '+' : ''}${roundNum(fixedMeta.intercept, 2)}`}
              />
            </div>
            {showProof && (
              <p className="conic-lab-proof">
                按参数归类：<code>k(x {fx >= 0 ? `− ${fx}` : `+ ${Math.abs(fx)}`}) − (y {fy >= 0 ? `− ${fy}` : `+ ${Math.abs(fy)}`}) = 0</code>
                。要使任意 k 下等式恒成立，令括号同时为 0，即锁定定点 <strong>({fx}, {fy})</strong>。
              </p>
            )}
          </div>
        </>
      )}
    </div>
  )
}
