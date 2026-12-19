import JXG from 'jsxgraph'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Formula } from '../../ui'
import type { LabSnapshot } from '../../platform/schema'
import {
  CONIC_EXAM_PRESETS,
  buildLineConicLatex,
  computeFixedLinePoint,
  computeFocusMetrics,
  computeLineEllipse,
  computeLineHyperbola,
  computeLineParabola,
  computeSlopeProduct,
  roundNum,
  type ConicCurveKind,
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

  // Mode 1: line-conic (ellipse / hyperbola / parabola)
  const [lineCurve, setLineCurve] = useState<ConicCurveKind>('ellipse')
  const [lineA2, setLineA2] = useState(numPreset(preset, 'a2', 4))
  const [lineB2, setLineB2] = useState(numPreset(preset, 'b2', 3))
  const [lineP, setLineP] = useState(numPreset(preset, 'p', 2))
  const [k, setK] = useState(numPreset(preset, 'k', 1))
  const [m, setM] = useState(numPreset(preset, 'm', lessonId === 'vietaChord' ? 1 : 0))
  const [showProj, setShowProj] = useState(lessonId === 'vietaChord')

  // Mode 2: focus-eccentricity
  const initCurve = strPreset(preset, 'curve', 'ellipse') as ConicCurveKind
  const [curve, setCurve] = useState<ConicCurveKind>(initCurve)
  const [semiA, setSemiA] = useState(numPreset(preset, 'a', initCurve === 'hyperbola' ? 2 : 5))
  const [semiC, setSemiC] = useState(numPreset(preset, 'c', initCurve === 'hyperbola' ? 3 : 3))
  const [pParam, setPParam] = useState(numPreset(preset, 'p', 2))
  const [angleDeg, setAngleDeg] = useState(initCurve === 'parabola' ? 95 : 55)

  // Mode 3: fixed-invariant (fixed pencil OR central-chord slope product)
  const [invSubMode, setInvSubMode] = useState<'pencil' | 'slopeProd'>('pencil')
  const fx = numPreset(preset, 'fx', -2)
  const fy = numPreset(preset, 'fy', -1)
  const [fixedK, setFixedK] = useState(numPreset(preset, 'k', 0.5))
  const [traces, setTraces] = useState<number[]>([-1.5, -0.5, 0.5, 1.5])
  const [showProof, setShowProof] = useState(false)
  const [thetaA, setThetaA] = useState(35)
  const [thetaP, setThetaP] = useState(118)
  const [resetTick, setResetTick] = useState(0)

  const lineMetrics = useMemo(() => {
    if (lineCurve === 'hyperbola') return computeLineHyperbola(lineA2, lineB2, k, m)
    if (lineCurve === 'parabola') return computeLineParabola(lineP, k, m)
    return computeLineEllipse(lineA2, lineB2, k, m)
  }, [lineCurve, lineA2, lineB2, lineP, k, m])

  const focusMetrics = useMemo(
    () => computeFocusMetrics(curve, semiA, semiC, pParam, angleDeg),
    [curve, semiA, semiC, pParam, angleDeg],
  )
  const fixedMeta = useMemo(() => computeFixedLinePoint(fixedK, fx, fy), [fixedK, fx, fy])
  const slopeMeta = useMemo(() => computeSlopeProduct(lineA2, lineB2, thetaA, thetaP), [lineA2, lineB2, thetaA, thetaP])

  // Notify AI companion about current lab state.
  useEffect(() => {
    if (!snapshotRef.current) return
    if (mode === 'line-ellipse') {
      snapshotRef.current({
        mode,
        lessonId,
        params: {
          curve: lineCurve,
          k: roundNum(k, 2),
          m: roundNum(m, 2),
          delta: roundNum(lineMetrics.disc, 2),
          degenerate: lineMetrics.degenerate ? 'true' : 'false',
        },
        summary: `直线 y=${roundNum(k, 2)}x+${roundNum(m, 2)} 与${lineCurve === 'ellipse' ? '椭圆' : lineCurve === 'hyperbola' ? '双曲线' : '抛物线'}，状态=${lineMetrics.state}，Δ=${roundNum(lineMetrics.disc, 2)}，|AB|=${roundNum(lineMetrics.chordLength, 2)}`,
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
    } else if (invSubMode === 'slopeProd') {
      snapshotRef.current({
        mode,
        lessonId,
        params: { subMode: 'slopeProd', thetaA, thetaP, target: roundNum(slopeMeta.target, 3) },
        summary: `椭圆中心弦斜率积验证：k_PA=${slopeMeta.kPA === null ? '∞' : roundNum(slopeMeta.kPA, 2)}，k_PB=${slopeMeta.kPB === null ? '∞' : roundNum(slopeMeta.kPB, 2)}，乘积=${slopeMeta.product === null ? '—' : roundNum(slopeMeta.product, 3)}（理论定值 ${roundNum(slopeMeta.target, 3)}）`,
      })
    } else {
      snapshotRef.current({
        mode,
        lessonId,
        params: { subMode: 'pencil', k: roundNum(fixedK, 2), fx, fy, traces: traces.length },
        summary: `定点直线簇 y=k(x${fx >= 0 ? '-' + fx : '+' + Math.abs(fx)})${fy >= 0 ? '+' + fy : fy}，当前 k=${roundNum(fixedK, 2)}，定点 (${fx},${fy})`,
      })
    }
  }, [mode, lessonId, lineCurve, lineA2, lineB2, lineP, k, m, lineMetrics, curve, pParam, focusMetrics, invSubMode, thetaA, thetaP, slopeMeta, fixedK, fx, fy, traces.length])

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
        : mode === 'line-ellipse'
          ? lineCurve === 'hyperbola'
            ? [-6.5, 5, 6.5, -5]
            : lineCurve === 'parabola'
              ? [-2.5, 5, 9, -5]
              : [-4.2, 3.2, 4.2, -3.2]
          : invSubMode === 'slopeProd'
            ? [-3.5, 2.8, 3.5, -2.8]
            : [-6, 4.5, 4.5, -4.5]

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
      if (lineCurve === 'ellipse') {
        const a = Math.sqrt(lineA2)
        const b = Math.sqrt(lineB2)
        board.create('curve', [(t: number) => a * Math.cos(t), (t: number) => b * Math.sin(t), 0, Math.PI * 2], {
          ...fixedOpts,
          strokeColor: TEAL,
          strokeWidth: 2.4,
          fillColor: '#e7f5ef',
          fillOpacity: 0.45,
        })
      } else if (lineCurve === 'hyperbola') {
        const a = Math.sqrt(lineA2)
        const b = Math.sqrt(lineB2)
        for (const sign of [-1, 1]) {
          board.create(
            'curve',
            [(t: number) => sign * a * Math.cosh(t), (t: number) => b * Math.sinh(t), -1.5, 1.5],
            { ...fixedOpts, strokeColor: TEAL, strokeWidth: 2.4 },
          )
        }
        board.create('line', [[0, 0], [a, b]], { ...fixedOpts, strokeColor: TRACE, dash: 2, strokeWidth: 1.4 })
        board.create('line', [[0, 0], [a, -b]], { ...fixedOpts, strokeColor: TRACE, dash: 2, strokeWidth: 1.4 })
      } else {
        board.create(
          'curve',
          [(t: number) => (t * t) / (2 * lineP), (t: number) => t, -5, 5],
          { ...fixedOpts, strokeColor: TEAL, strokeWidth: 2.4 },
        )
        board.create('point', [lineP / 2, 0], { fixed: true, name: 'F', size: 3, color: MUTED })
      }

      const lineColor =
        lineMetrics.state === 'intersect'
          ? BLUE
          : lineMetrics.state === 'tangent'
            ? '#2c5bc4'
            : lineMetrics.state === 'degenerate'
              ? '#7c4ab8'
              : ORANGE
      board.create('line', [[0, m], [1, k + m]], {
        ...fixedOpts,
        strokeColor: lineColor,
        strokeWidth: 2.2,
      })

      if (lineMetrics.roots.length === 2) {
        const [pA, pB] = lineMetrics.roots
        if (showProj) {
          const corner: [number, number] = [pB[0], pA[1]]
          board.create('segment', [pA, corner], { ...fixedOpts, strokeColor: BLUE, dash: 2, strokeWidth: 1.8 })
          board.create('segment', [corner, pB], { ...fixedOpts, strokeColor: TEAL, dash: 2, strokeWidth: 1.8 })
          board.create('segment', [pA, pB], { ...fixedOpts, strokeColor: ORANGE, strokeWidth: 3 })
          board.create('text', [(pA[0] + pB[0]) / 2, pA[1] - 0.28, `|x₁-x₂|=${roundNum(lineMetrics.dx, 2)}`], {
            fixed: true,
            color: BLUE,
            fontSize: 11,
          })
        }
        const footX = (-k * m) / (1 + k * k)
        const footY = k * footX + m
        board.create('segment', [[0, 0], [footX, footY]], { ...fixedOpts, strokeColor: MUTED, dash: 1, strokeWidth: 1.4 })
        board.create('point', pA, { fixed: true, name: 'A', size: 3.5, color: ORANGE })
        board.create('point', pB, { fixed: true, name: 'B', size: 3.5, color: ORANGE })
        if (lineMetrics.midpoint) {
          board.create('point', lineMetrics.midpoint, { fixed: true, name: 'M', size: 2.5, color: TEAL })
        }
      } else if (lineMetrics.roots.length === 1) {
        board.create('point', lineMetrics.roots[0], {
          fixed: true,
          name: lineMetrics.degenerate ? 'P' : 'T',
          size: 4,
          color: lineMetrics.degenerate ? '#7c4ab8' : BLUE,
        })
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
      const a = Math.sqrt(lineA2)
      const b = Math.sqrt(lineB2)
      board.create('curve', [(t: number) => a * Math.cos(t), (t: number) => b * Math.sin(t), 0, Math.PI * 2], {
        ...fixedOpts,
        strokeColor: TEAL,
        strokeWidth: invSubMode === 'slopeProd' ? 2.4 : 1.8,
        fillColor: '#eaf5f0',
        fillOpacity: 0.35,
      })
      if (invSubMode === 'slopeProd') {
        board.create('segment', [slopeMeta.A, slopeMeta.B], { ...fixedOpts, strokeColor: BLUE, strokeWidth: 2.2 })
        board.create('segment', [slopeMeta.P, slopeMeta.A], { ...fixedOpts, strokeColor: ORANGE, strokeWidth: 2.2 })
        board.create('segment', [slopeMeta.P, slopeMeta.B], { ...fixedOpts, strokeColor: ORANGE, strokeWidth: 2.2 })
        board.create('point', slopeMeta.A, { fixed: true, name: 'A', size: 3.5, color: BLUE })
        board.create('point', slopeMeta.B, { fixed: true, name: 'B', size: 3.5, color: BLUE })
        board.create('point', slopeMeta.P, { fixed: true, name: 'P', size: 4, color: ORANGE })
      } else {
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
    }

    return () => {
      if (boardRef.current) {
        JXG.JSXGraph.freeBoard(boardRef.current)
        boardRef.current = null
      }
    }
  }, [boardId, mode, lineCurve, lineA2, lineB2, lineP, k, m, showProj, lineMetrics, curve, focusMetrics, invSubMode, slopeMeta, fx, fy, fixedK, traces, resetTick])

  const resetView = () => setResetTick(t => t + 1)

  const applyPreset = (id: string) => {
    const p = CONIC_EXAM_PRESETS.find(item => item.id === id)
    if (!p) return
    setLineCurve(p.curve)
    if (p.a2) setLineA2(p.a2)
    if (p.b2) setLineB2(p.b2)
    if (p.p) setLineP(p.p)
    setK(p.k)
    setM(p.m)
  }

  return (
    <div className="conic-lab" data-conic-lab={mode}>
      <div className="conic-lab-head">
        <strong>
          {mode === 'line-ellipse'
            ? '三联动实验 · 直线与二次曲线（Δ / 退化 / 韦达 / 弦长）'
            : mode === 'focus-eccentricity'
              ? '三联动实验 · 焦点定义与离心率约束'
              : '三联动实验 · 定点残影与斜率积定值'}
        </strong>
        {mode === 'line-ellipse' && (
          <span
            className={
              'conic-lab-badge' +
              (lineMetrics.state === 'tangent' || lineMetrics.state === 'degenerate'
                ? ' is-tangent'
                : lineMetrics.state === 'disjoint'
                  ? ' is-disjoint'
                  : '')
            }
          >
            {lineMetrics.state === 'intersect'
              ? 'Δ > 0 相交'
              : lineMetrics.state === 'tangent'
                ? 'Δ = 0 相切'
                : lineMetrics.state === 'degenerate'
                  ? '退化为一次方程（1交点）'
                  : 'Δ < 0 相离'}
          </span>
        )}
      </div>

      <div id={boardId} className="conic-lab-board" aria-label="二次曲线互动坐标系（支持拖拽与滚轮缩放）" />

      {mode === 'line-ellipse' && (
        <>
          <div className="conic-lab-actions" role="tablist" aria-label="选择二次曲线类型">
            {(['ellipse', 'hyperbola', 'parabola'] as const).map(c => (
              <button
                key={c}
                type="button"
                aria-pressed={lineCurve === c}
                onClick={() => {
                  setLineCurve(c)
                  if (c === 'ellipse') {
                    setLineA2(4); setLineB2(3); setK(1); setM(0)
                  } else if (c === 'hyperbola') {
                    setLineA2(4); setLineB2(4); setK(0.5); setM(0)
                  } else {
                    setLineP(2); setK(1); setM(-1)
                  }
                }}
              >
                {c === 'ellipse' ? '椭圆' : c === 'hyperbola' ? '双曲线' : '抛物线'}
              </button>
            ))}
          </div>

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
            {CONIC_EXAM_PRESETS.map(item => (
              <button key={item.id} type="button" title={item.note} onClick={() => applyPreset(item.id)}>
                {item.label}
              </button>
            ))}
            <button type="button" aria-pressed={showProj} onClick={() => setShowProj(v => !v)}>
              {showProj ? '隐藏投影直角三角形' : '对比 |x₁-x₂| 与 |AB|'}
            </button>
            <button
              type="button"
              onClick={() => {
                setLineCurve('ellipse'); setLineA2(4); setLineB2(3); setK(1); setM(3.2)
              }}
            >
              错因演示：Δ&lt;0 相离
            </button>
            <button type="button" onClick={resetView}>复位视野</button>
          </div>

          <div className="conic-lab-algebra">
            <div>
              联立消元：<Formula value={buildLineConicLatex(lineMetrics)} />
            </div>
            <div className="conic-lab-metrics">
              <div className="conic-lab-metric">
                <small>判别式 Δ</small>
                <strong>{lineMetrics.degenerate ? '退化' : roundNum(lineMetrics.disc, 2)}</strong>
              </div>
              <div className="conic-lab-metric">
                <small>x₁ + x₂</small>
                <strong>{lineMetrics.sumRoots === null ? '—' : roundNum(lineMetrics.sumRoots, 2)}</strong>
              </div>
              <div className="conic-lab-metric">
                <small>x₁ · x₂</small>
                <strong>{lineMetrics.prodRoots === null ? '—' : roundNum(lineMetrics.prodRoots, 2)}</strong>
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
            {lineMetrics.state === 'degenerate' && (
              <p className="conic-lab-warn">
                {lineCurve === 'hyperbola'
                  ? '二次项系数 A = b² − a²k² = 0：直线平行于双曲线渐近线，退化为一次方程，只有 1 个交点（不能套韦达定理）。'
                  : 'k = 0：水平线 y = m 平行于抛物线对称轴，退化为一次方程，只有 1 个交点。'}
              </p>
            )}
            {lineMetrics.state === 'disjoint' && (
              <p className="conic-lab-warn">当前 Δ &lt; 0：直线与曲线无实交点，此时不能直接套用韦达定理求弦长。</p>
            )}
            {lineMetrics.state === 'intersect' && showProj && (
              <p className="conic-lab-proof">
                斜率因子 √(1+k²) ≈ {roundNum(Math.sqrt(1 + k * k), 2)}，所以 |AB| = {roundNum(lineMetrics.chordLength, 2)}，而非水平投影 {roundNum(lineMetrics.dx, 2)}。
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
                    setSemiA(5); setSemiC(3); setAngleDeg(55)
                  } else if (c === 'hyperbola') {
                    setSemiA(2); setSemiC(3); setAngleDeg(60)
                  } else {
                    setPParam(2); setAngleDeg(95)
                  }
                }}
              >
                {c === 'ellipse' ? '椭圆' : c === 'hyperbola' ? '双曲线' : '抛物线'}
              </button>
            ))}
            <button type="button" onClick={resetView}>复位视野</button>
          </div>

          <div className="conic-lab-controls">
            {curve !== 'parabola' ? (
              <>
                <label className="conic-lab-slider">
                  <span className="conic-lab-slider-top">
                    <span>半实/长轴 a</span>
                    <strong>{roundNum(focusMetrics.a, 2)}</strong>
                  </span>
                  <input type="range" min={curve === 'ellipse' ? 2.5 : 1.2} max={6} step={0.1} value={semiA} onChange={e => setSemiA(+e.target.value)} />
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
                <input type="range" min={0.6} max={4} step={0.2} value={pParam} onChange={e => setPParam(+e.target.value)} />
              </label>
            )}
            <label className="conic-lab-slider">
              <span className="conic-lab-slider-top">
                <span>动点 P 位置</span>
                <strong>{angleDeg}°</strong>
              </span>
              <input type="range" min={curve === 'parabola' ? -150 : 0} max={curve === 'parabola' ? 150 : 360} step={5} value={angleDeg} onChange={e => setAngleDeg(+e.target.value)} />
            </label>
          </div>

          <div className="conic-lab-algebra">
            <div className="conic-lab-metrics">
              {curve === 'parabola' ? (
                <>
                  <div className="conic-lab-metric"><small>焦点 F</small><strong>({roundNum(pParam / 2, 2)}, 0)</strong></div>
                  <div className="conic-lab-metric"><small>|PF|</small><strong>{roundNum(focusMetrics.pf1, 2)}</strong></div>
                  <div className="conic-lab-metric"><small>P 到准线距离</small><strong>{roundNum(focusMetrics.pf2, 2)}</strong></div>
                </>
              ) : (
                <>
                  <div className="conic-lab-metric"><small>离心率 e = c/a</small><strong>{roundNum(focusMetrics.e, 3)}</strong></div>
                  <div className="conic-lab-metric"><small>半轴 b</small><strong>{roundNum(focusMetrics.b, 2)}</strong></div>
                  <div className="conic-lab-metric"><small>|PF₁| / |PF₂|</small><strong>{roundNum(focusMetrics.pf1, 2)} / {roundNum(focusMetrics.pf2, 2)}</strong></div>
                  <div className="conic-lab-metric"><small>{curve === 'ellipse' ? '|PF₁|+|PF₂| = 2a' : '||PF₁|−|PF₂|| = 2a'}</small><strong>{roundNum(focusMetrics.invariantValue, 2)}</strong></div>
                </>
              )}
            </div>
          </div>
        </>
      )}

      {mode === 'fixed-invariant' && (
        <>
          <div className="conic-lab-actions" role="tablist" aria-label="切换定点与定值实验">
            <button type="button" aria-pressed={invSubMode === 'pencil'} onClick={() => setInvSubMode('pencil')}>定点直线簇</button>
            <button type="button" aria-pressed={invSubMode === 'slopeProd'} onClick={() => setInvSubMode('slopeProd')}>垂径斜率积定值</button>
            <button type="button" onClick={resetView}>复位视野</button>
          </div>

          {invSubMode === 'pencil' ? (
            <>
              <div className="conic-lab-controls">
                <label className="conic-lab-slider">
                  <span className="conic-lab-slider-top"><span>参数斜率 k</span><strong>{roundNum(fixedK, 2)}</strong></span>
                  <input type="range" min={-2.5} max={2.5} step={0.1} value={fixedK} onChange={e => setFixedK(+e.target.value)} />
                </label>
              </div>
              <div className="conic-lab-actions">
                <button type="button" onClick={() => setTraces(prev => (prev.includes(fixedK) ? prev : [...prev.slice(-7), fixedK]))}>留下当前位置残影</button>
                <button type="button" onClick={() => setTraces([])}>清空残影</button>
                <button type="button" aria-pressed={showProof} onClick={() => setShowProof(v => !v)}>
                  {showProof ? '收起代数消参' : '查看代数消参过程'}
                </button>
              </div>
              <div className="conic-lab-algebra">
                <div>当前直线：<Formula value={`y=${roundNum(fixedMeta.k, 2)}x${fixedMeta.intercept >= 0 ? '+' : ''}${roundNum(fixedMeta.intercept, 2)}`} /></div>
                {showProof && (
                  <p className="conic-lab-proof">
                    按参数归类：<code>k(x {fx >= 0 ? `− ${fx}` : `+ ${Math.abs(fx)}`}) − (y {fy >= 0 ? `− ${fy}` : `+ ${Math.abs(fy)}`}) = 0</code>。令括号同时为 0，即锁定定点 <strong>({fx}, {fy})</strong>。
                  </p>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="conic-lab-controls">
                <label className="conic-lab-slider">
                  <span className="conic-lab-slider-top"><span>中心弦端点 A 角度</span><strong>{thetaA}°</strong></span>
                  <input type="range" min={5} max={175} step={5} value={thetaA} onChange={e => setThetaA(+e.target.value)} />
                </label>
                <label className="conic-lab-slider">
                  <span className="conic-lab-slider-top"><span>动点 P 角度</span><strong>{thetaP}°</strong></span>
                  <input type="range" min={5} max={355} step={5} value={thetaP} onChange={e => setThetaP(+e.target.value)} />
                </label>
              </div>
              <div className="conic-lab-algebra">
                <div className="conic-lab-metrics">
                  <div className="conic-lab-metric"><small>k_PA</small><strong>{slopeMeta.kPA === null ? '竖直' : roundNum(slopeMeta.kPA, 3)}</strong></div>
                  <div className="conic-lab-metric"><small>k_PB</small><strong>{slopeMeta.kPB === null ? '竖直' : roundNum(slopeMeta.kPB, 3)}</strong></div>
                  <div className="conic-lab-metric"><small>实时乘积 k_PA·k_PB</small><strong>{slopeMeta.product === null ? '—' : roundNum(slopeMeta.product, 4)}</strong></div>
                  <div className="conic-lab-metric"><small>理论定值 −b²/a²</small><strong>{roundNum(slopeMeta.target, 4)}</strong></div>
                </div>
                <p className="conic-lab-proof">
                  无论 A 和 P 怎么动（只要不重合、斜率存在），<strong>k_PA · k_PB = (y₁²−y₀²)/(x₁²−x₀²) = −b²/a² = {roundNum(slopeMeta.target, 3)}</strong> 恒定不变。
                </p>
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
