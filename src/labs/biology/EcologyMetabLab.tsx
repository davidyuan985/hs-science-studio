import { useEffect, useMemo, useState } from 'react'
import type { LabComponentProps } from '../registry'
import { PredictBar } from '../PredictBar'
import { Formula } from '../../ui'
import {
  simulatePhotosynthesis,
  simulatePopulation,
  type EcologyMetabSubMode,
  type PlantType,
} from './ecologyMetabEngine'
import '../lab-shell.css'

const W = 560
const H = 264
const PAD = { left: 50, right: 20, top: 24, bottom: 38 }
const PW = W - PAD.left - PAD.right
const PH = H - PAD.top - PAD.bottom

function sx(x: number, xMax: number): number {
  return PAD.left + (x / xMax) * PW
}

function sy(v: number, vMin: number, vMax: number): number {
  return PAD.top + ((vMax - v) / (vMax - vMin)) * PH
}

export default function EcologyMetabLab({ lessonId, mode, preset, onSnapshot }: LabComponentProps) {
  const initSub: EcologyMetabSubMode =
    preset?.subMode === 'photosynthesis' ? 'photosynthesis' : 'population'
  const [subMode, setSubMode] = useState<EcologyMetabSubMode>(initSub)

  // Population state
  const [K, setK] = useState(500)
  const [r, setR] = useState(0.45)
  const [N0, setN0] = useState(30)

  // Photosynthesis state
  const [plantType, setPlantType] = useState<PlantType>('c3')
  const [light, setLight] = useState(60)
  const [respRate, setRespRate] = useState(4)

  const pop = useMemo(() => simulatePopulation({ K, r, N0 }), [K, r, N0])
  const photo = useMemo(
    () => simulatePhotosynthesis({ plantType, light, respRate }),
    [plantType, light, respRate],
  )

  const finalPop = pop.points[pop.points.length - 1]

  useEffect(() => {
    if (subMode === 'population') {
      onSnapshot?.({
        mode,
        lessonId,
        params: { subMode, K, r, N0 },
        summary: `种群增长(K=${K}, r=${r}, N0=${N0})：K/2=${pop.halfK}，最大增长速率=${pop.maxRate}，达K/2时间=${pop.tHalfK}。`,
      })
    } else {
      onSnapshot?.({
        mode,
        lessonId,
        params: { subMode, plantType, light, respRate },
        summary: `光合呼吸(${plantType.toUpperCase()}, 光照=${light}, 呼吸=${respRate})：总光合=${photo.pGross}，净光合=${photo.pNet}，光补偿点=${photo.lcp ?? '无'}。`,
      })
    }
  }, [subMode, K, r, N0, plantType, light, respRate, pop, photo, lessonId, mode, onSnapshot])

  // Population chart scaling
  const popYMax = Math.max(K * 1.15, N0 * 1.2, 100)
  const sPath = useMemo(
    () =>
      pop.points
        .map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.t, 20).toFixed(1)},${sy(p.nS, 0, popYMax).toFixed(1)}`)
        .join(' '),
    [pop.points, popYMax],
  )
  const jPath = useMemo(
    () =>
      pop.points
        .map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.t, 20).toFixed(1)},${sy(Math.min(p.nJ, popYMax * 1.05), 0, popYMax).toFixed(1)}`)
        .join(' '),
    [pop.points, popYMax],
  )

  // Photosynthesis chart scaling
  const phMin = Math.min(-respRate - 3, -10)
  const phMax = Math.max(photo.pMax + 4, 42)
  const grossPath = useMemo(
    () =>
      photo.points
        .map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.light, 150).toFixed(1)},${sy(p.pGross, phMin, phMax).toFixed(1)}`)
        .join(' '),
    [photo.points, phMin, phMax],
  )
  const netPath = useMemo(
    () =>
      photo.points
        .map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.light, 150).toFixed(1)},${sy(p.pNet, phMin, phMax).toFixed(1)}`)
        .join(' '),
    [photo.points, phMin, phMax],
  )

  const popYTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(popYMax * f))
  const phYTicks = [-20, -10, 0, 10, 20, 30, 40].filter((v) => v >= phMin && v <= phMax)

  return (
    <div className="slab">
      <div className="slab-head">
        <strong>种群增长与光合呼吸平衡实验室</strong>
        <small>S 型 / J 型对照 · 光补偿点与 C₃/C₄ 光合特性</small>
      </div>

      <div className="slab-presets">
        <button
          type="button"
          className="slab-chip"
          aria-pressed={subMode === 'population'}
          onClick={() => setSubMode('population')}
        >
          种群 S 型 / J 型增长
        </button>
        <button
          type="button"
          className="slab-chip"
          aria-pressed={subMode === 'photosynthesis'}
          onClick={() => setSubMode('photosynthesis')}
        >
          光合作用与呼吸平衡
        </button>
      </div>

      {subMode === 'population' ? (
        <>
          <PredictBar
            question="在环境容纳量为 K 的 S 型（逻辑斯谛）增长中，种群增长速率达到最大值时的种群数量是多少？"
            options={['N = K/4', 'N = K/2', 'N = K']}
            correctIndex={1}
            explanation="增长速率 dN/dt = rN(1 − N/K) 是关于 N 的开口向下二次函数，在 N = K/2 处取极大值 rK/4；在 N = K 时增长速率趋近 0。"
          />

          <div className="slab-controls">
            <label className="slab-ctrl">
              <span className="slab-ctrl-row">
                <span>环境容纳量 K</span>
                <b>{K}</b>
              </span>
              <input
                type="range"
                min={100}
                max={1000}
                step={20}
                value={K}
                onChange={(e) => setK(Number(e.target.value))}
              />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row">
                <span>内禀增长率 r</span>
                <b>{r.toFixed(2)}</b>
              </span>
              <input
                type="range"
                min={0.1}
                max={1.0}
                step={0.05}
                value={r}
                onChange={(e) => setR(Number(e.target.value))}
              />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row">
                <span>起始数量 N₀</span>
                <b>{N0}</b>
              </span>
              <input
                type="range"
                min={10}
                max={300}
                step={10}
                value={N0}
                onChange={(e) => setN0(Number(e.target.value))}
              />
            </label>
          </div>

          <div className="slab-canvas">
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="种群 S 型与 J 型增长曲线对照">
              <defs>
                <clipPath id="slab-pop-clip">
                  <rect x={PAD.left} y={PAD.top} width={PW} height={PH} />
                </clipPath>
              </defs>

              {/* Grid */}
              {popYTicks.map((v) => (
                <g key={v}>
                  <line
                    x1={PAD.left}
                    y1={sy(v, 0, popYMax)}
                    x2={W - PAD.right}
                    y2={sy(v, 0, popYMax)}
                    stroke="var(--slab-grid)"
                    strokeWidth={1}
                  />
                  <text
                    x={PAD.left - 8}
                    y={sy(v, 0, popYMax) + 4}
                    textAnchor="end"
                    fontSize={10.5}
                    fill="var(--slab-muted)"
                  >
                    {v}
                  </text>
                </g>
              ))}
              {[0, 4, 8, 12, 16, 20].map((t) => (
                <g key={t}>
                  <line
                    x1={sx(t, 20)}
                    y1={PAD.top}
                    x2={sx(t, 20)}
                    y2={H - PAD.bottom}
                    stroke="var(--slab-grid)"
                    strokeWidth={1}
                  />
                  <text
                    x={sx(t, 20)}
                    y={H - PAD.bottom + 16}
                    textAnchor="middle"
                    fontSize={10.5}
                    fill="var(--slab-muted)"
                  >
                    {t}
                  </text>
                </g>
              ))}

              {/* K line & K/2 line */}
              <line
                x1={PAD.left}
                y1={sy(K, 0, popYMax)}
                x2={W - PAD.right}
                y2={sy(K, 0, popYMax)}
                stroke="var(--slab-warn)"
                strokeWidth={1.3}
                strokeDasharray="6 4"
              />
              <text
                x={W - PAD.right - 4}
                y={sy(K, 0, popYMax) - 5}
                textAnchor="end"
                fontSize={10.5}
                fontWeight={600}
                fill="var(--slab-warn)"
              >
                K = {K}
              </text>

              <line
                x1={PAD.left}
                y1={sy(pop.halfK, 0, popYMax)}
                x2={W - PAD.right}
                y2={sy(pop.halfK, 0, popYMax)}
                stroke="var(--slab-muted)"
                strokeWidth={1}
                strokeDasharray="3 4"
              />

              {/* Axes */}
              <line x1={PAD.left} y1={PAD.top} x2={PAD.left} y2={H - PAD.bottom} stroke="var(--slab-axis)" strokeWidth={1.4} />
              <line x1={PAD.left} y1={H - PAD.bottom} x2={W - PAD.right} y2={H - PAD.bottom} stroke="var(--slab-axis)" strokeWidth={1.4} />

              {/* Legend */}
              <g fontSize={10.5} fill="var(--slab-text)">
                <line x1={PAD.left + 8} y1={13} x2={PAD.left + 26} y2={13} stroke="var(--slab-curve-a)" strokeWidth={2.6} />
                <text x={PAD.left + 30} y={16}>S 型（有环境阻力）</text>
                <line x1={PAD.left + 144} y1={13} x2={PAD.left + 162} y2={13} stroke="var(--slab-curve-b)" strokeWidth={2.2} strokeDasharray="5 4" />
                <text x={PAD.left + 166} y={16}>J 型（理想对照）</text>
              </g>

              {/* Curves clipped to plot area */}
              <g clipPath="url(#slab-pop-clip)">
                <path d={jPath} fill="none" stroke="var(--slab-curve-b)" strokeWidth={2} strokeDasharray="5 4" />
                <path d={sPath} fill="none" stroke="var(--slab-curve-a)" strokeWidth={2.8} />
              </g>

              {/* K/2 inflection marker */}
              {N0 < K && pop.tHalfK <= 20 && (
                <>
                  <line
                    x1={sx(pop.tHalfK, 20)}
                    y1={sy(pop.halfK, 0, popYMax)}
                    x2={sx(pop.tHalfK, 20)}
                    y2={H - PAD.bottom}
                    stroke="var(--slab-accent)"
                    strokeWidth={1.1}
                    strokeDasharray="3 3"
                  />
                  <circle
                    cx={sx(pop.tHalfK, 20)}
                    cy={sy(pop.halfK, 0, popYMax)}
                    r={5}
                    fill="var(--slab-accent)"
                    stroke="var(--slab-canvas)"
                    strokeWidth={1.5}
                  />
                  <text
                    x={sx(pop.tHalfK, 20) + 8}
                    y={sy(pop.halfK, 0, popYMax) + 14}
                    fontSize={10.5}
                    fontWeight={650}
                    fill="var(--slab-accent)"
                  >
                    拐点 K/2 ({pop.tHalfK.toFixed(1)}, {pop.halfK})
                  </text>
                </>
              )}

              <text x={W - PAD.right} y={H - 8} textAnchor="end" fontSize={10.5} fill="var(--slab-muted)">
                时间 t
              </text>
            </svg>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">
              拐点 K/2
              <strong>{pop.halfK}</strong>
            </div>
            <div className="slab-metric">
              最大增长速率 rK/4
              <strong>{pop.maxRate}</strong>
            </div>
            <div className="slab-metric">
              达 K/2 所需时间
              <strong>{N0 < K ? pop.tHalfK : '已≥K'}</strong>
            </div>
            <div className="slab-metric">
              t=20 时 S 型数量
              <strong>{finalPop.nS}</strong>
            </div>
          </div>

          <div className="slab-note" style={{ marginBottom: 8 }}>
            <Formula
              value={`N_S(t)=\\frac{K}{1+\\frac{K-N_0}{N_0}e^{-rt}},\\qquad v_{\\max}=\\frac{rK}{4}=${pop.maxRate}`}
            />
          </div>
          <div className="slab-note">
            资源有限时环境阻力使种群呈 S 型增长：在 <strong>N = K/2</strong> 处增长速率最大（渔业捕捞后宜维持在 K/2，防治害虫则应在 K/2 之前介入）；J 型曲线代表无环境阻力的理想指数增长。
          </div>
        </>
      ) : (
        <>
          <PredictBar
            question="在其他条件不变时，若呼吸速率增大（如升高夜间或昼间温度），光补偿点（LCP）会向哪个方向移动？"
            options={['向左移动（降低）', '向右移动（升高）', '位置不变']}
            correctIndex={1}
            explanation="光补偿点满足 P总(I) = 呼吸速率 R。R 增大时，需要更强的光照才能让总光合速率抵消呼吸消耗，因此 LCP 右移。"
          />

          <div className="slab-actions">
            <button
              type="button"
              className={'slab-btn' + (plantType === 'c3' ? ' primary' : '')}
              aria-pressed={plantType === 'c3'}
              onClick={() => setPlantType('c3')}
            >
              C₃ 植物（Pmax=24）
            </button>
            <button
              type="button"
              className={'slab-btn' + (plantType === 'c4' ? ' primary' : '')}
              aria-pressed={plantType === 'c4'}
              onClick={() => setPlantType('c4')}
            >
              C₄ 植物（Pmax=38）
            </button>
          </div>

          <div className="slab-controls">
            <label className="slab-ctrl">
              <span className="slab-ctrl-row">
                <span>当前光照强度</span>
                <b>{light}</b>
              </span>
              <input
                type="range"
                min={0}
                max={150}
                step={2}
                value={light}
                onChange={(e) => setLight(Number(e.target.value))}
              />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row">
                <span>呼吸速率 R</span>
                <b>{respRate.toFixed(1)}</b>
              </span>
              <input
                type="range"
                min={1}
                max={30}
                step={0.5}
                value={respRate}
                onChange={(e) => setRespRate(Number(e.target.value))}
              />
            </label>
          </div>

          <div className="slab-canvas">
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="净光合速率与总光合速率随光照强度变化曲线">
              {/* Horizontal grid */}
              {phYTicks.map((v) => (
                <g key={v}>
                  <line
                    x1={PAD.left}
                    y1={sy(v, phMin, phMax)}
                    x2={W - PAD.right}
                    y2={sy(v, phMin, phMax)}
                    stroke={v === 0 ? 'var(--slab-axis)' : 'var(--slab-grid)'}
                    strokeWidth={v === 0 ? 1.5 : 1}
                  />
                  <text
                    x={PAD.left - 8}
                    y={sy(v, phMin, phMax) + 4}
                    textAnchor="end"
                    fontSize={10.5}
                    fill="var(--slab-muted)"
                  >
                    {v}
                  </text>
                </g>
              ))}

              {/* Vertical grid */}
              {[0, 30, 60, 90, 120, 150].map((l) => (
                <g key={l}>
                  <line
                    x1={sx(l, 150)}
                    y1={PAD.top}
                    x2={sx(l, 150)}
                    y2={H - PAD.bottom}
                    stroke="var(--slab-grid)"
                    strokeWidth={1}
                  />
                  <text
                    x={sx(l, 150)}
                    y={H - PAD.bottom + 16}
                    textAnchor="middle"
                    fontSize={10.5}
                    fill="var(--slab-muted)"
                  >
                    {l}
                  </text>
                </g>
              ))}

              {/* Axes */}
              <line x1={PAD.left} y1={PAD.top} x2={PAD.left} y2={H - PAD.bottom} stroke="var(--slab-axis)" strokeWidth={1.4} />
              <line x1={PAD.left} y1={H - PAD.bottom} x2={W - PAD.right} y2={H - PAD.bottom} stroke="var(--slab-axis)" strokeWidth={1.4} />

              {/* Legend */}
              <g fontSize={10.5} fill="var(--slab-text)">
                <line x1={PAD.left + 8} y1={13} x2={PAD.left + 26} y2={13} stroke="var(--slab-curve-a)" strokeWidth={2.6} />
                <text x={PAD.left + 30} y={16}>净光合速率 P净</text>
                <line x1={PAD.left + 126} y1={13} x2={PAD.left + 144} y2={13} stroke="var(--slab-curve-c)" strokeWidth={2} strokeDasharray="5 4" />
                <text x={PAD.left + 148} y={16}>总光合速率 P总</text>
              </g>

              {/* Curves */}
              <path d={grossPath} fill="none" stroke="var(--slab-curve-c)" strokeWidth={2} strokeDasharray="5 4" />
              <path d={netPath} fill="none" stroke="var(--slab-curve-a)" strokeWidth={2.8} />

              {/* Current light vertical guide & point */}
              <line
                x1={sx(light, 150)}
                y1={PAD.top}
                x2={sx(light, 150)}
                y2={H - PAD.bottom}
                stroke="var(--slab-accent)"
                strokeWidth={1.1}
                strokeDasharray="3 3"
              />
              <circle
                cx={sx(light, 150)}
                cy={sy(photo.pNet, phMin, phMax)}
                r={5}
                fill="var(--slab-curve-a)"
                stroke="var(--slab-canvas)"
                strokeWidth={1.5}
              />

              {/* LCP marker */}
              {photo.lcp !== null && photo.lcp <= 150 && (
                <>
                  <circle
                    cx={sx(photo.lcp, 150)}
                    cy={sy(0, phMin, phMax)}
                    r={5.2}
                    fill="var(--slab-warn)"
                    stroke="var(--slab-canvas)"
                    strokeWidth={1.5}
                  />
                  <text
                    x={sx(photo.lcp, 150) + (photo.lcp > 110 ? -8 : 8)}
                    y={sy(0, phMin, phMax) + 15}
                    textAnchor={photo.lcp > 110 ? 'end' : 'start'}
                    fontSize={10.5}
                    fontWeight={650}
                    fill="var(--slab-warn)"
                  >
                    LCP = {photo.lcp.toFixed(1)}
                  </text>
                </>
              )}

              <text x={W - PAD.right} y={H - 8} textAnchor="end" fontSize={10.5} fill="var(--slab-muted)">
                光照强度 I
              </text>
            </svg>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">
              当前光照
              <strong>{light}</strong>
            </div>
            <div className="slab-metric">
              总光合速率 P总
              <strong>{photo.pGross.toFixed(2)}</strong>
            </div>
            <div className="slab-metric">
              净光合速率 P净
              <strong style={{ color: photo.pNet >= 0 ? 'var(--slab-ok)' : 'var(--slab-bad)' }}>
                {photo.pNet >= 0 ? '+' : ''}
                {photo.pNet.toFixed(2)}
              </strong>
            </div>
            <div className="slab-metric">
              光补偿点 LCP
              <strong>{photo.lcp !== null ? photo.lcp.toFixed(1) : '无（R ≥ Pmax）'}</strong>
            </div>
          </div>

          <div className="slab-note" style={{ marginBottom: 8 }}>
            <Formula
              value={`P_{\\text{净}} = P_{\\text{总}} - R = \\frac{P_{\\max} I}{K_m + I} - R,\\qquad P_{\\max}=${photo.pMax},\\ K_m=${photo.km}`}
            />
          </div>
          <div className="slab-note">
            {photo.pNet < 0
              ? '当前光照低于光补偿点，总光合速率小于呼吸速率，植物有机物净消耗。'
              : photo.pNet === 0
                ? '恰好处于光补偿点，总光合速率等于呼吸速率，有机物净积累为 0。'
                : '当前光照高于光补偿点，净光合速率为正，植物正在净积累有机物。'}
            {' '}C₄ 植物（如玉米、甘蔗）相较 C₃ 植物具有更高的光饱和点与最大光合能力（Pmax=38 vs 24）。
          </div>
        </>
      )}
    </div>
  )
}
