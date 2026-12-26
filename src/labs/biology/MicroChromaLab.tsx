import { useEffect, useMemo, useState } from 'react'
import { Formula } from '../../ui'
import type { LabComponentProps } from '../registry'
import { PredictBar } from '../PredictBar'
import {
  simulateChromatography,
  simulateMicroscope,
  simulatePlasmolysis,
  type ChromaCondId,
  type MicroSubMode,
  type SolutionType,
} from './microChromaEngine'
import '../lab-shell.css'

const SUB_MODES: Array<{ id: MicroSubMode; label: string }> = [
  { id: 'microscope', label: '显微镜放大与倒像' },
  { id: 'chromatography', label: '叶绿体色素层析' },
  { id: 'plasmolysis', label: '质壁分离与复原' },
]

const CHROMA_CONDS: Array<{ id: ChromaCondId; label: string }> = [
  { id: 'normal', label: '正常操作' },
  { id: 'no-caco3', label: '漏加 CaCO₃' },
  { id: 'no-sio2', label: '漏加 SiO₂' },
  { id: 'line-submerged', label: '细线浸没层析液' },
  { id: 'yellow-leaf', label: '衰老黄叶' },
]

function parseSubMode(raw: unknown): MicroSubMode {
  if (raw === 'microscope' || raw === 'chromatography' || raw === 'plasmolysis') return raw
  return 'microscope'
}

