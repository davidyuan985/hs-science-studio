import { useEffect, useMemo, useState } from 'react'
import type { LabComponentProps } from '../registry'
import { PredictBar } from '../PredictBar'
import { Formula } from '../../ui'
import {
  simulateActionPotential,
  simulateCellDivision,
  type DivisionMode,
  type NerveDivisionSubMode,
  type StimulusLevel,
} from './nerveDivisionEngine'
import '../lab-shell.css'

const STIM_OPTS: Array<{ id: StimulusLevel; label: string }> = [
  { id: 'sub', label: '阈下刺激' },
  { id: 'supra', label: '阈上刺激' },
  { id: 'strong', label: '强刺激' },
]

const W = 560
const H = 260
const PAD = { left: 48, right: 20, top: 22, bottom: 38 }
const PW = W - PAD.left - PAD.right
const PH = H - PAD.top - PAD.bottom

function sx(t: number, tMax: number): number {
  return PAD.left + (t / tMax) * PW
}

function syMv(mv: number): number {
  const minMv = -90
  const maxMv = 60
  return PAD.top + ((maxMv - mv) / (maxMv - minMv)) * PH
}

function syCount(v: number): number {
  const minV = 0
  const maxV = 10
  return PAD.top + ((maxV - v) / (maxV - minV)) * PH
}

