import { useEffect, useMemo, useState } from 'react'
import { Formula } from '../../ui'
import type { LabComponentProps } from '../registry'
import { PredictBar } from '../PredictBar'
import {
  simulateDoubleSlit,
  simulateRefraction,
  simulateWave,
  type WaveDir,
  type WavesOpticsExp,
} from './wavesOpticsEngine'
import '../lab-shell.css'

function parseExp(value: unknown): WavesOpticsExp {
  if (value === 'refraction' || value === 'interference' || value === 'wave') return value
  return 'wave'
}

function parseWaveDir(value: unknown): WaveDir {
  return value === 'left' ? 'left' : 'right'
}

export default function WavesOpticsLab({ lessonId, mode, preset, onSnapshot }: LabComponentProps) {
  const [exp, setExp] = useState<WavesOpticsExp>(() => parseExp(preset?.exp))

  // Wave states
  const [lambdaM, setLambdaM] = useState(typeof preset?.lambdaM === 'number' ? preset.lambdaM : 4.0)
  const [periodS, setPeriodS] = useState(typeof preset?.periodS === 'number' ? preset.periodS : 2.0)
  const [waveDir, setWaveDir] = useState<WaveDir>(() => parseWaveDir(preset?.dir))
  const [tSec, setTSec] = useState(typeof preset?.tSec === 'number' ? preset.tSec : 0.2)
  const [probeX, setProbeX] = useState(typeof preset?.probeX === 'number' ? preset.probeX : 1.5)
  const [playing, setPlaying] = useState(false)

  // Refraction states
  const [nIndex, setNIndex] = useState(typeof preset?.n === 'number' ? preset.n : 1.5)
  const [angleDeg, setAngleDeg] = useState(typeof preset?.angleDeg === 'number' ? preset.angleDeg : 32)

  // Double-slit states
  const [dMm, setDMm] = useState(typeof preset?.dMm === 'number' ? preset.dMm : 0.3)
  const [lM, setLM] = useState(typeof preset?.lM === 'number' ? preset.lM : 1.2)
  const [lambdaNm, setLambdaNm] = useState(typeof preset?.lambdaNm === 'number' ? preset.lambdaNm : 589)

  useEffect(() => {
    if (!playing || exp !== 'wave') return
    const timer = window.setInterval(() => {
      setTSec(prev => {
        const next = prev + 0.05
        return next > 4 ? Number((next - 4).toFixed(2)) : Number(next.toFixed(2))
      })
    }, 60)
    return () => window.clearInterval(timer)
  }, [playing, exp])

  const clampedProbeX = Math.min(2 * lambdaM, Math.max(0, probeX))

  const wave = useMemo(
    () => simulateWave({ lambdaM, periodS, dir: waveDir, tSec, probeX: clampedProbeX }),
    [lambdaM, periodS, waveDir, tSec, clampedProbeX],
  )
  const refr = useMemo(
    () => simulateRefraction({ n: nIndex, angleDeg }),
    [nIndex, angleDeg],
  )
  const slit = useMemo(
    () => simulateDoubleSlit({ dMm, lM, lambdaNm }),
    [dMm, lM, lambdaNm],
  )

  useEffect(() => {
    if (exp === 'wave') {
      const dirText = wave.probeDir === 'up' ? '向上振动' : wave.probeDir === 'down' ? '向下振动' : '到达极值转向'
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          exp,
          lambdaM: Number(lambdaM.toFixed(2)),
          periodS: Number(periodS.toFixed(2)),
          dir: waveDir,
          tSec: Number(tSec.toFixed(2)),
          probeX: Number(clampedProbeX.toFixed(2)),
          speed: Number(wave.speed.toFixed(2)),
          probeY: Number(wave.probeY.toFixed(2)),
          probeDir: wave.probeDir,
        },
        summary: `机械波：λ=${lambdaM.toFixed(1)} m，T=${periodS.toFixed(1)} s，波速 v=${wave.speed.toFixed(2)} m/s，向${waveDir === 'right' ? '右' : '左'}传播；x=${clampedProbeX.toFixed(1)} m 处质点 y=${wave.probeY.toFixed(2)}，${dirText}。`,
      })
    } else if (exp === 'refraction') {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          exp,
          n: Number(nIndex.toFixed(2)),
          angleDeg: Number(angleDeg.toFixed(1)),
          critDeg: Number(refr.critDeg.toFixed(1)),
          isTIR: refr.isTIR ? 'yes' : 'no',
          refractDeg: refr.refractDeg === null ? -1 : Number(refr.refractDeg.toFixed(1)),
        },
        summary: `折射与全反射：n=${nIndex.toFixed(2)}→空气，临界角 C=${refr.critDeg.toFixed(1)}°，入射角 θ₁=${angleDeg.toFixed(1)}°，${refr.isTIR ? '发生全反射！' : `折射角 θ₂=${(refr.refractDeg ?? 0).toFixed(1)}°。`}`,
      })
    } else {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          exp,
          dMm: Number(dMm.toFixed(2)),
          lM: Number(lM.toFixed(2)),
          lambdaNm,
          deltaXMm: Number(slit.deltaXMm.toFixed(2)),
          colorHex: slit.colorHex,
        },
        summary: `双缝干涉：d=${dMm.toFixed(2)} mm，L=${lM.toFixed(2)} m，λ=${lambdaNm} nm，相邻亮纹间距 Δx=${slit.deltaXMm.toFixed(2)} mm。`,
      })
    }
  }, [exp, lambdaM, periodS, waveDir, tSec, clampedProbeX, wave, nIndex, angleDeg, refr, dMm, lM, lambdaNm, slit, lessonId, mode, onSnapshot])

  return (
    <div className="slab">
      <div className="slab-head">
        <strong>机械波与波动光学互动实验室</strong>
        <small>同侧法判质点振动 · 全反射临界角 · 双缝干涉条纹间距</small>
      </div>

      <div className="slab-presets" role="tablist" aria-label="波动与光学子模式">
        <button
          type="button"
          className="slab-chip"
          role="tab"
          aria-selected={exp === 'wave'}
          aria-pressed={exp === 'wave'}
          onClick={() => setExp('wave')}
        >
          机械波与质点振动
        </button>
        <button
          type="button"
          className="slab-chip"
          role="tab"
          aria-selected={exp === 'refraction'}
          aria-pressed={exp === 'refraction'}
          onClick={() => {
            setPlaying(false)
            setExp('refraction')
          }}
        >
          折射与全反射
        </button>
        <button
          type="button"
          className="slab-chip"
          role="tab"
          aria-selected={exp === 'interference'}
          aria-pressed={exp === 'interference'}
          onClick={() => {
            setPlaying(false)
            setExp('interference')
          }}
        >
          双缝干涉条纹
        </button>
      </div>

      {exp === 'wave' && (
        <>
          <PredictBar
            question="一列向右传播的横波中，处于“上坡”（斜率为正）位置的质点此刻向哪边振动？"
            options={['向上振动', '向下振动', '向右随波移动']}
            correctIndex={1}
            explanation="横波中质点只在竖直方向振动，不随波迁移。按“上坡下、下坡上”口诀（或微平移下一时刻波形法），向右传播时上坡质点下一时刻在当前波形下方，故向下振动。"
          />

          <WaveCanvas
            wave={wave}
            lambdaM={lambdaM}
            dir={waveDir}
            tSec={tSec}
            probeX={clampedProbeX}
          />

          <div className="slab-actions">
            <button type="button" className="slab-btn primary" onClick={() => setPlaying(v => !v)}>
              {playing ? '暂停波动' : '播放波动'}
            </button>
            <button
              type="button"
              className="slab-chip"
              aria-pressed={waveDir === 'right'}
              onClick={() => setWaveDir('right')}
            >
              波向右传播 (+x)
            </button>
            <button
              type="button"
              className="slab-chip"
              aria-pressed={waveDir === 'left'}
              onClick={() => setWaveDir('left')}
            >
              波向左传播 (-x)
            </button>
          </div>

          <div className="slab-controls">
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>波长 λ</span><b>{lambdaM.toFixed(1)} m</b></span>
              <input type="range" min={2.0} max={8.0} step={0.5} value={lambdaM} onChange={e => setLambdaM(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>周期 T</span><b>{periodS.toFixed(1)} s</b></span>
              <input type="range" min={0.5} max={4.0} step={0.1} value={periodS} onChange={e => setPeriodS(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>观测时刻 t</span><b>{tSec.toFixed(2)} s</b></span>
              <input type="range" min={0} max={4} step={0.05} value={tSec} onChange={e => { setPlaying(false); setTSec(Number(e.target.value)) }} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>探测质点 x</span><b>{clampedProbeX.toFixed(1)} m</b></span>
              <input type="range" min={0} max={2 * lambdaM} step={0.1} value={clampedProbeX} onChange={e => setProbeX(Number(e.target.value))} />
            </label>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">波速 v = λ/T<strong>{wave.speed.toFixed(2)} m/s</strong></div>
            <div className="slab-metric">质点位移 y<strong>{wave.probeY.toFixed(2)} A</strong></div>
            <div className="slab-metric">振动方向<strong>{wave.probeDir === 'up' ? '↑ 向上' : wave.probeDir === 'down' ? '↓ 向下' : '● 转向'}</strong></div>
            <div className="slab-metric">频率 f = 1/T<strong>{(1 / periodS).toFixed(2)} Hz</strong></div>
          </div>

          <div className="slab-note">
            <Formula value={`y(x,t) = A\\sin\\!\\left[2\\pi\\left(\\frac{t}{${periodS.toFixed(1)}} ${waveDir === 'right' ? '-' : '+'} \\frac{x}{${lambdaM.toFixed(1)}}\\right)\\right],\\quad v=\\frac{\\lambda}{T}=${wave.speed.toFixed(2)}\\,\\text{m/s}`} />
          </div>
        </>
      )}

      {exp === 'refraction' && (
        <>
          <PredictBar
            question="光从折射率 n 更大的介质射向空气时，如果增大介质折射率 n，全反射临界角 C 会怎么变化？"
            options={['临界角变小，更容易全反射', '临界角变大，更难全反射', '临界角保持不变']}
            correctIndex={0}
            explanation="由 sin C = 1/n 可知，折射率 n 越大，1/n 越小，临界角 C = arcsin(1/n) 越小，光线在更小的入射角就会发生全反射。"
          />

          <RefractionCanvas nIndex={nIndex} angleDeg={angleDeg} refr={refr} />

          <div className="slab-controls">
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>介质折射率 n</span><b>{nIndex.toFixed(2)}</b></span>
              <input type="range" min={1.1} max={2.0} step={0.02} value={nIndex} onChange={e => setNIndex(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>入射角 θ₁</span><b>{angleDeg.toFixed(1)}°</b></span>
              <input type="range" min={0} max={85} step={0.5} value={angleDeg} onChange={e => setAngleDeg(Number(e.target.value))} />
            </label>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">临界角 C = arcsin(1/n)<strong>{refr.critDeg.toFixed(1)}°</strong></div>
            <div className="slab-metric">光路状态<strong>{refr.isTIR ? '全反射 (TIR)' : '折射 + 反射'}</strong></div>
            <div className="slab-metric">折射角 θ₂<strong>{refr.refractDeg === null ? '无折射光' : `${refr.refractDeg.toFixed(1)}°`}</strong></div>
            <div className="slab-metric">n·sin θ₁<strong>{refr.sinRatio.toFixed(3)}</strong></div>
          </div>

          <div className="slab-note">
            <Formula
              value={
                refr.isTIR
                  ? `n\\sin\\theta_1 = ${refr.sinRatio.toFixed(3)} \\ge 1 \\implies \\theta_1 > C = ${refr.critDeg.toFixed(1)}^\\circ\\text{（全反射）}`
                  : `n\\sin\\theta_1 = \\sin\\theta_2 \\implies \\sin\\theta_2 = ${refr.sinRatio.toFixed(3)},\\quad \\theta_2 = ${(refr.refractDeg ?? 0).toFixed(1)}^\\circ`
              }
            />
          </div>
        </>
      )}

      {exp === 'interference' && (
        <>
          <PredictBar
            question="保持双缝间距 d 和屏距 L 不变，把红光换成紫光（波长 λ 变短），光屏上的干涉条纹间距 Δx 会怎样？"
            options={['条纹变宽（Δx 增大）', '条纹变密（Δx 减小）', '条纹间距不变']}
            correctIndex={1}
            explanation="由 Δx = Lλ/d 可知，条纹间距与波长 λ 成正比；紫光波长比红光短，因此 Δx 减小，光屏上条纹更密集。"
          />

          <InterferenceCanvas slit={slit} dMm={dMm} lM={lM} lambdaNm={lambdaNm} />

          <div className="slab-actions">
            <button type="button" className="slab-chip" aria-pressed={lambdaNm === 420} onClick={() => setLambdaNm(420)}>紫光 420 nm</button>
            <button type="button" className="slab-chip" aria-pressed={lambdaNm === 532} onClick={() => setLambdaNm(532)}>绿光 532 nm</button>
            <button type="button" className="slab-chip" aria-pressed={lambdaNm === 589} onClick={() => setLambdaNm(589)}>黄光 589 nm</button>
            <button type="button" className="slab-chip" aria-pressed={lambdaNm === 650} onClick={() => setLambdaNm(650)}>红光 650 nm</button>
          </div>

          <div className="slab-controls">
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>双缝间距 d</span><b>{dMm.toFixed(2)} mm</b></span>
              <input type="range" min={0.1} max={0.8} step={0.02} value={dMm} onChange={e => setDMm(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>缝屏距离 L</span><b>{lM.toFixed(2)} m</b></span>
              <input type="range" min={0.5} max={2.5} step={0.05} value={lM} onChange={e => setLM(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>入射光波长 λ</span><b>{lambdaNm} nm</b></span>
              <input type="range" min={400} max={700} step={2} value={lambdaNm} onChange={e => setLambdaNm(Number(e.target.value))} />
            </label>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">条纹间距 Δx<strong>{slit.deltaXMm.toFixed(2)} mm</strong></div>
            <div className="slab-metric">光色波长<strong>{lambdaNm} nm</strong></div>
            <div className="slab-metric">k=±1 亮纹位置<strong>±{slit.deltaXMm.toFixed(2)} mm</strong></div>
            <div className="slab-metric">k=±4 亮纹位置<strong>±{(4 * slit.deltaXMm).toFixed(2)} mm</strong></div>
          </div>

          <div className="slab-note">
            <Formula value={`\\Delta x = \\frac{L\\lambda}{d} = \\frac{${lM.toFixed(2)}\\times ${lambdaNm}\\times 10^{-6}}{${dMm.toFixed(2)}} = ${slit.deltaXMm.toFixed(2)}\\,\\text{mm}`} />
          </div>
        </>
      )}
    </div>
  )
}

function WaveCanvas({
  wave,
  lambdaM,
  dir,
  tSec,
  probeX,
}: {
  wave: ReturnType<typeof simulateWave>
  lambdaM: number
  dir: WaveDir
  tSec: number
  probeX: number
}) {
  const W = 540
  const H = 250
  const padL = 48
  const padR = 28
  const padT = 38
  const padB = 40
  const plotW = W - padL - padR
  const midY = padT + (H - padT - padB) / 2
  const ampPx = (H - padT - padB) * 0.36
  const maxX = 2 * lambdaM

  const mapX = (x: number) => padL + (x / maxX) * plotW
  const mapY = (y: number) => midY - y * ampPx

  const pathD = wave.points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${mapX(p.x).toFixed(1)},${mapY(p.y).toFixed(1)}`)
    .join(' ')

  const px = mapX(probeX)
  const py = mapY(wave.probeY)
  const arrowLen = 30
  const arrowY2 = wave.probeDir === 'up' ? py - arrowLen : wave.probeDir === 'down' ? py + arrowLen : py

  const xTicks = [0, 0.5, 1, 1.5, 2].map(f => f * lambdaM)

  const propX1 = dir === 'right' ? W - 140 : W - 62
  const propX2 = dir === 'right' ? W - 62 : W - 140

  return (
    <div className="slab-canvas">
      <svg viewBox={`0 0 ${W} ${H}`} aria-label="机械波波形与质点振动方向示意图">
        <defs>
          <marker id="wo-arrow-prop" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--slab-accent)" />
          </marker>
          <marker id="wo-arrow-vib" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--slab-curve-b)" />
          </marker>
        </defs>

        {/* Top header / propagation arrow */}
        <text x={padL} y={22} fill="var(--slab-muted)" fontSize="11">
          t = {tSec.toFixed(2)} s · 2 个波长窗口（0 ~ {maxX.toFixed(1)} m）
        </text>
        <line
          x1={propX1}
          y1={19}
          x2={propX2}
          y2={19}
          stroke="var(--slab-accent)"
          strokeWidth="2.4"
          markerEnd="url(#wo-arrow-prop)"
        />
        <text x={W - 150} y={22} textAnchor="end" fill="var(--slab-accent)" fontSize="11" fontWeight="600">
          传播方向 v
        </text>

        {/* Grid */}
        {xTicks.map((t, i) => (
          <g key={`wx-${i}`}>
            <line x1={mapX(t)} y1={padT} x2={mapX(t)} y2={H - padB} stroke="var(--slab-grid)" strokeWidth="1" />
            <text x={mapX(t)} y={H - padB + 16} textAnchor="middle" fill="var(--slab-muted)" fontSize="10">
              {t.toFixed(1)}
            </text>
          </g>
        ))}
        <line x1={padL} y1={mapY(1)} x2={W - padR} y2={mapY(1)} stroke="var(--slab-grid)" strokeWidth="1" strokeDasharray="4 3" />
        <line x1={padL} y1={mapY(-1)} x2={W - padR} y2={mapY(-1)} stroke="var(--slab-grid)" strokeWidth="1" strokeDasharray="4 3" />
        <text x={padL - 8} y={mapY(1) + 4} textAnchor="end" fill="var(--slab-muted)" fontSize="10">+A</text>
        <text x={padL - 8} y={midY + 4} textAnchor="end" fill="var(--slab-muted)" fontSize="10">0</text>
        <text x={padL - 8} y={mapY(-1) + 4} textAnchor="end" fill="var(--slab-muted)" fontSize="10">-A</text>

        {/* Axes */}
        <line x1={padL} y1={midY} x2={W - padR + 8} y2={midY} stroke="var(--slab-axis)" strokeWidth="1.5" />
        <line x1={padL} y1={padT - 4} x2={padL} y2={H - padB} stroke="var(--slab-axis)" strokeWidth="1.5" />
        <text x={W - padR} y={H - 10} textAnchor="end" fill="var(--slab-text)" fontSize="11">位置 x / m</text>
        <text x={padL - 8} y={padT - 8} textAnchor="start" fill="var(--slab-text)" fontSize="11">y</text>

        {/* Wave curve */}
        <path d={pathD} fill="none" stroke="var(--slab-curve-a)" strokeWidth="2.8" strokeLinejoin="round" />

        {/* Probe guide */}
        <line x1={px} y1={midY} x2={px} y2={py} stroke="var(--slab-curve-b)" strokeWidth="1.4" strokeDasharray="3 2" />

        {/* Probe particle vibration arrow */}
        {wave.probeDir !== 'turn' && (
          <line
            x1={px}
            y1={py}
            x2={px}
            y2={arrowY2}
            stroke="var(--slab-curve-b)"
            strokeWidth="2.8"
            markerEnd="url(#wo-arrow-vib)"
          />
        )}

        {/* Probe particle */}
        <circle cx={px} cy={py} r="6.5" fill="var(--slab-curve-b)" stroke="var(--slab-canvas)" strokeWidth="2" />
        <text
          x={Math.min(W - padR - 4, Math.max(padL + 4, px + 11))}
          y={wave.probeDir === 'up' ? Math.max(padT + 14, py - 14) : Math.min(H - padB - 6, py + 22)}
          fill="var(--slab-curve-b)"
          fontSize="11"
          fontWeight="600"
        >
          {wave.probeDir === 'up' ? 'P 向上' : wave.probeDir === 'down' ? 'P 向下' : 'P 极值转向'}
        </text>
      </svg>
    </div>
  )
}

function RefractionCanvas({
  nIndex,
  angleDeg,
  refr,
}: {
  nIndex: number
  angleDeg: number
  refr: ReturnType<typeof simulateRefraction>
}) {
  const W = 540
  const H = 266
  const cx = W / 2
  const cy = H / 2 + 4
  const rayLen = 112

  const th1 = (angleDeg * Math.PI) / 180
  // Incident ray coming from bottom-left (inside medium n) to (cx, cy)
  const incX = cx - rayLen * Math.sin(th1)
  const incY = cy + rayLen * Math.cos(th1)
  // Reflected ray going to bottom-right (inside medium n)
  const refX = cx + rayLen * Math.sin(th1)
  const refY = cy + rayLen * Math.cos(th1)
  // Refracted ray going to top-right (air n0=1)
  const th2 = refr.refractDeg === null ? 0 : (refr.refractDeg * Math.PI) / 180
  const outX = cx + rayLen * Math.sin(th2)
  const outY = cy - rayLen * Math.cos(th2)

  // Critical angle guide line in medium
  const thC = (refr.critDeg * Math.PI) / 180
  const critX = cx - 96 * Math.sin(thC)
  const critY = cy + 96 * Math.cos(thC)

  // Angle arc helper
  const arcR = 34
  const incArcX = cx - arcR * Math.sin(th1)
  const incArcY = cy + arcR * Math.cos(th1)
  const outArcX = cx + arcR * Math.sin(th2)
  const outArcY = cy - arcR * Math.cos(th2)

  return (
    <div className="slab-canvas">
      <svg viewBox={`0 0 ${W} ${H}`} aria-label="光从介质射向空气的折射与全反射光路图">
        <defs>
          <marker id="wo-ray-inc" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--slab-curve-b)" />
          </marker>
          <marker id="wo-ray-out" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--slab-curve-a)" />
          </marker>
          <marker id="wo-ray-tir" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--slab-bad)" />
          </marker>
        </defs>

        {/* Air upper half */}
        <rect x={0} y={0} width={W} height={cy} fill="var(--slab-canvas)" />
        {/* Medium lower half */}
        <rect x={0} y={cy} width={W} height={H - cy} fill="var(--slab-accent-soft)" />

        {/* Labels for media */}
        <text x={20} y={28} fill="var(--slab-muted)" fontSize="12" fontWeight="600">空气（n₀ = 1.00）</text>
        <text x={20} y={cy + 24} fill="var(--slab-text)" fontSize="12" fontWeight="600">介质（n = {nIndex.toFixed(2)}）</text>

        {/* Interface */}
        <line x1={0} y1={cy} x2={W} y2={cy} stroke="var(--slab-axis)" strokeWidth="2" />

        {/* Normal line */}
        <line x1={cx} y1={14} x2={cx} y2={H - 14} stroke="var(--slab-muted)" strokeWidth="1.4" strokeDasharray="5 4" />
        <text x={cx + 6} y={26} fill="var(--slab-muted)" fontSize="10.5">法线</text>

        {/* Critical angle dashed line */}
        <line x1={cx} y1={cy} x2={critX} y2={critY} stroke="var(--slab-warn)" strokeWidth="1.4" strokeDasharray="4 4" />
        <text x={critX - 6} y={Math.min(H - 10, critY + 12)} textAnchor="end" fill="var(--slab-warn)" fontSize="10">
          临界角 C={refr.critDeg.toFixed(1)}°
        </text>

        {/* Incident ray */}
        <line
          x1={incX}
          y1={incY}
          x2={cx}
          y2={cy}
          stroke="var(--slab-curve-b)"
          strokeWidth="2.8"
          markerEnd="url(#wo-ray-inc)"
        />
        <text x={incX - 8} y={Math.min(H - 8, incY - 4)} textAnchor="end" fill="var(--slab-curve-b)" fontSize="11" fontWeight="600">
          入射光
        </text>

        {/* Reflected ray */}
        <line
          x1={cx}
          y1={cy}
          x2={refX}
          y2={refY}
          stroke={refr.isTIR ? 'var(--slab-bad)' : 'var(--slab-muted)'}
          strokeWidth={refr.isTIR ? 3.2 : 1.8}
          strokeOpacity={refr.isTIR ? 1 : 0.72}
          markerEnd={refr.isTIR ? 'url(#wo-ray-tir)' : undefined}
        />
        <text x={refX + 8} y={Math.min(H - 8, refY - 4)} fill={refr.isTIR ? 'var(--slab-bad)' : 'var(--slab-muted)'} fontSize="11" fontWeight={refr.isTIR ? '700' : '400'}>
          {refr.isTIR ? '全反射光 (100%)' : '反射光'}
        </text>

        {/* Refracted ray when not TIR */}
        {!refr.isTIR && refr.refractDeg !== null && (
          <>
            <line
              x1={cx}
              y1={cy}
              x2={outX}
              y2={outY}
              stroke="var(--slab-curve-a)"
              strokeWidth="2.6"
              markerEnd="url(#wo-ray-out)"
            />
            <text x={outX + 8} y={Math.max(20, outY + 4)} fill="var(--slab-curve-a)" fontSize="11" fontWeight="600">
              折射光
            </text>
            {/* Refraction angle arc */}
            <path
              d={`M ${cx},${cy - arcR} A ${arcR} ${arcR} 0 0 1 ${outArcX.toFixed(1)},${outArcY.toFixed(1)}`}
              fill="none"
              stroke="var(--slab-curve-a)"
              strokeWidth="1.5"
            />
            <text x={cx + 18} y={cy - arcR - 6} fill="var(--slab-curve-a)" fontSize="10.5">
              θ₂={refr.refractDeg.toFixed(1)}°
            </text>
          </>
        )}

        {/* Incident angle arc */}
        <path
          d={`M ${cx},${cy + arcR} A ${arcR} ${arcR} 0 0 1 ${incArcX.toFixed(1)},${incArcY.toFixed(1)}`}
          fill="none"
          stroke="var(--slab-curve-b)"
          strokeWidth="1.5"
        />
        <text x={cx - 18} y={cy + arcR + 14} textAnchor="end" fill="var(--slab-curve-b)" fontSize="10.5">
          θ₁={angleDeg.toFixed(1)}°
        </text>

        {/* TIR Badge */}
        {refr.isTIR && (
          <g>
            <rect x={W / 2 + 44} y={34} width={154} height={32} rx="16" fill="var(--slab-warn-soft)" stroke="var(--slab-bad)" strokeWidth="1.5" />
            <text x={W / 2 + 121} y={54} textAnchor="middle" fill="var(--slab-bad)" fontSize="12" fontWeight="700">
              θ₁ ≥ C · 发生全反射！
            </text>
          </g>
        )}

        {/* Incidence point */}
        <circle cx={cx} cy={cy} r="4" fill="var(--slab-text)" />
      </svg>
    </div>
  )
}

function InterferenceCanvas({
  slit,
  dMm,
  lM,
  lambdaNm,
}: {
  slit: ReturnType<typeof simulateDoubleSlit>
  dMm: number
  lM: number
  lambdaNm: number
}) {
  const W = 540
  const H = 264

  // Left optical bench schematic
  const srcX = 36
  const barrierX = 114
  const screenX = 300
  const midY = H / 2 + 4
  const halfSlitPx = 14 + ((dMm - 0.1) / 0.7) * 32
  const s1Y = midY - halfSlitPx
  const s2Y = midY + halfSlitPx

  // Right interference pattern screen (fixed physical window: -16 mm .. +16 mm)
  const patX = 352
  const patW = 118
  const patTop = 26
  const patH = H - 52
  const patMidY = patTop + patH / 2
  const maxViewMm = 12
  const mapY = (xMm: number) => patMidY - (xMm / maxViewMm) * (patH / 2)

  // Sample intensity profile along vertical screen using cos^2(pi * x / deltaX)
  const stripCount = 110
  const stripH = patH / stripCount
  const strips: Array<{ y: number; opacity: number }> = []
  for (let i = 0; i < stripCount; i++) {
    const y = patTop + i * stripH
    const yCenter = y + stripH / 2
    const xMm = ((patMidY - yCenter) / (patH / 2)) * maxViewMm
    const phase = (Math.PI * xMm) / Math.max(0.05, slit.deltaXMm)
    const intensity = Math.pow(Math.cos(phase), 2)
    strips.push({ y, opacity: 0.08 + intensity * 0.92 })
  }

  // Adjacent bright fringe dimension callout (k=0 to k=1)
  const y0 = mapY(0)
  const y1 = mapY(slit.deltaXMm)
  const showDeltaX = y1 >= patTop + 4 && y0 - y1 >= 8

  return (
    <div className="slab-canvas">
      <svg viewBox={`0 0 ${W} ${H}`} aria-label="双缝干涉光路与光屏亮暗条纹示意图">
        {/* Source */}
        <circle cx={srcX} cy={midY} r="9" fill={slit.colorHex} stroke="var(--slab-text)" strokeWidth="1.2" />
        <text x={srcX} y={midY + 26} textAnchor="middle" fill="var(--slab-muted)" fontSize="10">{lambdaNm}nm</text>

        {/* Source rays to S1 and S2 */}
        <line x1={srcX + 9} y1={midY} x2={barrierX} y2={s1Y} stroke={slit.colorHex} strokeWidth="1.8" strokeOpacity="0.85" />
        <line x1={srcX + 9} y1={midY} x2={barrierX} y2={s2Y} stroke={slit.colorHex} strokeWidth="1.8" strokeOpacity="0.85" />

        {/* Interference rays to k=0 and k=1 */}
        <line x1={barrierX} y1={s1Y} x2={screenX} y2={midY} stroke={slit.colorHex} strokeWidth="1.2" strokeOpacity="0.55" strokeDasharray="4 3" />
        <line x1={barrierX} y1={s2Y} x2={screenX} y2={midY} stroke={slit.colorHex} strokeWidth="1.2" strokeOpacity="0.55" strokeDasharray="4 3" />
        {showDeltaX && (
          <>
            <line x1={barrierX} y1={s1Y} x2={screenX} y2={y1} stroke={slit.colorHex} strokeWidth="1.1" strokeOpacity="0.35" />
            <line x1={barrierX} y1={s2Y} x2={screenX} y2={y1} stroke={slit.colorHex} strokeWidth="1.1" strokeOpacity="0.35" />
          </>
        )}

        {/* Double-slit barrier */}
        <line x1={barrierX} y1={patTop} x2={barrierX} y2={s1Y - 5} stroke="var(--slab-axis)" strokeWidth="4" />
        <line x1={barrierX} y1={s1Y + 5} x2={barrierX} y2={s2Y - 5} stroke="var(--slab-axis)" strokeWidth="4" />
        <line x1={barrierX} y1={s2Y + 5} x2={barrierX} y2={patTop + patH} stroke="var(--slab-axis)" strokeWidth="4" />
        <text x={barrierX - 10} y={s1Y + 3} textAnchor="end" fill="var(--slab-text)" fontSize="10">S₁</text>
        <text x={barrierX - 10} y={s2Y + 3} textAnchor="end" fill="var(--slab-text)" fontSize="10">S₂</text>
        <text x={barrierX} y={patTop - 8} textAnchor="middle" fill="var(--slab-muted)" fontSize="10.5">d={dMm.toFixed(2)}mm</text>

        {/* L dimension arrow */}
        <line x1={barrierX + 4} y1={H - 18} x2={screenX - 4} y2={H - 18} stroke="var(--slab-axis)" strokeWidth="1.4" />
        <line x1={barrierX + 4} y1={H - 23} x2={barrierX + 4} y2={H - 13} stroke="var(--slab-axis)" strokeWidth="1.4" />
        <line x1={screenX - 4} y1={H - 23} x2={screenX - 4} y2={H - 13} stroke="var(--slab-axis)" strokeWidth="1.4" />
        <text x={(barrierX + screenX) / 2} y={H - 22} textAnchor="middle" fill="var(--slab-text)" fontSize="10.5">
          L = {lM.toFixed(2)} m
        </text>

        {/* Optical axis */}
        <line x1={barrierX} y1={midY} x2={screenX} y2={midY} stroke="var(--slab-grid)" strokeWidth="1" strokeDasharray="3 3" />

        {/* Screen edge */}
        <line x1={screenX} y1={patTop} x2={screenX} y2={patTop + patH} stroke="var(--slab-axis)" strokeWidth="2.5" />
        <text x={screenX} y={patTop - 8} textAnchor="middle" fill="var(--slab-muted)" fontSize="10">光屏</text>

        {/* Expanded fringe screen (dark optical screen for accurate bright/dark visibility in both themes) */}
        <rect x={patX} y={patTop} width={patW} height={patH} rx="6" fill="#0f172a" stroke="var(--slab-border)" strokeWidth="1.5" />
        {strips.map((s, idx) => (
          <rect
            key={idx}
            x={patX + 2}
            y={s.y}
            width={patW - 4}
            height={stripH + 0.5}
            fill={slit.colorHex}
            fillOpacity={s.opacity}
          />
        ))}
        <text x={patX + patW / 2} y={patTop - 8} textAnchor="middle" fill="var(--slab-text)" fontSize="10.5" fontWeight="600">
          干涉条纹 (±12 mm)
        </text>

        {/* Bright fringe order ticks k = -4..4 */}
        {slit.fringes.map(f => {
          const fy = mapY(f.xMm)
          if (fy < patTop + 4 || fy > patTop + patH - 4) return null
          return (
            <g key={f.k}>
              <line x1={patX - 5} y1={fy} x2={patX} y2={fy} stroke="var(--slab-text)" strokeWidth="1.2" />
              {Math.abs(f.k) <= 2 && (
                <text x={patX - 8} y={fy + 3} textAnchor="end" fill="var(--slab-muted)" fontSize="9">
                  k={f.k}
                </text>
              )}
            </g>
          )
        })}

        {/* Delta-x bracket */}
        {showDeltaX && (
          <g>
            <line x1={patX + patW + 8} y1={y0} x2={patX + patW + 18} y2={y0} stroke="var(--slab-accent)" strokeWidth="1.5" />
            <line x1={patX + patW + 8} y1={y1} x2={patX + patW + 18} y2={y1} stroke="var(--slab-accent)" strokeWidth="1.5" />
            <line x1={patX + patW + 14} y1={y0} x2={patX + patW + 14} y2={y1} stroke="var(--slab-accent)" strokeWidth="1.8" />
            <text x={patX + patW + 22} y={(y0 + y1) / 2 + 4} fill="var(--slab-accent)" fontSize="10.5" fontWeight="700">
              Δx
            </text>
            <text x={patX + patW + 22} y={(y0 + y1) / 2 + 16} fill="var(--slab-muted)" fontSize="9.5">
              {slit.deltaXMm.toFixed(2)}mm
            </text>
          </g>
        )}
      </svg>
    </div>
  )
}