export default function MicroChromaLab({ lessonId, mode, preset, onSnapshot }: LabComponentProps) {
  const [subMode, setSubMode] = useState<MicroSubMode>(() => parseSubMode(preset?.subMode))

  // Microscope state
  const [eyepiece, setEyepiece] = useState<5 | 10 | 15>(10)
  const [objective, setObjective] = useState<10 | 40>(10)

  // Chromatography state
  const [chromaCond, setChromaCond] = useState<ChromaCondId>('normal')

  // Plasmolysis state
  const [solution, setSolution] = useState<SolutionType>('sucrose')
  const [conc, setConc] = useState<number>(0.3)
  const [tMin, setTMin] = useState<number>(8)

  const micro = useMemo(() => simulateMicroscope({ eyepiece, objective }), [eyepiece, objective])
  const chroma = useMemo(() => simulateChromatography(chromaCond), [chromaCond])
  const plasmo = useMemo(() => simulatePlasmolysis({ solution, conc, tMin }), [solution, conc, tMin])

  useEffect(() => {
    if (subMode === 'microscope') {
      onSnapshot?.({
        mode,
        lessonId,
        params: { subMode, eyepiece, objective, totalMag: micro.totalMag, lineCount: micro.lineCount, areaCount: micro.areaCount },
        summary: `显微镜(${micro.totalMag}×)：一行 ${micro.lineCount} 个细胞，视野共 ${micro.areaCount} 个，亮度${micro.brightness}。`,
      })
    } else if (subMode === 'chromatography') {
      onSnapshot?.({
        mode,
        lessonId,
        params: { subMode, chromaCond },
        summary: `色素层析(${chroma.label})：${chroma.summary}`,
      })
    } else {
      onSnapshot?.({
        mode,
        lessonId,
        params: { subMode, solution, conc, tMin, vacuoleRatio: plasmo.vacuoleRatio, recovered: plasmo.recovered ? 'true' : 'false' },
        summary: `质壁分离(${solution}, ${conc.toFixed(2)} g/mL, ${tMin.toFixed(1)} min)：液泡相对大小 ${plasmo.vacuoleRatio.toFixed(2)}，${plasmo.state}。`,
      })
    }
  }, [subMode, eyepiece, objective, micro, chromaCond, chroma, solution, conc, tMin, plasmo, lessonId, mode, onSnapshot])

  const predictConfig =
    subMode === 'microscope'
      ? {
          question: '100× 视野中看到充满整个视野的 64 个均匀排列细胞，换成 400×（目镜不变，物镜 10×→40×）后，视野里还能看到几个细胞？',
          options: ['16 个', '4 个', '1 个'],
          correctIndex: 1,
          explanation: '放大倍数提高为 4 倍，长度和宽度各放大 4 倍，面积放大 4² = 16 倍，因此视野内细胞数为 64 / 16 = 4 个。',
        }
      : subMode === 'chromatography'
        ? {
            question: '提取绿叶色素时若漏加 CaCO₃，层析结果中受影响最明显的色素带是？',
            options: ['胡萝卜素与叶黄素', '叶绿素 a 与叶绿素 b', '四条带全部完全消失'],
            correctIndex: 1,
            explanation: 'CaCO₃ 用于中和研磨释放的有机酸，防止叶绿素被破坏；漏加后下方两条叶绿素带显著变窄变浅，类胡萝卜素基本不变。',
          }
        : {
            question: '将洋葱鳞片叶外表皮细胞置于 0.30 g/mL 的 KNO₃ 溶液中持续观察，液泡大小会如何变化？',
            options: ['一直缩小不变', '先缩小后自动复原膨胀', '直接吸水膨胀'],
            correctIndex: 1,
            explanation: '前期细胞失水发生质壁分离；由于细胞膜可主动吸收 K⁺ 和 NO₃⁻，细胞液浓度逐渐反超外界，随后自动吸水复原。',
          }

  // Microscope SVG layout calculations
  const renderMicroscopeSvg = () => {
    const W = 540
    const H = 260
    const cx = 185
    const cy = 132
    const r = 104
    const bgLight = micro.brightness === '高' ? '#ecfdf5' : micro.brightness === '中' ? '#cfe6d9' : '#9fb8aa'
    const n = micro.lineCount
    const cellSize = (r * 2) / n
    const cells: Array<{ x: number; y: number; row: number; col: number; isMid: boolean }> = []
    const midRow = Math.floor((n - 1) / 2)
    for (let row = 0; row < n; row++) {
      for (let col = 0; col < n; col++) {
        cells.push({
          x: cx - r + col * cellSize,
          y: cy - r + row * cellSize,
          row,
          col,
          isMid: row === midRow,
        })
      }
    }

    return (
      <svg viewBox={`0 0 ${W} ${H}`} aria-label="显微镜视野与倒像模拟图">
        <defs>
          <clipPath id="micro-fov-clip">
            <circle cx={cx} cy={cy} r={r} />
          </clipPath>
        </defs>

        {/* Eyepiece housing */}
        <circle cx={cx} cy={cy} r={r + 12} fill="#1f2937" stroke="#475569" strokeWidth="2.5" />
        <circle cx={cx} cy={cy} r={r} fill={bgLight} />

        {/* Cell grid clipped to circular field */}
        <g clipPath="url(#micro-fov-clip)">
          {cells.map(c => (
            <g key={`${c.row}-${c.col}`}>
              <rect
                x={c.x}
                y={c.y}
                width={cellSize}
                height={cellSize}
                fill={c.isMid ? 'rgba(22, 163, 74, 0.22)' : 'rgba(22, 163, 74, 0.08)'}
                stroke="#15803d"
                strokeWidth={Math.max(0.8, Math.min(2.2, cellSize / 16))}
              />
              <circle
                cx={c.x + cellSize * 0.5}
                cy={c.y + cellSize * 0.5}
                r={Math.max(1.4, cellSize * 0.13)}
                fill="#14532d"
                opacity="0.6"
              />
            </g>
          ))}
          {/* Horizontal measurement reference line */}
          <line x1={cx - r} y1={cy} x2={cx + r} y2={cy} stroke="#047857" strokeWidth="1" strokeDasharray="4 3" opacity="0.55" />
          {/* Off-center target indicator in top-left quadrant */}
          <circle cx={cx - r * 0.42} cy={cy - r * 0.42} r={Math.min(18, Math.max(9, cellSize * 0.35))} fill="rgba(234, 88, 12, 0.22)" stroke="#ea580c" strokeWidth="1.8" />
          <text
            x={cx - r * 0.42}
            y={cy - r * 0.42 + 4}
            textAnchor="middle"
            fontSize={Math.max(10, Math.min(16, cellSize * 0.42))}
            fontWeight="700"
            fill="#9a3412"
          >
            {micro.imageChar}
          </text>
        </g>

        <text x={cx} y={H - 6} textAnchor="middle" fill="var(--slab-muted)" fontSize="11">
          {micro.totalMag}× 视野（高亮行 {micro.lineCount} 个 · 亮度{micro.brightness}）
        </text>

        {/* Right panel: b -> q 180-deg inversion + shift tip */}
        <rect x="330" y="28" width="188" height="198" rx="12" fill="var(--slab-bg-2)" stroke="var(--slab-border)" strokeWidth="1.2" />
        <text x="424" y="52" textAnchor="middle" fill="var(--slab-text)" fontSize="12" fontWeight="600">倒像规律（旋转 180°）</text>

        <rect x="352" y="68" width="54" height="54" rx="8" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.2" />
        <text x="379" y="103" textAnchor="middle" fill="#0f172a" fontSize="30" fontWeight="700">{micro.sampleChar}</text>
        <text x="379" y="138" textAnchor="middle" fill="var(--slab-muted)" fontSize="11">装片实物</text>

        <line x1="412" y1="95" x2="436" y2="95" stroke="var(--slab-accent)" strokeWidth="2" />
        <polygon points="436,90 444,95 436,100" fill="var(--slab-accent)" />
        <text x="426" y="84" textAnchor="middle" fill="var(--slab-accent)" fontSize="10">180°</text>

        <rect x="446" y="68" width="54" height="54" rx="8" fill="#f8fafc" stroke="#ea580c" strokeWidth="1.5" />
        <text x="473" y="103" textAnchor="middle" fill="#9a3412" fontSize="30" fontWeight="700">{micro.imageChar}</text>
        <text x="473" y="138" textAnchor="middle" fill="var(--slab-muted)" fontSize="11">显微镜物像</text>

        <line x1="348" y1="154" x2="500" y2="154" stroke="var(--slab-border)" strokeWidth="1" />
        <text x="424" y="176" textAnchor="middle" fill="var(--slab-text)" fontSize="11" fontWeight="600">偏哪移哪法则</text>
        <text x="424" y="196" textAnchor="middle" fill="var(--slab-muted)" fontSize="10.5">物像偏左上 → 装片向左上移</text>
        <text x="424" y="213" textAnchor="middle" fill="var(--slab-accent)" fontSize="10.5">↖ 同向移动即可移回中央</text>
      </svg>
    )
  }

  // Chromatography SVG layout calculations
  const renderChromatographySvg = () => {
    const W = 540
    const H = 290
    const stripX = 165
    const stripW = 92
    const stripTop = 26
    const stripBottom = 256
    const submerged = chromaCond === 'line-submerged'
    const solventTop = submerged ? 202 : 228
    const originY = submerged ? 218 : 210
    const frontY = 46
    const runDist = originY - frontY

    return (
      <svg viewBox={`0 0 ${W} ${H}`} aria-label="叶绿体色素纸层析分离结果">
        {/* Glass cylinder outline */}
        <rect x="134" y="14" width="154" height="256" rx="14" fill="rgba(148, 163, 184, 0.08)" stroke="#64748b" strokeWidth="2" />
        {/* Solvent liquid pool */}
        <rect x="136" y={solventTop} width="150" height={268 - solventTop} rx="12" fill={submerged ? 'rgba(13, 148, 136, 0.28)' : 'rgba(56, 189, 248, 0.16)'} />
        <line x1="136" y1={solventTop} x2="286" y2={solventTop} stroke={submerged ? '#0f766e' : '#38bdf8'} strokeWidth="1.6" />

        {/* Filter paper strip (light paper tone for high band contrast in both themes) */}
        <polygon
          points={`${stripX},${stripTop} ${stripX + stripW},${stripTop} ${stripX + stripW},${stripBottom - 16} ${stripX + stripW / 2},${stripBottom} ${stripX},${stripBottom - 16}`}
          fill="#f8fafc"
          stroke="#cbd5e1"
          strokeWidth="1.5"
        />

        {/* Solvent front dashed line */}
        <line x1={stripX + 4} y1={frontY} x2={stripX + stripW - 4} y2={frontY} stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 3" />
        <text x={stripX - 10} y={frontY + 4} textAnchor="end" fill="var(--slab-muted)" fontSize="10.5">前沿 (R_f=1.0)</text>

        {/* Pencil origin line */}
        <line x1={stripX + 6} y1={originY} x2={stripX + stripW - 6} y2={originY} stroke={submerged ? '#dc2626' : '#334155'} strokeWidth="2.2" />
        <text x={stripX - 10} y={originY + 4} textAnchor="end" fill={submerged ? 'var(--slab-bad)' : 'var(--slab-muted)'} fontSize="10.5">
          {submerged ? '细线没入!' : '滤液细线'}
        </text>
        <text x={stripX - 10} y={solventTop + 14} textAnchor="end" fill="var(--slab-accent)" fontSize="10.5">层析液面</text>

        {/* 4 Pigment bands */}
        {chroma.bands.map(band => {
          const yCenter = originY - band.rf * runDist
          const bandH = Math.max(2.5, band.width * 18)
          return (
            <g key={band.id}>
              <rect
                x={stripX + 8}
                y={yCenter - bandH / 2}
                width={stripW - 16}
                height={bandH}
                rx="2"
                fill={band.color}
                opacity={band.opacity}
              />
              {/* Callout leader line & right-side label */}
              <line x1={stripX + stripW} y1={yCenter} x2={stripX + stripW + 30} y2={yCenter} stroke="var(--slab-axis)" strokeWidth="1" strokeDasharray="2 2" />
              <circle cx={stripX + stripW + 30} cy={yCenter} r="3.5" fill={band.color} opacity={Math.max(0.25, band.opacity)} />
              <text x={stripX + stripW + 40} y={yCenter - 2} fill="var(--slab-text)" fontSize="12" fontWeight="600">
                {band.name}
                <tspan fill="var(--slab-muted)" fontSize="11" fontWeight="400"> · R_f={band.rf.toFixed(2)}</tspan>
              </text>
              <text x={stripX + stripW + 40} y={yCenter + 13} fill="var(--slab-muted)" fontSize="10">
                宽 {(band.width * 100).toFixed(0)}% · 显色 {(band.opacity * 100).toFixed(0)}%（{band.note}）
              </text>
            </g>
          )
        })}

        {submerged && (
          <text x="211" y="254" textAnchor="middle" fill="#0f766e" fontSize="10.5" fontWeight="600">
            色素溶解扩散到层析液中
          </text>
        )}
      </svg>
    )
  }

  // Plasmolysis SVG layout calculations
  const renderPlasmolysisSvg = () => {
    const W = 540
    const H = 250
    const cwX = 90
    const cwY = 30
    const cwW = 260
    const cwH = 186
    const cx = cwX + cwW / 2
    const cy = cwY + cwH / 2
    const scale = Math.max(0.32, Math.min(1, plasmo.vacuoleRatio))
    const isDead = conc > 0.5

    // Protoplast shrinks more noticeably from corners as vacuole shrinks
    const pScale = 0.42 + 0.58 * scale
    const pW = (cwW - 14) * pScale
    const pH = (cwH - 14) * pScale
    const pX = cx - pW / 2
    const pY = cy - pH / 2
    const pRx = 14 + (1 - scale) * 44

    // Central purple vacuole
    const vW = Math.max(46, pW * (0.64 + 0.24 * scale))
    const vH = Math.max(36, pH * (0.62 + 0.24 * scale))
    const vX = cx - vW / 2
    const vY = cy - vH / 2
    const vRx = 10 + (1 - scale) * 32

    // Chloroplasts distributed along the cytoplasmic rim
    const chloroAngles = [0.25, 0.9, 1.55, 2.25, 2.95, 3.65, 4.35, 5.1, 5.75]
    const gapColor = solution === 'sucrose' ? 'rgba(56, 189, 248, 0.18)' : 'rgba(234, 179, 8, 0.18)'

    return (
      <svg viewBox={`0 0 ${W} ${H}`} aria-label="植物细胞质壁分离与复原示意图">
        {/* Outer solution gap filled inside rigid cell wall */}
        <rect x={cwX} y={cwY} width={cwW} height={cwH} rx="18" fill={isDead ? 'rgba(239, 68, 68, 0.16)' : gapColor} stroke="#15803d" strokeWidth="7" />

        {/* Protoplast (cytoplasm + membrane) */}
        <rect
          x={pX}
          y={pY}
          width={pW}
          height={pH}
          rx={pRx}
          fill={isDead ? '#cbd5e1' : '#dcfce7'}
          stroke={isDead ? '#dc2626' : '#16a34a'}
          strokeWidth="2.5"
          strokeDasharray={isDead ? '6 4' : undefined}
        />

        {/* Purple central vacuole */}
        <rect
          x={vX}
          y={vY}
          width={vW}
          height={vH}
          rx={vRx}
          fill="#9333ea"
          opacity={isDead ? 0.35 : Math.min(0.95, 0.62 + (1 - scale) * 0.45)}
          stroke="#6b21a8"
          strokeWidth="1.5"
        />
        <text x={cx} y={cy + 4} textAnchor="middle" fill="#f8fafc" fontSize="12" fontWeight="600">
          中央液泡 {(plasmo.vacuoleRatio * 100).toFixed(0)}%
        </text>

        {/* Chloroplasts along cytoplasm rim */}
        {chloroAngles.map((a, idx) => {
          const rx = (pW / 2) * 0.86
          const ry = (pH / 2) * 0.84
          return (
            <ellipse
              key={idx}
              cx={cx + Math.cos(a) * rx}
              cy={cy + Math.sin(a) * ry}
              rx="6"
              ry="3.6"
              fill={isDead ? '#64748b' : '#15803d'}
              opacity="0.82"
            />
          )
        })}

        {/* Status badge on the right */}
        <rect x="372" y="34" width="150" height="178" rx="12" fill="var(--slab-bg-2)" stroke="var(--slab-border)" strokeWidth="1.2" />
        <text x="447" y="58" textAnchor="middle" fill="var(--slab-text)" fontSize="12" fontWeight="600">当前状态图例</text>
        <text x="386" y="84" fill="#15803d" fontSize="11">■ 刚性细胞壁（不变形）</text>
        <text x="386" y="106" fill={isDead ? '#dc2626' : '#16a34a'} fontSize="11">
          {isDead ? '┄ 原生质层已失活' : '■ 原生质层（半透膜）'}
        </text>
        <text x="386" y="128" fill="#a855f7" fontSize="11">■ 紫色液泡（动态缩放）</text>
        <text x="386" y="150" fill={solution === 'sucrose' ? '#38bdf8' : '#eab308'} fontSize="11">
          ■ 外界：{solution === 'sucrose' ? '蔗糖溶液' : 'KNO₃ 溶液'}
        </text>
        <line x1="386" y1="164" x2="508" y2="164" stroke="var(--slab-border)" strokeWidth="1" />
        <text x="447" y="184" textAnchor="middle" fill={plasmo.recovered ? 'var(--slab-ok)' : isDead ? 'var(--slab-bad)' : 'var(--slab-accent)'} fontSize="11.5" fontWeight="600">
          {plasmo.recovered ? '已自动复原' : isDead ? '不可复原' : scale < 0.7 ? '已质壁分离' : '接近正常/膨胀'}
        </text>
        <text x="447" y="201" textAnchor="middle" fill="var(--slab-muted)" fontSize="10">
          t = {tMin.toFixed(1)} min · {conc.toFixed(2)} g/mL
        </text>

        <text x={cx} y={H - 12} textAnchor="middle" fill="var(--slab-muted)" fontSize="11">
          {scale < 0.78 && !isDead ? '壁膜间隙充满外界溶液（细胞壁具全透性）' : isDead ? '细胞过度失水死亡，质壁无法复原' : '原生质层紧贴细胞壁'}
        </text>
      </svg>
    )
  }

  return (
    <div className="slab">
      <div className="slab-head">
        <strong>显微放大 · 色素层析 · 质壁分离综合实验室</strong>
        <small>高中生物三大核心实验可视化模拟</small>
      </div>

      <PredictBar key={subMode} {...predictConfig} />

      <div className="slab-presets">
        {SUB_MODES.map(m => (
          <button key={m.id} type="button" className="slab-chip" aria-pressed={subMode === m.id} onClick={() => setSubMode(m.id)}>
            {m.label}
          </button>
        ))}
      </div>

      {subMode === 'microscope' && (
        <>
          <div className="slab-actions">
            {([5, 10, 15] as const).map(v => (
              <button key={'ep' + v} type="button" className={'slab-btn' + (eyepiece === v ? ' primary' : '')} onClick={() => setEyepiece(v)}>
                目镜 {v}×
              </button>
            ))}
            {([10, 40] as const).map(v => (
              <button key={'ob' + v} type="button" className={'slab-btn' + (objective === v ? ' primary' : '')} onClick={() => setObjective(v)}>
                物镜 {v}×
              </button>
            ))}
          </div>

          <div className="slab-canvas">{renderMicroscopeSvg()}</div>

          <div className="slab-metrics">
            <div className="slab-metric">总放大倍数<strong>{micro.totalMag}×</strong></div>
            <div className="slab-metric">相对 100× 倍数比<strong>{micro.ratioTo100.toFixed(1)}×</strong></div>
            <div className="slab-metric">一行细胞数<strong>{micro.lineCount} 个</strong></div>
            <div className="slab-metric">视野面积细胞数<strong>{micro.areaCount} 个</strong></div>
            <div className="slab-metric">视野亮度<strong>{micro.brightness}</strong></div>
          </div>

          <div className="slab-formula">
            <Formula value={`N_{\\text{行}}=\\frac{16}{k}=${micro.lineCount},\\qquad N_{\\text{面积}}=\\frac{64}{k^2}=${micro.areaCount},\\qquad k=\\frac{${micro.totalMag}}{100}=${micro.ratioTo100}`} />
          </div>
          <p className="slab-note">{micro.shiftTip}。</p>
        </>
      )}

      {subMode === 'chromatography' && (
        <>
          <div className="slab-actions">
            {CHROMA_CONDS.map(c => (
              <button key={c.id} type="button" className={'slab-btn' + (chromaCond === c.id ? ' primary' : '')} onClick={() => setChromaCond(c.id)}>
                {c.label}
              </button>
            ))}
          </div>

          <div className="slab-canvas">{renderChromatographySvg()}</div>

          <div className="slab-metrics">
            {chroma.bands.map(b => (
              <div key={b.id} className="slab-metric">
                {b.name} (R_f={b.rf.toFixed(2)})
                <strong style={{ color: b.color, opacity: Math.max(0.4, b.opacity) }}>
                  宽 {(b.width * 100).toFixed(0)}% · 显色 {(b.opacity * 100).toFixed(0)}%
                </strong>
              </div>
            ))}
          </div>

          <div className="slab-formula">
            <Formula value="R_f = \frac{\text{色素带迁移距离}}{\text{层析液前沿距离}},\qquad \text{溶解度：胡萝卜素} > \text{叶黄素} > \text{叶绿素 a} > \text{叶绿素 b}" />
          </div>
          <p className="slab-note">{chroma.summary}</p>
        </>
      )}

      {subMode === 'plasmolysis' && (
        <>
          <div className="slab-actions">
            <button type="button" className={'slab-btn' + (solution === 'sucrose' ? ' primary' : '')} onClick={() => setSolution('sucrose')}>
              蔗糖溶液（不进入细胞）
            </button>
            <button type="button" className={'slab-btn' + (solution === 'kno3' ? ' primary' : '')} onClick={() => setSolution('kno3')}>
              KNO₃ 溶液（可自动复原）
            </button>
            <button type="button" className="slab-btn" onClick={() => { setSolution('sucrose'); setConc(0.05); setTMin(8) }}>
              清水 (0.05)
            </button>
            <button type="button" className="slab-btn" onClick={() => { setSolution('sucrose'); setConc(0.15); setTMin(8) }}>
              等渗 (0.15)
            </button>
            <button type="button" className="slab-btn" onClick={() => { setSolution('kno3'); setConc(0.3); setTMin(14) }}>
              KNO₃ 复原 (14m)
            </button>
            <button type="button" className="slab-btn" onClick={() => { setSolution('sucrose'); setConc(0.6); setTMin(8) }}>
              过浓失活 (0.60)
            </button>
          </div>

          <div className="slab-controls">
            <label className="slab-ctrl">
              <span className="slab-ctrl-row">
                <span>外界溶液浓度</span>
                <b>{conc.toFixed(2)} g/mL</b>
              </span>
              <input type="range" min="0.05" max="0.65" step="0.01" value={conc} onChange={e => setConc(Number(e.target.value))} />
            </label>
            <label className="slab-ctrl">
              <span className="slab-ctrl-row">
                <span>处理时间 t</span>
                <b>{tMin.toFixed(1)} min</b>
              </span>
              <input type="range" min="0" max="18" step="0.5" value={tMin} onChange={e => setTMin(Number(e.target.value))} />
            </label>
          </div>

          <div className="slab-canvas">{renderPlasmolysisSvg()}</div>

          <div className="slab-metrics">
            <div className="slab-metric">液泡相对大小<strong>{(plasmo.vacuoleRatio * 100).toFixed(1)}%</strong></div>
            <div className="slab-metric">细胞状态<strong>{plasmo.state}</strong></div>
            <div className="slab-metric">吸水能力<strong>{plasmo.waterAbility}</strong></div>
            <div className="slab-metric">是否自动复原<strong>{plasmo.recovered ? '是（已复原）' : '否'}</strong></div>
          </div>

          <div className="slab-formula">
            <Formula value={`c_{\\text{外}}=${conc.toFixed(2)}\\ \\mathrm{g/mL},\\quad c_{\\text{等渗}}\\approx 0.15\\ \\mathrm{g/mL},\\quad c_{\\text{失活}}>0.50\\ \\mathrm{g/mL}`} />
          </div>
          <p className="slab-note">{plasmo.detail}</p>
        </>
      )}
    </div>
  )
}