export default function NerveDivisionLab({ lessonId, mode, preset, onSnapshot }: LabComponentProps) {
  const initSub: NerveDivisionSubMode =
    preset?.subMode === 'division' ? 'division' : 'nerve'
  const [subMode, setSubMode] = useState<NerveDivisionSubMode>(initSub)

  // Nerve action potential state
  const [extNaRatio, setExtNaRatio] = useState(1.0)
  const [stimulusLevel, setStimulusLevel] = useState<StimulusLevel>('supra')

  // Cell division state
  const [divMode, setDivMode] = useState<DivisionMode>('meiosis')
  const [stageIndex, setStageIndex] = useState(2)

  const ap = useMemo(
    () => simulateActionPotential({ extNaRatio, stimulusLevel }),
    [extNaRatio, stimulusLevel],
  )

  const div = useMemo(
    () => simulateCellDivision({ mode: divMode, stageIndex }),
    [divMode, stageIndex],
  )

  const clampedStageIdx = Math.max(0, Math.min(div.stages.length - 1, stageIndex))

  useEffect(() => {
    if (subMode === 'nerve') {
      onSnapshot?.({
        mode,
        lessonId,
        params: { subMode, extNaRatio, stimulusLevel },
        summary: `动作电位(${stimulusLevel}, 胞外Na+=${extNaRatio.toFixed(2)}×)：${ap.fired ? `已触发，峰值 ${ap.peakMv} mV` : `未触发，仅局部去极化至 ${ap.peakMv} mV`}。`,
      })
    } else {
      onSnapshot?.({
        mode,
        lessonId,
        params: { subMode, divMode, stageIndex: clampedStageIdx },
        summary: `细胞分裂(${divMode}, ${div.current.label})：核DNA=${div.current.nuclearDNA}，染色体=${div.current.chromosomes}，染色单体=${div.current.chromatids}，单染色体DNA=${div.current.dnaPerChrom}。`,
      })
    }
  }, [subMode, extNaRatio, stimulusLevel, divMode, clampedStageIdx, ap, div, lessonId, mode, onSnapshot])

  const apPath = useMemo(
    () =>
      ap.points
        .map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.t, 10).toFixed(1)},${syMv(p.mv).toFixed(1)}`)
        .join(' '),
    [ap.points],
  )

  const peakPoint = useMemo(() => {
    let best = ap.points[0]
    for (const p of ap.points) {
      if (p.mv > best.mv) best = p
    }
    return best
  }, [ap.points])

  const troughPoint = useMemo(() => {
    let best = ap.points[0]
    for (const p of ap.points) {
      if (p.mv < best.mv) best = p
    }
    return best
  }, [ap.points])

  const stageStepX = (idx: number) =>
    div.stages.length > 1 ? PAD.left + (idx / (div.stages.length - 1)) * PW : PAD.left + PW / 2

  const dnaLine = div.stages
    .map((s, i) => `${i === 0 ? 'M' : 'L'}${stageStepX(i).toFixed(1)},${syCount(s.nuclearDNA).toFixed(1)}`)
    .join(' ')
  const chromLine = div.stages
    .map((s, i) => `${i === 0 ? 'M' : 'L'}${stageStepX(i).toFixed(1)},${syCount(s.chromosomes).toFixed(1)}`)
    .join(' ')
  const tidLine = div.stages
    .map((s, i) => `${i === 0 ? 'M' : 'L'}${stageStepX(i).toFixed(1)},${syCount(s.chromatids).toFixed(1)}`)
    .join(' ')

  return (
    <div className="slab">
      <div className="slab-head">
        <strong>神经冲动与细胞分裂曲线实验室</strong>
        <small>动作电位全或无 · 核 DNA / 染色体 / 着丝粒分裂</small>
      </div>

      <div className="slab-presets">
        <button
          type="button"
          className="slab-chip"
          aria-pressed={subMode === 'nerve'}
          onClick={() => setSubMode('nerve')}
        >
          动作电位（Vm–t）
        </button>
        <button
          type="button"
          className="slab-chip"
          aria-pressed={subMode === 'division'}
          onClick={() => setSubMode('division')}
        >
          有丝 / 减数分裂曲线
        </button>
      </div>

      {subMode === 'nerve' ? (
        <>
          <PredictBar
            question="同一神经纤维在胞外 Na⁺ 浓度不变时，把“阈上刺激”增大为“强刺激”，动作电位峰值会怎样变化？"
            options={['明显升高', '保持不变', '反而降低']}
            correctIndex={1}
            explanation="动作电位遵循“全或无”原则：一旦达到阈电位，其峰值仅由胞外 Na⁺ 浓度梯度决定，与刺激强度无关；改变胞外 Na⁺ 滑块才会改变峰值。"
          />

          <div className="slab-actions">
            {STIM_OPTS.map((o) => (
              <button
                key={o.id}
                type="button"
                className={'slab-btn' + (stimulusLevel === o.id ? ' primary' : '')}
                aria-pressed={stimulusLevel === o.id}
                onClick={() => setStimulusLevel(o.id)}
              >
                {o.label}
              </button>
            ))}
          </div>

          <div className="slab-controls">
            <label className="slab-ctrl">
              <span className="slab-ctrl-row">
                <span>胞外 Na⁺ 相对浓度</span>
                <b>{extNaRatio.toFixed(2)}×</b>
              </span>
              <input
                type="range"
                min={0.25}
                max={2.0}
                step={0.05}
                value={extNaRatio}
                onChange={(e) => setExtNaRatio(Number(e.target.value))}
              />
            </label>
          </div>

          <div className="slab-canvas">
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="动作电位膜电位随时间变化曲线">
              {/* Horizontal grid */}
              {[-80, -70, -55, -30, 0, 30, 60].map((mv) => (
                <g key={mv}>
                  <line
                    x1={PAD.left}
                    y1={syMv(mv)}
                    x2={W - PAD.right}
                    y2={syMv(mv)}
                    stroke={mv === -55 ? 'var(--slab-warn)' : 'var(--slab-grid)'}
                    strokeWidth={mv === -55 ? 1.3 : 1}
                    strokeDasharray={mv === -55 ? '5 4' : mv === 0 ? '2 3' : undefined}
                  />
                  <text
                    x={PAD.left - 7}
                    y={syMv(mv) + 4}
                    textAnchor="end"
                    fontSize={10.5}
                    fill={mv === -55 ? 'var(--slab-warn)' : 'var(--slab-muted)'}
                  >
                    {mv}
                  </text>
                </g>
              ))}

              {/* Vertical grid */}
              {[0, 2, 4, 6, 8, 10].map((t) => (
                <g key={t}>
                  <line
                    x1={sx(t, 10)}
                    y1={PAD.top}
                    x2={sx(t, 10)}
                    y2={H - PAD.bottom}
                    stroke="var(--slab-grid)"
                    strokeWidth={1}
                  />
                  <text
                    x={sx(t, 10)}
                    y={H - PAD.bottom + 15}
                    textAnchor="middle"
                    fontSize={10.5}
                    fill="var(--slab-muted)"
                  >
                    {t}
                  </text>
                </g>
              ))}

              {/* Axes */}
              <line
                x1={PAD.left}
                y1={PAD.top}
                x2={PAD.left}
                y2={H - PAD.bottom}
                stroke="var(--slab-axis)"
                strokeWidth={1.4}
              />
              <line
                x1={PAD.left}
                y1={H - PAD.bottom}
                x2={W - PAD.right}
                y2={H - PAD.bottom}
                stroke="var(--slab-axis)"
                strokeWidth={1.4}
              />

              {/* Threshold label */}
              <text
                x={W - PAD.right - 4}
                y={syMv(-55) - 4}
                textAnchor="end"
                fontSize={10.5}
                fill="var(--slab-warn)"
                fontWeight={600}
              >
                阈电位 -55 mV
              </text>

              {/* Axis titles */}
              <text x={PAD.left - 34} y={PAD.top - 7} fontSize={10.5} fill="var(--slab-muted)">
                Vm (mV)
              </text>
              <text x={W - PAD.right} y={H - 8} textAnchor="end" fontSize={10.5} fill="var(--slab-muted)">
                时间 t (ms)
              </text>

              {/* Waveform */}
              <path
                d={apPath}
                fill="none"
                stroke={ap.fired ? 'var(--slab-curve-a)' : 'var(--slab-curve-c)'}
                strokeWidth={2.8}
                strokeLinejoin="round"
                strokeLinecap="round"
              />

              {/* Peak marker */}
              <circle
                cx={sx(peakPoint.t, 10)}
                cy={syMv(peakPoint.mv)}
                r={4.5}
                fill={ap.fired ? 'var(--slab-curve-a)' : 'var(--slab-curve-c)'}
                stroke="var(--slab-canvas)"
                strokeWidth={1.5}
              />
              <text
                x={sx(peakPoint.t, 10) + 8}
                y={syMv(peakPoint.mv) + 4}
                fontSize={11}
                fontWeight={650}
                fill="var(--slab-text)"
              >
                {ap.fired ? `峰值 ${ap.peakMv} mV` : `局部去极化 ${ap.peakMv} mV`}
              </text>

              {/* After-hyperpolarization marker */}
              {ap.fired && (
                <>
                  <circle
                    cx={sx(troughPoint.t, 10)}
                    cy={syMv(troughPoint.mv)}
                    r={4}
                    fill="var(--slab-curve-b)"
                    stroke="var(--slab-canvas)"
                    strokeWidth={1.5}
                  />
                  <text
                    x={sx(troughPoint.t, 10) + 7}
                    y={syMv(troughPoint.mv) + 12}
                    fontSize={10.5}
                    fill="var(--slab-curve-b)"
                    fontWeight={600}
                  >
                    后超极化 {ap.afterHyperMv} mV
                  </text>
                </>
              )}
            </svg>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">
              静息电位
              <strong>{ap.restMv} mV</strong>
            </div>
            <div className="slab-metric">
              动作电位触发
              <strong>{ap.fired ? '已触发（全或无）' : '未触发（阈下）'}</strong>
            </div>
            <div className="slab-metric">
              峰值电位
              <strong>{ap.peakMv} mV</strong>
            </div>
            <div className="slab-metric">
              后超极化谷值
              <strong>{ap.fired ? `${ap.afterHyperMv} mV` : '—'}</strong>
            </div>
          </div>

          <div className="slab-note" style={{ marginBottom: 8 }}>
            <Formula
              value={`E_{\\text{peak}} \\approx 35 + 26\\ln\\!\\left(\\frac{[\\mathrm{Na}^+]_{\\text{外}}}{[\\mathrm{Na}^+]_0}\\right) = ${Math.round(35 + 26 * Math.log(Math.max(0.25, extNaRatio)))}\\ \\mathrm{mV}`}
            />
          </div>
          <div className="slab-note">{ap.ionNote}</div>
        </>
      ) : (
        <>
          <PredictBar
            question="减数分裂中，导致染色体数目“减半”和“着丝粒分裂”分别发生在哪两个阶段？"
            options={['减 I 末；减 II 后期', '减 II 后期；减 I 末', '都在减 I 后期']}
            correctIndex={0}
            explanation="减 I 末期同源染色体分离进入两个子细胞，染色体数由 4 减半至 2；减 II 后期着丝粒分裂，染色单体分开，染色体数暂时恢复为 4。"
          />

          <div className="slab-actions">
            <button
              type="button"
              className={'slab-btn' + (divMode === 'mitosis' ? ' primary' : '')}
              aria-pressed={divMode === 'mitosis'}
              onClick={() => {
                setDivMode('mitosis')
                setStageIndex((i) => Math.min(i, 4))
              }}
            >
              有丝分裂（5 阶段）
            </button>
            <button
              type="button"
              className={'slab-btn' + (divMode === 'meiosis' ? ' primary' : '')}
              aria-pressed={divMode === 'meiosis'}
              onClick={() => setDivMode('meiosis')}
            >
              减数分裂（6 阶段）
            </button>
          </div>

          <div className="slab-presets">
            {div.stages.map((st, idx) => (
              <button
                key={st.label}
                type="button"
                className="slab-chip"
                aria-pressed={clampedStageIdx === idx}
                onClick={() => setStageIndex(idx)}
              >
                {idx + 1}. {st.label}
              </button>
            ))}
          </div>

          <div className="slab-canvas">
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="细胞分裂核 DNA 与染色体数目变化曲线">
              {/* Horizontal grid */}
              {[0, 2, 4, 6, 8, 10].map((v) => (
                <g key={v}>
                  <line
                    x1={PAD.left}
                    y1={syCount(v)}
                    x2={W - PAD.right}
                    y2={syCount(v)}
                    stroke="var(--slab-grid)"
                    strokeWidth={1}
                  />
                  <text
                    x={PAD.left - 8}
                    y={syCount(v) + 4}
                    textAnchor="end"
                    fontSize={10.5}
                    fill="var(--slab-muted)"
                  >
                    {v}
                  </text>
                </g>
              ))}

              {/* Active stage highlight band */}
              <line
                x1={stageStepX(clampedStageIdx)}
                y1={PAD.top}
                x2={stageStepX(clampedStageIdx)}
                y2={H - PAD.bottom}
                stroke="var(--slab-accent)"
                strokeWidth={2}
                strokeOpacity={0.35}
                strokeDasharray="4 3"
              />

              {/* Axes */}
              <line
                x1={PAD.left}
                y1={PAD.top}
                x2={PAD.left}
                y2={H - PAD.bottom}
                stroke="var(--slab-axis)"
                strokeWidth={1.4}
              />
              <line
                x1={PAD.left}
                y1={H - PAD.bottom}
                x2={W - PAD.right}
                y2={H - PAD.bottom}
                stroke="var(--slab-axis)"
                strokeWidth={1.4}
              />

              {/* Legend */}
              <g fontSize={10.5} fill="var(--slab-text)">
                <line x1={PAD.left + 8} y1={12} x2={PAD.left + 26} y2={12} stroke="var(--slab-curve-a)" strokeWidth={2.6} />
                <text x={PAD.left + 30} y={15}>核 DNA</text>
                <line x1={PAD.left + 86} y1={12} x2={PAD.left + 104} y2={12} stroke="var(--slab-curve-b)" strokeWidth={2.6} />
                <text x={PAD.left + 108} y={15}>染色体</text>
                <line x1={PAD.left + 162} y1={12} x2={PAD.left + 180} y2={12} stroke="var(--slab-curve-c)" strokeWidth={2} strokeDasharray="4 3" />
                <text x={PAD.left + 184} y={15}>姐妹染色单体</text>
              </g>

              {/* Polylines */}
              <path d={tidLine} fill="none" stroke="var(--slab-curve-c)" strokeWidth={2} strokeDasharray="5 4" />
              <path d={dnaLine} fill="none" stroke="var(--slab-curve-a)" strokeWidth={2.8} />
              <path d={chromLine} fill="none" stroke="var(--slab-curve-b)" strokeWidth={2.8} />

              {/* Interactive stage points & x labels */}
              {div.stages.map((st, idx) => {
                const cx = stageStepX(idx)
                const active = idx === clampedStageIdx
                const shortLabel = st.label.replace(/（.*?）/g, '')
                return (
                  <g
                    key={st.label}
                    style={{ cursor: 'pointer' }}
                    onClick={() => setStageIndex(idx)}
                  >
                    <circle
                      cx={cx}
                      cy={syCount(st.nuclearDNA)}
                      r={active ? 6 : 4}
                      fill="var(--slab-curve-a)"
                      stroke="var(--slab-canvas)"
                      strokeWidth={1.6}
                    />
                    <circle
                      cx={cx}
                      cy={syCount(st.chromosomes)}
                      r={active ? 6 : 4}
                      fill="var(--slab-curve-b)"
                      stroke="var(--slab-canvas)"
                      strokeWidth={1.6}
                    />
                    <circle
                      cx={cx}
                      cy={syCount(st.chromatids)}
                      r={active ? 4.5 : 3}
                      fill="var(--slab-curve-c)"
                      stroke="var(--slab-canvas)"
                      strokeWidth={1.2}
                    />
                    <rect
                      x={cx - 32}
                      y={PAD.top}
                      width={64}
                      height={PH + PAD.bottom - 10}
                      fill="transparent"
                    />
                    <text
                      x={cx}
                      y={H - PAD.bottom + 17}
                      textAnchor="middle"
                      fontSize={10}
                      fontWeight={active ? 700 : 400}
                      fill={active ? 'var(--slab-accent)' : 'var(--slab-muted)'}
                    >
                      {shortLabel}
                    </text>
                  </g>
                )
              })}

              <text x={PAD.left - 8} y={PAD.top - 7} textAnchor="end" fontSize={10} fill="var(--slab-muted)">
                数目(2N=4)
              </text>
            </svg>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">
              核 DNA
              <strong>{div.current.nuclearDNA}</strong>
            </div>
            <div className="slab-metric">
              染色体数
              <strong>{div.current.chromosomes}</strong>
            </div>
            <div className="slab-metric">
              姐妹染色单体
              <strong>{div.current.chromatids}</strong>
            </div>
            <div className="slab-metric">
              每条染色体 DNA
              <strong>{div.current.dnaPerChrom} 分子（{div.current.dnaPerChrom === 2 ? '含单体' : '无单体'}）</strong>
            </div>
          </div>

          <div className="slab-note" style={{ marginBottom: 8 }}>
            <Formula
              value={`\\text{每条染色体 DNA 倍数}=\\frac{\\text{核 DNA}}{\\text{染色体}}=\\frac{${div.current.nuclearDNA}}{${div.current.chromosomes}}=${div.current.dnaPerChrom}`}
            />
          </div>
          <div className="slab-note">
            <strong>{div.current.label}：</strong>
            {div.current.note}
          </div>
        </>
      )}
    </div>
  )
}
