import { useEffect, useMemo, useState } from 'react'
import { Formula } from '../../ui'
import type { LabComponentProps } from '../registry'
import { PredictBar } from '../PredictBar'
import {
  simulateIdealGas,
  simulateOhmmeter,
  simulatePhotoelectric,
  type MetalId,
  type ModernMeterExp,
} from './modernMeterEngine'
import '../lab-shell.css'

function parseExp(value: unknown): ModernMeterExp {
  if (value === 'photoelectric' || value === 'gas' || value === 'multimeter') return value
  return 'multimeter'
}

function parseMetal(value: unknown): MetalId {
  if (value === 'cs' || value === 'na' || value === 'zn' || value === 'w') return value
  return 'na'
}

function parseMult(value: unknown): 1 | 10 | 100 | 1000 {
  if (value === 1 || value === 10 || value === 100 || value === 1000) return value
  return 10
}

const MULT_OPTIONS: Array<1 | 10 | 100 | 1000> = [1, 10, 100, 1000]
const METAL_OPTIONS: Array<{ id: MetalId; label: string }> = [
  { id: 'cs', label: '铯 (1.9 eV)' },
  { id: 'na', label: '钠 (2.3 eV)' },
  { id: 'zn', label: '锌 (3.3 eV)' },
  { id: 'w', label: '钨 (4.5 eV)' },
]

const OHM_MIN = 2
const OHM_MAX = 50000
const OHM_LOG_RATIO = Math.log(OHM_MAX / OHM_MIN)

function sliderToRx(pos: number): number {
  const raw = OHM_MIN * Math.exp((pos / 1000) * OHM_LOG_RATIO)
  if (raw < 20) return Math.max(OHM_MIN, Math.round(raw))
  if (raw < 200) return Math.round(raw / 5) * 5
  if (raw < 2000) return Math.round(raw / 20) * 20
  if (raw < 10000) return Math.round(raw / 100) * 100
  return Math.min(OHM_MAX, Math.round(raw / 500) * 500)
}

function rxToSlider(rx: number): number {
  const clamped = Math.min(OHM_MAX, Math.max(OHM_MIN, rx))
  return Math.round((Math.log(clamped / OHM_MIN) / OHM_LOG_RATIO) * 1000)
}

