import { useEffect, useMemo, useState } from 'react'
import { Formula } from '../../ui'
import type { LabComponentProps } from '../registry'
import { PredictBar } from '../PredictBar'
import {
  APPARATUS_EXP_BTNS,
  TG_SAMPLE_BTNS,
  diagnoseApparatus,
  simulateTgCurve,
  type ApparatusConfig,
  type ApparatusExpId,
  type TgSampleId,
} from './apparatusTgEngine'
import '../lab-shell.css'

type SubMode = 'tg-curve' | 'apparatus-chain'

export default function ApparatusTgLab({ lessonId, mode, preset, onSnapshot }: LabComponentProps) {
  const initSub: SubMode = preset?.subMode === 'apparatus-chain' ? 'apparatus-chain' : 'tg-curve'
  const initSample: TgSampleId =
    preset?.sampleId === 'cac2o4-h2o' || preset?.sampleId === 'feso4-7h2o' || preset?.sampleId === 'cuso4-5h2o'
      ? preset.sampleId
      : 'cuso4-5h2o'

  const [subMode, setSubMode] = useState<SubMode>(initSub)
  // TG state
  const [sampleId, setSampleId] = useState<TgSampleId>(initSample)
  const [tempC, setTempC] = useState(200)
  // Apparatus state
  const [expId, setExpId] = useState<ApparatusExpId>('fecl3')
  const [cfg, setCfg] = useState<ApparatusConfig>({
    purifyBeforeDry: true,
    endDryingTube: true,
    antiSuckBack: true,
  })

  const tg = useMemo(() => simulateTgCurve(sampleId, tempC), [sampleId, tempC])
  const diag = useMemo(() => diagnoseApparatus(expId, cfg), [expId, cfg])

  useEffect(() => {
    if (subMode === 'tg-curve') {
      onSnapshot?.({
        mode,
        lessonId,
        params: { subMode, sampleId, tempC, residualPct: tg.residualPct, formula: tg.currentStage.formula },
        summary: `热重分析(${tg.name})：T=${tempC}°C，剩余质量分数=${tg.residualPct.toFixed(1)}%，物相=${tg.currentStage.formula}。`,
      })
    } else {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          subMode,
          expId,
          purifyBeforeDry: cfg.purifyBeforeDry ? 1 : 0,
          endDryingTube: cfg.endDryingTube ? 1 : 0,
          antiSuckBack: cfg.antiSuckBack ? 1 : 0,
          isValid: diag.isValid ? 1 : 0,
          issueCount: diag.issues.length,
        },
        summary: `气体装置链(${expId})：${diag.isValid ? '连接正确' : `存在 ${diag.issues.length} 处错误`}（${diag.issues.join('；') || '无隐患'}）。`,
      })
    }
  }, [subMode, sampleId, tempC, tg, expId, cfg, diag, lessonId, mode, onSnapshot])

  // TG curve SVG geometry
  const W = 520, H = 240, PAD_L = 46, PAD_R = 24, PAD_T = 22, PAD_B = 38
  const plotW = W - PAD_L - PAD_R
  const plotH = H - PAD_T - PAD_B
  const mapX = (t: number) => PAD_L + ((t - 25) / (950 - 25)) * plotW
  const mapY = (p: number) => PAD_T + ((105 - p) / 85) * plotH
  const tgPath = tg.curve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'}${mapX(pt.temp).toFixed(1)},${mapY(pt.pct).toFixed(1)}`)
    .join(' ')

  // Apparatus flow SVG layout
  const nodeCount = diag.nodes.length
  const boxW = nodeCount === 5 ? 84 : 104
  const gap = nodeCount === 5 ? 16 : 24
  const totalFlowW = nodeCount * boxW + (nodeCount - 1) * gap
  const startX = (520 - totalFlowW) / 2

  return (
    <div className="slab">
      <div className="slab-head">
        <strong>热重分析（TG）阶梯曲线与气体实验装置链实验室</strong>
        <small>{subMode === 'tg-curve' ? '剩余质量百分比 = (M剩 / M初) × 100%' : '发生 → 除杂干燥 → 反应/收集 → 尾气'}</small>
      </div>

      <div className="slab-presets" role="tablist" aria-label="子实验切换">
        <button
          type="button"
          className="slab-chip"
          aria-pressed={subMode === 'tg-curve'}
          onClick={() => setSubMode('tg-curve')}
        >
          TG 热重阶梯曲线
        </button>
        <button
          type="button"
          className="slab-chip"
          aria-pressed={subMode === 'apparatus-chain'}
          onClick={() => setSubMode('apparatus-chain')}
        >
          气体装置链排错
        </button>
      </div>

      {subMode === 'tg-curve' ? (
        <>
          <PredictBar
            question="胆矾 CuSO₄·5H₂O（M=250）完全失去结晶水得到无水 CuSO₄ 时，热重曲线上的剩余质量分数约为？"
            options={['85.6%', '64.0%', '32.0%']}
            correctIndex={1}
            explanation="失去 5 个结晶水后剩余摩尔质量为 160，因此剩余质量分数为 160 / 250 × 100% = 64.0%。继续升温至 700°C 以上分解为 CuO 才是 32.0%。"
          />

          <div className="slab-presets">
            {TG_SAMPLE_BTNS.map(b => (
              <button
                key={b.id}
                type="button"
                className="slab-chip"
                aria-pressed={sampleId === b.id}
                onClick={() => setSampleId(b.id)}
              >
                {b.label}
              </button>
            ))}
          </div>

          <div className="slab-canvas">
            <svg viewBox={`0 0 ${W} ${H}`} aria-label="热重分析 TG 阶梯曲线">
              {/* Grid lines */}
              {[20, 40, 60, 80, 100].map(p => (
                <g key={p}>
                  <line
                    x1={PAD_L}
                    y1={mapY(p)}
                    x2={W - PAD_R}
                    y2={mapY(p)}
                    stroke="var(--slab-grid)"
                    strokeWidth="0.9"
                  />
                  <text x={PAD_L - 8} y={mapY(p) + 3.5} textAnchor="end" fill="var(--slab-muted)" fontSize="10">
                    {p}%
                  </text>
                </g>
              ))}
              {[25, 200, 400, 600, 800, 950].map(t => (
                <g key={t}>
                  <line
                    x1={mapX(t)}
                    y1={PAD_T}
                    x2={mapX(t)}
                    y2={H - PAD_B}
                    stroke="var(--slab-grid)"
                    strokeWidth="0.9"
                  />
                  <text x={mapX(t)} y={H - PAD_B + 15} textAnchor="middle" fill="var(--slab-muted)" fontSize="10">
                    {t}
                  </text>
                </g>
              ))}

              {/* Axes */}
              <line x1={PAD_L} y1={PAD_T} x2={PAD_L} y2={H - PAD_B} stroke="var(--slab-axis)" strokeWidth="1.4" />
              <line x1={PAD_L} y1={H - PAD_B} x2={W - PAD_R} y2={H - PAD_B} stroke="var(--slab-axis)" strokeWidth="1.4" />
              <text x={W - PAD_R} y={H - 8} textAnchor="end" fill="var(--slab-muted)" fontSize="11">
                温度 T / °C
              </text>
              <text x={10} y={PAD_T + 8} fill="var(--slab-muted)" fontSize="10.5">
                m%
              </text>

              {/* Stage plateau labels */}
              {tg.stages.map(s => {
                const midT = (s.tempStart + s.tempEnd) * 0.5
                return (
                  <text
                    key={s.formula}
                    x={mapX(midT)}
                    y={mapY(s.residualPct) - 7}
                    textAnchor="middle"
                    fill="var(--slab-muted)"
                    fontSize="9.5"
                  >
                    {s.residualPct.toFixed(1)}%
                  </text>
                )
              })}

              {/* TG curve */}
              <path d={tgPath} fill="none" stroke="var(--slab-curve-a)" strokeWidth="2.6" />

              {/* Current temperature marker */}
              <line
                x1={mapX(tempC)}
                y1={PAD_T}
                x2={mapX(tempC)}
                y2={H - PAD_B}
                stroke="var(--slab-warn)"
                strokeWidth="1.2"
                strokeDasharray="4 3"
              />
              <circle
                cx={mapX(tempC)}
                cy={mapY(tg.residualPct)}
                r="6"
                fill="var(--slab-curve-b)"
                stroke="var(--slab-canvas)"
                strokeWidth="2"
              />
            </svg>
          </div>

          <div className="slab-controls">
            <label className="slab-ctrl">
              <div className="slab-ctrl-row">
                <span>加热温度 T</span>
                <b>{tempC} °C</b>
              </div>
              <input
                type="range"
                min={25}
                max={950}
                step={5}
                value={tempC}
                onChange={e => setTempC(Number(e.target.value))}
              />
            </label>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">剩余质量分数<strong>{tg.residualPct.toFixed(1)}%</strong></div>
            <div className="slab-metric">当前固体物相<strong>{tg.currentStage.formula}</strong></div>
            <div className="slab-metric">本步逸出气体<strong>{tg.currentStage.lostGas}</strong></div>
            <div className="slab-metric">初始摩尔质量<strong>{tg.molarMass} g/mol</strong></div>
          </div>

          <div className="slab-formula">
            <Formula value={`w_{\\text{残}} = \\frac{M_{\\text{残}}}{${tg.molarMass}} \\times 100\\% = ${tg.residualPct.toFixed(1)}\\%`} />
          </div>
          <p className="slab-note"><strong>阶段反应：</strong>{tg.currentStage.equation}</p>
        </>
      ) : (
        <>
          <PredictBar
            question="实验室制备无水 FeCl₃（极易潮解水解）时，除杂与干燥的顺序及末端保护分别是？"
            options={['先干燥再除杂，末端直接通 NaOH', '先除杂再干燥，末端加防潮干燥管', '顺序任意，仅需尾气防倒吸']}
            correctIndex={1}
            explanation="气体通过饱和食盐水除 HCl 后会带入水蒸气，因此必须先除杂再干燥；此外尾气吸收槽的水汽会倒灌入收集管，必须在末端串联碱石灰/CaCl₂ 干燥管防潮。"
          />

          <div className="slab-presets">
            {APPARATUS_EXP_BTNS.map(b => (
              <button
                key={b.id}
                type="button"
                className="slab-chip"
                aria-pressed={expId === b.id}
                onClick={() => setExpId(b.id)}
              >
                {b.label}
              </button>
            ))}
          </div>

          <div className="slab-actions">
            <button
              type="button"
              className={'slab-btn' + (cfg.purifyBeforeDry ? ' primary' : '')}
              onClick={() => setCfg(prev => ({ ...prev, purifyBeforeDry: !prev.purifyBeforeDry }))}
            >
              先除杂后干燥：{cfg.purifyBeforeDry ? '开' : '关'}
            </button>
            <button
              type="button"
              className={'slab-btn' + (cfg.endDryingTube ? ' primary' : '')}
              onClick={() => setCfg(prev => ({ ...prev, endDryingTube: !prev.endDryingTube }))}
            >
              末端防潮干燥管：{cfg.endDryingTube ? '开' : '关'}
            </button>
            <button
              type="button"
              className={'slab-btn' + (cfg.antiSuckBack ? ' primary' : '')}
              onClick={() => setCfg(prev => ({ ...prev, antiSuckBack: !prev.antiSuckBack }))}
            >
              尾气防倒吸：{cfg.antiSuckBack ? '开' : '关'}
            </button>
          </div>

          <div className="slab-canvas">
            <svg viewBox="0 0 520 185" aria-label="气体制备实验装置连接流程图">
              <defs>
                <marker id="app-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--slab-axis)" />
                </marker>
              </defs>

              {diag.nodes.map((node, i) => {
                const x = startX + i * (boxW + gap)
                const y = 52
                const h = 76
                const isOk = node.status === 'ok'
                const stroke = isOk ? 'var(--slab-ok)' : 'var(--slab-bad)'
                const fill = isOk ? 'var(--slab-ok-soft)' : 'rgba(248, 81, 73, 0.14)'

                return (
                  <g key={node.id}>
                    <rect x={x} y={y} width={boxW} height={h} rx="10" fill={fill} stroke={stroke} strokeWidth="2" />
                    <text x={x + boxW / 2} y={y + 30} textAnchor="middle" fill="var(--slab-text)" fontSize="10.5" fontWeight="600">
                      {node.label}
                    </text>
                    <text x={x + boxW / 2} y={y + 52} textAnchor="middle" fill={stroke} fontSize="11" fontWeight="700">
                      {isOk ? '✓ 正常' : '✗ 异常'}
                    </text>
                    {i < diag.nodes.length - 1 && (
                      <line
                        x1={x + boxW + 2}
                        y1={y + h / 2}
                        x2={x + boxW + gap - 4}
                        y2={y + h / 2}
                        stroke="var(--slab-axis)"
                        strokeWidth="1.6"
                        markerEnd="url(#app-arrow)"
                      />
                    )}
                  </g>
                )
              })}

              <text
                x="260"
                y="162"
                textAnchor="middle"
                fill={diag.isValid ? 'var(--slab-ok)' : 'var(--slab-bad)'}
                fontSize="12"
                fontWeight="600"
              >
                {diag.isValid ? '整套装置连接规范，无安全与误差隐患' : `检测到 ${diag.issues.length} 处装置隐患，请查看下方诊断`}
              </text>
            </svg>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">
              总诊断状态
              <strong style={{ color: diag.isValid ? 'var(--slab-ok)' : 'var(--slab-bad)' }}>
                {diag.isValid ? '通过' : '存在隐患'}
              </strong>
            </div>
            <div className="slab-metric">故障节点数<strong>{diag.issues.length}</strong></div>
            <div className="slab-metric">除杂顺序<strong>{cfg.purifyBeforeDry ? '正确' : '颠倒'}</strong></div>
            <div className="slab-metric">防倒吸<strong>{cfg.antiSuckBack ? '已开启' : '缺失'}</strong></div>
          </div>

          <div className="slab-formula">
            <Formula value={`\\text{规范链：发生} \\longrightarrow \\text{饱和食盐水(除HCl)} \\longrightarrow \\text{浓H}_2\\text{SO}_4\\text{(干燥)} \\longrightarrow ${expId === 'fecl3' ? '\\text{反应管} \\longrightarrow \\text{干燥管} \\longrightarrow ' : '\\text{集气瓶} \\longrightarrow '}\\text{NaOH(防倒吸)}`} />
          </div>

          {diag.issues.length > 0 ? (
            <ul className="slab-note" style={{ margin: '8px 0 0', paddingLeft: 18, color: 'var(--slab-bad)' }}>
              {diag.issues.map(issue => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          ) : (
            <p className="slab-note">全部检查项通过：{diag.nodes.map(n => `${n.label}（${n.detail}）`).join('；')}。</p>
          )}
        </>
      )}
    </div>
  )
}