export default function ModernMeterLab({ lessonId, mode, preset, onSnapshot }: LabComponentProps) {
  const [exp, setExp] = useState<ModernMeterExp>(() => parseExp(preset?.exp))

  // Multimeter states
  const [rangeMult, setRangeMult] = useState<1 | 10 | 100 | 1000>(() => parseMult(preset?.rangeMult))
  const [rxOhm, setRxOhm] = useState(typeof preset?.rxOhm === 'number' ? preset.rxOhm : 180)

  // Photoelectric states
  const [metalId, setMetalId] = useState<MetalId>(() => parseMetal(preset?.metalId))
  const [freq14, setFreq14] = useState(typeof preset?.freq14 === 'number' ? preset.freq14 : 7.5)

  // Ideal gas states
  const [tempK, setTempK] = useState(typeof preset?.tempK === 'number' ? preset.tempK : 420)
  const [volL, setVolL] = useState(typeof preset?.volL === 'number' ? preset.volL : 15)
  const [nMol, setNMol] = useState(typeof preset?.nMol === 'number' ? preset.nMol : 1.0)

  const ohm = useMemo(() => simulateOhmmeter({ rangeMult, rxOhm }), [rangeMult, rxOhm])
  const photo = useMemo(() => simulatePhotoelectric({ metalId, freq14 }), [metalId, freq14])
  const gas = useMemo(() => simulateIdealGas({ tempK, volL, nMol }), [tempK, volL, nMol])

  useEffect(() => {
    if (exp === 'multimeter') {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          exp,
          rangeMult,
          rxOhm,
          rMid: ohm.rMid,
          deflectFrac: Number(ohm.deflectFrac.toFixed(3)),
          scaleRead: Number(ohm.scaleRead.toFixed(2)),
          zone: ohm.zone,
        },
        summary: `多用电表欧姆挡：倍率 ×${rangeMult}（中值 ${ohm.rMid} Ω），Rx=${rxOhm} Ω，刻度读数 ${ohm.scaleRead.toFixed(1)}，偏转比例 ${(ohm.deflectFrac * 100).toFixed(0)}%，${ohm.advice}。`,
      })
    } else if (exp === 'photoelectric') {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          exp,
          metalId,
          metalName: photo.metalName,
          freq14: Number(freq14.toFixed(2)),
          workFnEv: photo.workFnEv,
          nu0_14: Number(photo.nu0_14.toFixed(2)),
          emitted: photo.emitted ? 'yes' : 'no',
          ekMaxEv: Number(photo.ekMaxEv.toFixed(2)),
          ucVolt: Number(photo.ucVolt.toFixed(2)),
        },
        summary: `光电效应（${photo.metalName}，W₀=${photo.workFnEv} eV，ν₀=${photo.nu0_14.toFixed(2)}×10¹⁴ Hz）：入射 ν=${freq14.toFixed(1)}×10¹⁴ Hz，${photo.emitted ? `逸出光电子，Ekmax=${photo.ekMaxEv.toFixed(2)} eV，遏止电压 Uc=${photo.ucVolt.toFixed(2)} V。` : '未达到截止频率，不发生光电效应。'}`,
      })
    } else {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          exp,
          tempK,
          volL,
          nMol: Number(nMol.toFixed(2)),
          pKPa: Number(gas.pKPa.toFixed(1)),
          pRef300KPa: Number(((nMol * 8.314 * 300) / volL).toFixed(1)),
        },
        summary: `理想气体等温线：n=${nMol.toFixed(1)} mol，T=${tempK} K，V=${volL} L，压强 p=${gas.pKPa.toFixed(1)} kPa（300 K 参考压强 ${((nMol * 8.314 * 300) / volL).toFixed(1)} kPa）。`,
      })
    }
  }, [exp, rangeMult, rxOhm, ohm, metalId, freq14, photo, tempK, volL, nMol, gas, lessonId, mode, onSnapshot])

  return (
    <div className="slab">
      <div className="slab-head">
        <strong>电表读数、光电效应与气体等温线实验室</strong>
        <small>欧姆中值换挡 · Ekmax–ν 爱因斯坦直线 · p–V 双曲线对比</small>
      </div>

      <div className="slab-presets" role="tablist" aria-label="综合仪表与近代物理子模式">
        <button
          type="button"
          className="slab-chip"
          role="tab"
          aria-selected={exp === 'multimeter'}
          aria-pressed={exp === 'multimeter'}
          onClick={() => setExp('multimeter')}
        >
          多用电表欧姆挡
        </button>
        <button
          type="button"
          className="slab-chip"
          role="tab"
          aria-selected={exp === 'photoelectric'}
          aria-pressed={exp === 'photoelectric'}
          onClick={() => setExp('photoelectric')}
        >
          光电效应 (Ekmax–ν)
        </button>
        <button
          type="button"
          className="slab-chip"
          role="tab"
          aria-selected={exp === 'gas'}
          aria-pressed={exp === 'gas'}
          onClick={() => setExp('gas')}
        >
          理想气体 (p–V)
        </button>
      </div>

      {exp === 'multimeter' && (
        <>
          <PredictBar
            question="用欧姆挡测量未知电阻时，若指针停在表盘最左侧（靠近 ∞），应该怎么换挡？"
            options={['换用更大倍率挡', '换用更小倍率挡', '不用换挡直接读数']}
            correctIndex={0}
            explanation="欧姆表盘零刻度在右侧、∞ 在左侧。指针偏左说明待测阻值相对当前倍率太大，应换用更大倍率挡，并重新进行欧姆调零，使指针回到中值 15 附近。"
          />

          <OhmmeterCanvas ohm={ohm} rangeMult={rangeMult} rxOhm={rxOhm} />

          <div className="slab-actions" role="group" aria-label="欧姆挡倍率选择">
            {MULT_OPTIONS.map(mult => (
              <button
                key={mult}
                type="button"
                className="slab-chip"
                aria-pressed={rangeMult === mult}
                onClick={() => setRangeMult(mult)}
              >
                ×{mult}
              </button>
            ))}
          </div>

          <div className="slab-controls">
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>待测电阻 Rx（对数调节）</span><b>{rxOhm} Ω</b></span>
              <input
                type="range"
                min={0}
                max={1000}
                step={1}
                value={rxToSlider(rxOhm)}
                onChange={e => setRxOhm(sliderToRx(Number(e.target.value)))}
              />
            </label>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">中值电阻 R中<strong>{ohm.rMid} Ω</strong></div>
            <div className="slab-metric">表盘刻度读数<strong>{ohm.scaleRead.toFixed(1)}</strong></div>
            <div className="slab-metric">指针满偏占比<strong>{(ohm.deflectFrac * 100).toFixed(0)}%</strong></div>
            <div className="slab-metric">读数区间<strong>{ohm.zone === 'good' ? '最佳区 ✓' : ohm.zone === 'too-big' ? '偏左（换大）' : '偏右（换小）'}</strong></div>
          </div>

          <div className="slab-note">
            <strong>换挡建议：</strong>{ohm.advice}（读数公式：<Formula value={`R_x = ${ohm.scaleRead.toFixed(1)}\\times ${rangeMult} = ${rxOhm}\\,\\Omega`} />）
          </div>
        </>
      )}

      {exp === 'photoelectric' && (
        <>
          <PredictBar
            question="更换逸出功 W₀ 不同的金属时，Ekmax–ν 图像的直线斜率和纵截距会怎么变？"
            options={['斜率不变，纵截距改变', '斜率和纵截距都改变', '斜率改变，纵截距不变']}
            correctIndex={0}
            explanation="爱因斯坦光电效应方程 Ekmax = hν - W₀ 是关于 ν 的一次函数：斜率恒为普朗克常量 h（与金属无关），纵截距为 -W₀，横截距为截止频率 ν₀ = W₀/h。"
          />

          <PhotoelectricCanvas photo={photo} freq14={freq14} />

          <div className="slab-actions" role="group" aria-label="金属材料选择">
            {METAL_OPTIONS.map(m => (
              <button
                key={m.id}
                type="button"
                className="slab-chip"
                aria-pressed={metalId === m.id}
                onClick={() => setMetalId(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="slab-controls">
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>入射光频率 ν</span><b>{freq14.toFixed(1)} × 10¹⁴ Hz</b></span>
              <input
                type="range"
                min={2}
                max={15}
                step={0.1}
                value={freq14}
                onChange={e => setFreq14(Number(e.target.value))}
              />
            </label>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">逸出功 W₀<strong>{photo.workFnEv.toFixed(1)} eV</strong></div>
            <div className="slab-metric">截止频率 ν₀<strong>{photo.nu0_14.toFixed(2)}×10¹⁴ Hz</strong></div>
            <div className="slab-metric">最大初动能 Ekmax<strong>{photo.emitted ? `${photo.ekMaxEv.toFixed(2)} eV` : '未逸出 (0)'}</strong></div>
            <div className="slab-metric">遏止电压 Uc<strong>{photo.ucVolt.toFixed(2)} V</strong></div>
          </div>

          <div className="slab-note">
            <Formula value={`E_{k\\max} = h\\nu - W_0 = ${photo.emitted ? `${photo.ekMaxEv.toFixed(2)}\\,\\text{eV}` : '0\\text{（}\\nu < \\nu_0\\text{）}'},\\quad U_c = \\frac{E_{k\\max}}{e} = ${photo.ucVolt.toFixed(2)}\\,\\text{V}`} />
          </div>
        </>
      )}

      {exp === 'gas' && (
        <>
          <PredictBar
            question="对于一定质量的理想气体，p–V 等温线中温度越高的双曲线位置在哪里？"
            options={['离坐标原点越远（右上方）', '离坐标原点越近（左下方）', '与温度无关，完全重合']}
            correctIndex={0}
            explanation="由理想气体状态方程 pV = nRT 可知，温度 T 越高，乘积 pV（即曲线上任意点向两轴作垂线围成的矩形面积）越大，因此等温线离原点越远。"
          />

          <IdealGasCanvas gas={gas} tempK={tempK} volL={volL} />

          <div className="slab-controls">
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>热力学温度 T</span><b>{tempK} K</b></span>
              <input type="range" min={150} max={600} step={10} value={tempK} onChange={e => setTempK(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>气体体积 V</span><b>{volL} L</b></span>
              <input type="range" min={5} max={50} step={1} value={volL} onChange={e => setVolL(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row"><span>物质的量 n</span><b>{nMol.toFixed(1)} mol</b></span>
              <input type="range" min={0.5} max={2.0} step={0.1} value={nMol} onChange={e => setNMol(Number(e.target.value))} />
            </label>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">当前压强 p<strong>{gas.pKPa.toFixed(1)} kPa</strong></div>
            <div className="slab-metric">300 K 同体积压强<strong>{((nMol * 8.314 * 300) / volL).toFixed(1)} kPa</strong></div>
            <div className="slab-metric">乘积 p·V = nRT<strong>{(nMol * 8.314 * tempK).toFixed(0)} J</strong></div>
            <div className="slab-metric">温度对比<strong>{tempK > 300 ? `高 ${tempK - 300} K` : tempK < 300 ? `低 ${300 - tempK} K` : '重合 (300 K)'}</strong></div>
          </div>

          <div className="slab-note">
            <Formula value={`p = \\frac{nRT}{V} = \\frac{${nMol.toFixed(1)}\\times 8.314\\times ${tempK}}{${volL}} = ${gas.pKPa.toFixed(1)}\\,\\text{kPa}`} />
          </div>
        </>
      )}
    </div>
  )
}

function OhmmeterCanvas({
  ohm,
  rangeMult,
  rxOhm,
}: {
  ohm: ReturnType<typeof simulateOhmmeter>
  rangeMult: 1 | 10 | 100 | 1000
  rxOhm: number
}) {
  const W = 540
  const H = 250
  const cx = W / 2
  const cy = 204
  const R = 148

  // Map deflectFrac in [0..1] to angle in [PI..0] (left=∞, top=mid 15, right=0)
  const fracToAngle = (f: number) => Math.PI * (1 - f)
  const polar = (r: number, ang: number) => ({
    x: cx + r * Math.cos(ang),
    y: cy - r * Math.sin(ang),
  })

  // Good zone arc: deflectFrac from 0.2 to 0.8
  const gStart = polar(R, fracToAngle(0.2))
  const gEnd = polar(R, fracToAngle(0.8))
  const needleTip = polar(R - 18, fracToAngle(ohm.deflectFrac))

  // Representative Ohm scale marks
  const scaleMarks = [
    { label: '∞', frac: 0 },
    { label: '100', frac: 15 / 115 },
    { label: '50', frac: 15 / 65 },
    { label: '30', frac: 15 / 45 },
    { label: '15', frac: 0.5 },
    { label: '10', frac: 15 / 25 },
    { label: '5', frac: 15 / 20 },
    { label: '2', frac: 15 / 17 },
    { label: '0', frac: 1 },
  ]

  const zoneColor = ohm.zone === 'good' ? 'var(--slab-ok)' : ohm.zone === 'too-big' ? 'var(--slab-warn)' : 'var(--slab-bad)'

  return (
    <div className="slab-canvas">
      <svg viewBox={`0 0 ${W} ${H}`} aria-label="多用电表欧姆挡半圆表盘示意图">
        {/* Outer dial arc */}
        <path
          d={`M ${cx - R},${cy} A ${R} ${R} 0 0 1 ${cx + R},${cy}`}
          fill="none"
          stroke="var(--slab-axis)"
          strokeWidth="3"
        />

        {/* Optimal mid-range band (0.2 ~ 0.8 full-scale) */}
        <path
          d={`M ${gStart.x.toFixed(1)},${gStart.y.toFixed(1)} A ${R} ${R} 0 0 1 ${gEnd.x.toFixed(1)},${gEnd.y.toFixed(1)}`}
          fill="none"
          stroke="var(--slab-ok)"
          strokeWidth="12"
          strokeOpacity="0.28"
        />

        {/* Scale ticks */}
        {scaleMarks.map(m => {
          const ang = fracToAngle(m.frac)
          const pIn = polar(R - (m.label === '15' ? 14 : 9), ang)
          const pOut = polar(R + 3, ang)
          const pTxt = polar(R + 18, ang)
          const isMid = m.label === '15'
          return (
            <g key={m.label}>
              <line
                x1={pIn.x.toFixed(1)}
                y1={pIn.y.toFixed(1)}
                x2={pOut.x.toFixed(1)}
                y2={pOut.y.toFixed(1)}
                stroke={isMid ? 'var(--slab-ok)' : 'var(--slab-axis)'}
                strokeWidth={isMid ? 2.6 : 1.5}
              />
              <text
                x={pTxt.x.toFixed(1)}
                y={pTxt.y.toFixed(1) + 4}
                textAnchor="middle"
                fill={isMid ? 'var(--slab-ok)' : 'var(--slab-text)'}
                fontSize={isMid ? '12' : '10.5'}
                fontWeight={isMid ? '700' : '500'}
              >
                {m.label}
              </text>
            </g>
          )
        })}

        {/* Mid-value annotation */}
        <text x={cx} y={118} textAnchor="middle" fill="var(--slab-muted)" fontSize="11">
          Ω 挡（当前倍率 ×{rangeMult}）
        </text>
        <text x={cx} y={136} textAnchor="middle" fill="var(--slab-ok)" fontSize="11" fontWeight="600">
          中值 15 → {ohm.rMid} Ω
        </text>
        <text x={cx - 108} y={228} textAnchor="middle" fill="var(--slab-warn)" fontSize="10.5">
          偏左换大挡
        </text>
        <text x={cx + 108} y={228} textAnchor="middle" fill="var(--slab-bad)" fontSize="10.5">
          偏右换小挡
        </text>

        {/* Needle */}
        <line
          x1={cx}
          y1={cy}
          x2={needleTip.x.toFixed(1)}
          y2={needleTip.y.toFixed(1)}
          stroke={zoneColor}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r="9" fill="var(--slab-axis)" stroke="var(--slab-canvas)" strokeWidth="2.5" />

        {/* Readout badge */}
        <rect x={cx - 64} y={152} width={128} height={26} rx="13" fill="var(--slab-bg-2)" stroke="var(--slab-border)" strokeWidth="1" />
        <text x={cx} y={169} textAnchor="middle" fill="var(--slab-text)" fontSize="11.5" fontWeight="600">
          Rx = {rxOhm} Ω
        </text>
      </svg>
    </div>
  )
}

function PhotoelectricCanvas({
  photo,
  freq14,
}: {
  photo: ReturnType<typeof simulatePhotoelectric>
  freq14: number
}) {
  const W = 540
  const H = 266
  const padL = 56
  const padR = 166
  const padT = 30
  const padB = 34
  const plotW = W - padL - padR
  const plotH = H - padT - padB

  const maxF = 15
  const minE = -5.5
  const maxE = 5.0

  const mapX = (f: number) => padL + (f / maxF) * plotW
  const mapY = (e: number) => padT + ((maxE - e) / (maxE - minE)) * plotH
  const zeroY = mapY(0)

  const xTicks = [0, 3, 6, 9, 12, 15]
  const yTicks = [-5, -3, -1, 0, 2, 4]

  // Line clipped to y in [minE, maxE]
  const visiblePts = photo.linePoints.filter(p => p.ekMaxEv >= minE - 0.5 && p.ekMaxEv <= maxE + 0.5)
  const lineD = visiblePts
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${mapX(p.freq14).toFixed(1)},${mapY(p.ekMaxEv).toFixed(1)}`)
    .join(' ')

  const curX = mapX(freq14)
  const curY = mapY(photo.ekMaxEv)
  const nu0X = mapX(photo.nu0_14)
  const w0Y = mapY(-photo.workFnEv)

  return (
    <div className="slab-canvas">
      <svg viewBox={`0 0 ${W} ${H}`} aria-label="光电效应 Ekmax-ν 直线与光电子逸出示意图">
        {/* Grid */}
        {xTicks.map(t => (
          <g key={`fx-${t}`}>
            <line x1={mapX(t)} y1={padT} x2={mapX(t)} y2={H - padB} stroke="var(--slab-grid)" strokeWidth="1" />
            <text x={mapX(t)} y={zeroY + 14} textAnchor="middle" fill="var(--slab-muted)" fontSize="9.5">{t}</text>
          </g>
        ))}
        {yTicks.map(t => (
          <g key={`fy-${t}`}>
            <line x1={padL} y1={mapY(t)} x2={W - padR} y2={mapY(t)} stroke="var(--slab-grid)" strokeWidth="1" />
            <text x={padL - 8} y={mapY(t) + 3} textAnchor="end" fill="var(--slab-muted)" fontSize="9.5">{t}</text>
          </g>
        ))}

        {/* Axes */}
        <line x1={padL} y1={zeroY} x2={W - padR + 8} y2={zeroY} stroke="var(--slab-axis)" strokeWidth="1.6" />
        <line x1={padL} y1={padT - 8} x2={padL} y2={H - padB} stroke="var(--slab-axis)" strokeWidth="1.6" />
        <text x={W - padR} y={zeroY - 7} textAnchor="end" fill="var(--slab-text)" fontSize="10.5">ν / 10¹⁴ Hz</text>
        <text x={padL - 6} y={padT - 12} textAnchor="start" fill="var(--slab-text)" fontSize="10.5">Ekmax / eV</text>

        {/* Theoretical dashed extension below zero */}
        <path d={lineD} fill="none" stroke="var(--slab-curve-a)" strokeWidth="1.8" strokeDasharray="5 4" />
        {/* Physical positive segment starting at nu0 */}
        <line
          x1={nu0X}
          y1={zeroY}
          x2={mapX(Math.min(maxF, (maxE + photo.workFnEv) / 0.41356677))}
          y2={mapY(Math.min(maxE, 0.41356677 * maxF - photo.workFnEv))}
          stroke="var(--slab-curve-a)"
          strokeWidth="2.8"
        />

        {/* -W0 intercept */}
        <circle cx={padL} cy={w0Y} r="4.2" fill="var(--slab-curve-c)" />
        <text x={padL + 8} y={w0Y + 4} fill="var(--slab-curve-c)" fontSize="10" fontWeight="600">
          -W₀ = -{photo.workFnEv.toFixed(1)} eV
        </text>

        {/* nu0 intercept */}
        <circle cx={nu0X} cy={zeroY} r="4.5" fill="var(--slab-curve-b)" />
        <text x={nu0X} y={zeroY + 26} textAnchor="middle" fill="var(--slab-curve-b)" fontSize="10" fontWeight="600">
          ν₀={photo.nu0_14.toFixed(1)}
        </text>

        {/* Current operating point */}
        {photo.emitted && (
          <line x1={curX} y1={curY} x2={curX} y2={zeroY} stroke="var(--slab-ok)" strokeWidth="1.2" strokeDasharray="3 2" />
        )}
        <circle cx={curX} cy={curY} r="5.5" fill={photo.emitted ? 'var(--slab-ok)' : 'var(--slab-bad)'} stroke="var(--slab-canvas)" strokeWidth="1.5" />

        {/* Right miniature metal plate emission diagram */}
        <line x1={W - padR + 18} y1={16} x2={W - padR + 18} y2={H - 16} stroke="var(--slab-grid)" strokeWidth="1" />
        <text x={W - 72} y={32} textAnchor="middle" fill="var(--slab-text)" fontSize="11.5" fontWeight="600">
          {photo.metalName}金属板
        </text>
        <rect x={W - 118} y={136} width={92} height={24} rx="4" fill="var(--slab-bg-2)" stroke="var(--slab-axis)" strokeWidth="1.8" />
        {/* Incoming photon arrow */}
        <line x1={W - 112} y1={62} x2={W - 78} y2={132} stroke="var(--slab-warn)" strokeWidth="2.5" />
        <text x={W - 114} y={56} fill="var(--slab-warn)" fontSize="10">hν</text>

        {/* Photoelectrons if emitted */}
        {photo.emitted ? (
          <g>
            {[0, 1, 2].map(i => (
              <g key={i}>
                <circle cx={W - 70 + i * 16} cy={112 - i * 14} r="4.5" fill="var(--slab-ok)" />
                <text x={W - 70 + i * 16} y={115 - i * 14} textAnchor="middle" fill="#fff" fontSize="6.5">e⁻</text>
              </g>
            ))}
            <text x={W - 72} y={188} textAnchor="middle" fill="var(--slab-ok)" fontSize="11" fontWeight="700">
              光电子逸出 ✓
            </text>
            <text x={W - 72} y={208} textAnchor="middle" fill="var(--slab-muted)" fontSize="10">
              Uc = {photo.ucVolt.toFixed(2)} V
            </text>
          </g>
        ) : (
          <g>
            <text x={W - 72} y={188} textAnchor="middle" fill="var(--slab-bad)" fontSize="11" fontWeight="700">
              无光电子逸出
            </text>
            <text x={W - 72} y={208} textAnchor="middle" fill="var(--slab-muted)" fontSize="10">
              需提高频率 ν ≥ {photo.nu0_14.toFixed(1)}
            </text>
          </g>
        )}
      </svg>
    </div>
  )
}

function IdealGasCanvas({
  gas,
  tempK,
  volL,
}: {
  gas: ReturnType<typeof simulateIdealGas>
  tempK: number
  volL: number
}) {
  const W = 540
  const H = 262
  const padL = 56
  const padR = 26
  const padT = 36
  const padB = 42
  const plotW = W - padL - padR
  const plotH = H - padT - padB

  const maxV = 50
  const maxP = Math.max(
    600,
    Math.ceil(Math.max(gas.curveCur[0].p, gas.curveRef300[0].p, gas.pKPa) / 200) * 200,
  )

  const mapX = (v: number) => padL + (v / maxV) * plotW
  const mapY = (p: number) => H - padB - (p / maxP) * plotH

  const curD = gas.curveCur
    .map((pt, i) => `${i === 0 ? 'M' : 'L'}${mapX(pt.v).toFixed(1)},${mapY(pt.p).toFixed(1)}`)
    .join(' ')
  const refD = gas.curveRef300
    .map((pt, i) => `${i === 0 ? 'M' : 'L'}${mapX(pt.v).toFixed(1)},${mapY(pt.p).toFixed(1)}`)
    .join(' ')

  const curX = mapX(volL)
  const curY = mapY(gas.pKPa)
  const xTicks = [0, 10, 20, 30, 40, 50]
  const yStep = maxP > 1400 ? 400 : 200
  const yTicks: number[] = []
  for (let p = 0; p <= maxP; p += yStep) yTicks.push(p)

  return (
    <div className="slab-canvas">
      <svg viewBox={`0 0 ${W} ${H}`} aria-label="理想气体 p-V 等温双曲线对比图">
        {/* Legend */}
        <line x1={padL} y1={16} x2={padL + 22} y2={16} stroke="var(--slab-curve-a)" strokeWidth="2.6" />
        <text x={padL + 28} y={20} fill="var(--slab-text)" fontSize="11">当前等温线 T = {tempK} K</text>
        <line x1={padL + 178} y1={16} x2={padL + 200} y2={16} stroke="var(--slab-axis)" strokeWidth="2" strokeDasharray="5 4" />
        <text x={padL + 206} y={20} fill="var(--slab-muted)" fontSize="11">参考等温线 T = 300 K</text>

        {/* Grid */}
        {xTicks.map(t => (
          <g key={`gx-${t}`}>
            <line x1={mapX(t)} y1={padT} x2={mapX(t)} y2={H - padB} stroke="var(--slab-grid)" strokeWidth="1" />
            <text x={mapX(t)} y={H - padB + 15} textAnchor="middle" fill="var(--slab-muted)" fontSize="10">{t}</text>
          </g>
        ))}
        {yTicks.map(t => (
          <g key={`gy-${t}`}>
            <line x1={padL} y1={mapY(t)} x2={W - padR} y2={mapY(t)} stroke="var(--slab-grid)" strokeWidth="1" />
            <text x={padL - 8} y={mapY(t) + 3} textAnchor="end" fill="var(--slab-muted)" fontSize="10">{t}</text>
          </g>
        ))}

        {/* pV rectangle shading */}
        <rect
          x={padL}
          y={curY}
          width={Math.max(1, curX - padL)}
          height={Math.max(1, H - padB - curY)}
          fill="var(--slab-accent-soft)"
          fillOpacity="0.65"
        />

        {/* Axes */}
        <line x1={padL} y1={H - padB} x2={W - padR + 8} y2={H - padB} stroke="var(--slab-axis)" strokeWidth="1.6" />
        <line x1={padL} y1={H - padB} x2={padL} y2={padT - 8} stroke="var(--slab-axis)" strokeWidth="1.6" />
        <text x={W - padR} y={H - 10} textAnchor="end" fill="var(--slab-text)" fontSize="11">体积 V / L</text>
        <text x={padL - 8} y={padT - 12} textAnchor="start" fill="var(--slab-text)" fontSize="11">p / kPa</text>

        {/* Curves */}
        <path d={refD} fill="none" stroke="var(--slab-axis)" strokeWidth="2" strokeDasharray="6 4" />
        <path d={curD} fill="none" stroke="var(--slab-curve-a)" strokeWidth="2.8" />

        {/* Drop lines */}
        <line x1={curX} y1={curY} x2={curX} y2={H - padB} stroke="var(--slab-curve-b)" strokeWidth="1.3" strokeDasharray="4 3" />
        <line x1={padL} y1={curY} x2={curX} y2={curY} stroke="var(--slab-curve-b)" strokeWidth="1.3" strokeDasharray="4 3" />

        {/* Current point */}
        <circle cx={curX} cy={curY} r="5.5" fill="var(--slab-curve-b)" stroke="var(--slab-canvas)" strokeWidth="1.5" />
        <text
          x={Math.min(W - padR - 4, curX + 9)}
          y={Math.max(padT + 14, curY - 7)}
          fill="var(--slab-text)"
          fontSize="10.5"
          fontWeight="600"
        >
          ({volL} L, {gas.pKPa.toFixed(0)} kPa)
        </text>
      </svg>
    </div>
  )
}
