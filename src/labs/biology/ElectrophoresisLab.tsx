import { useEffect, useMemo, useState } from 'react'
import { Formula } from '../../ui'
import type { LabComponentProps } from '../registry'
import { PredictBar } from '../PredictBar'
import {
  bpToMigration,
  buildPedigreeGel,
  buildRestrictionGel,
  type GelLane,
  type GelSubMode,
  type PedigreeModel,
} from './electrophoresisEngine'
import '../lab-shell.css'

const SUB_MODES: Array<{ id: GelSubMode; label: string }> = [
  { id: 'restriction', label: '酶切正反接电泳' },
  { id: 'pedigree-gel', label: '系谱 RFLP 基因诊断' },
]

const PEDIGREE_MODELS: Array<{ id: PedigreeModel; label: string }> = [
  { id: 'ar', label: '常染色体隐性 (AR)' },
  { id: 'ad', label: '常染色体显性 (AD)' },
  { id: 'xr', label: '伴 X 隐性 (XR)' },
]

function parseSubMode(raw: unknown): GelSubMode {
  if (raw === 'restriction' || raw === 'pedigree-gel') return raw
  return 'restriction'
}

type SelectedBand = {
  laneId: string
  laneLabel: string
  bp: number
  migration: number
  note: string
}

export default function ElectrophoresisLab({ lessonId, mode, preset, onSnapshot }: LabComponentProps) {
  const [subMode, setSubMode] = useState<GelSubMode>(() => parseSubMode(preset?.subMode))
  const [includeReverse, setIncludeReverse] = useState(true)
  const [pedigreeModel, setPedigreeModel] = useState<PedigreeModel>('ar')
  const [selectedBand, setSelectedBand] = useState<SelectedBand | null>(null)

  const restriction = useMemo(() => buildRestrictionGel(includeReverse), [includeReverse])
  const pedigree = useMemo(() => buildPedigreeGel(pedigreeModel), [pedigreeModel])

  const activeLanes: GelLane[] = subMode === 'restriction' ? restriction.lanes : pedigree.lanes

  useEffect(() => {
    setSelectedBand(null)
  }, [subMode, includeReverse, pedigreeModel])

  useEffect(() => {
    if (subMode === 'restriction') {
      onSnapshot?.({
        mode,
        lessonId,
        params: { subMode, includeReverse: includeReverse ? 'true' : 'false', laneCount: restriction.lanes.length },
        summary: `琼脂糖凝胶电泳(酶切验证)：${restriction.summary}`,
      })
    } else {
      onSnapshot?.({
        mode,
        lessonId,
        params: { subMode, pedigreeModel, normalBp: pedigree.normalBp },
        summary: `系谱电泳(${pedigree.label})：正常 ${pedigree.normalBp} bp，突变切为 ${pedigree.mutantFragmentsBp.join('+')} bp。`,
      })
    }
  }, [subMode, includeReverse, restriction, pedigreeModel, pedigree, lessonId, mode, onSnapshot])

  const predictConfig =
    subMode === 'restriction'
      ? {
          question: '载体（4000 bp）与目的基因（1000 bp）通过 EcoRI 单酶切连接后，为何还要改用不对称 HindIII 位点切开电泳？',
          options: ['EcoRI 切不开重组质粒', 'EcoRI 对正反接都切出 4000+1000 bp，无法分辨方向', 'HindIII 跑得更快'],
          correctIndex: 1,
          explanation: '只有不对称的 HindIII 位点会产生不同长度组合：正向为 [4000, 1000] bp，反向为 [3400, 1600] bp，从而准确判定插入方向。',
        }
      : {
          question: '某正常基因长度为 1200 bp，突变后新增一个酶切位点变成 700 bp 与 500 bp。若电泳图中同时出现 1200、700、500 三条带，该个体是？',
          options: ['正常纯合子', '突变纯合子', '杂合子（同时含正常与突变基因）'],
          correctIndex: 2,
          explanation: '两条同源染色体（或女性两条 X）中一条为正常 1200 bp、另一条被切开为 700+500 bp，因此杂合子同时呈现 3 条带。',
        }

  const renderGelSvg = () => {
    const W = 560
    const H = 300
    const gelX = 56
    const gelY = 38
    const gelW = 478
    const gelH = 228
    const wellY = gelY + 18
    const trackTop = wellY + 10
    const trackH = gelH - 42
    const laneCount = activeLanes.length
    const laneSpacing = gelW / laneCount

    return (
      <svg viewBox={`0 0 ${W} ${H}`} aria-label="琼脂糖凝胶紫外荧光电泳图">
        <defs>
          <filter id="gel-glow" x="-25%" y="-60%" width="150%" height="220%">
            <feGaussianBlur stdDeviation="2.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Top polarity banner (always high contrast in both light and dark themes) */}
        <text x={gelX} y="24" fill="var(--slab-text)" fontSize="12" fontWeight="600">
          琼脂糖凝胶紫外荧光成像（点击或悬停任意条带查看精确 bp）
        </text>
        <text x={gelX + gelW} y="24" textAnchor="end" fill="var(--slab-muted)" fontSize="11">
          短片段迁移快 ↓
        </text>

        {/* Left polarity & migration arrow */}
        <text x="26" y={wellY + 4} textAnchor="middle" fill="var(--slab-bad)" fontSize="14" fontWeight="700">−</text>
        <line x1="26" y1={wellY + 14} x2="26" y2={gelY + gelH - 22} stroke="var(--slab-accent)" strokeWidth="2" />
        <polygon points={`21,${gelY + gelH - 24} 31,${gelY + gelH - 24} 26,${gelY + gelH - 14}`} fill="var(--slab-accent)" />
        <text x="26" y={gelY + gelH} textAnchor="middle" fill="var(--slab-ok)" fontSize="14" fontWeight="700">+</text>

        {/* Intentionally dark UV transilluminator gel body */}
        <rect x={gelX} y={gelY} width={gelW} height={gelH} rx="10" fill="#0b1120" stroke="#334155" strokeWidth="2" />

        {/* Subtle reference scale lines from Marker */}
        {[5000, 3500, 2000, 1500, 1000, 500].map(bp => {
          const y = trackTop + bpToMigration(bp) * trackH
          return (
            <g key={'grid' + bp}>
              <line x1={gelX + 4} y1={y} x2={gelX + gelW - 4} y2={y} stroke="#1e293b" strokeWidth="1" strokeDasharray="3 4" />
              <text x={gelX + 6} y={y - 3} fill="#64748b" fontSize="9">{bp}</text>
            </g>
          )
        })}

        {/* Lanes, loading wells, and fluorescent DNA bands */}
        {activeLanes.map((lane, idx) => {
          const cx = gelX + laneSpacing * (idx + 0.5)
          const bandW = Math.min(54, laneSpacing * 0.68)
          const isMarker = lane.id === 'marker'
          const isReverse = lane.id === 'reverse-hindiii'
          const bandColor = isMarker ? '#94a3b8' : isReverse ? '#fbbf24' : '#2dd4bf'

          return (
            <g key={lane.id}>
              {/* Lane divider */}
              {idx > 0 && (
                <line x1={gelX + laneSpacing * idx} y1={gelY + 8} x2={gelX + laneSpacing * idx} y2={gelY + gelH - 8} stroke="#1e293b" strokeWidth="1" />
              )}

              {/* Loading well */}
              <rect
                x={cx - bandW / 2}
                y={wellY - 6}
                width={bandW}
                height="8"
                rx="2"
                fill="#020617"
                stroke="#475569"
                strokeWidth="1.2"
              />

              {/* Bands */}
              {lane.bandsBp.map(bp => {
                const mig = bpToMigration(bp)
                const y = trackTop + mig * trackH
                const isSelected = selectedBand?.laneId === lane.id && selectedBand?.bp === bp
                const thick = isMarker ? 3.5 : bp >= 3000 ? 5.5 : 4.5
                return (
                  <g
                    key={`${lane.id}-${bp}`}
                    style={{ cursor: 'pointer' }}
                    onMouseEnter={() => setSelectedBand({ laneId: lane.id, laneLabel: lane.label, bp, migration: mig, note: lane.note })}
                    onClick={() => setSelectedBand({ laneId: lane.id, laneLabel: lane.label, bp, migration: mig, note: lane.note })}
                  >
                    {/* Generous invisible hit area for easy touch/click */}
                    <rect x={cx - bandW / 2 - 4} y={y - 9} width={bandW + 8} height="18" fill="transparent" />
                    <rect
                      x={cx - bandW / 2}
                      y={y - thick / 2}
                      width={bandW}
                      height={thick}
                      rx="2"
                      fill={isSelected ? '#f8fafc' : bandColor}
                      opacity={isSelected ? 1 : isMarker ? 0.85 : 0.94}
                      filter={isSelected || !isMarker ? 'url(#gel-glow)' : undefined}
                    />
                    {isSelected && (
                      <rect
                        x={cx - bandW / 2 - 3}
                        y={y - thick / 2 - 3}
                        width={bandW + 6}
                        height={thick + 6}
                        rx="3"
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth="1.5"
                      />
                    )}
                    <text
                      x={cx + bandW / 2 + 4}
                      y={y + 3}
                      fill={isSelected ? '#38bdf8' : '#cbd5e1'}
                      fontSize="9"
                      fontWeight={isSelected ? '700' : '500'}
                    >
                      {isSelected ? `${bp}` : ''}
                    </text>
                  </g>
                )
              })}

              {/* Lane bottom label */}
              <text x={cx} y={gelY + gelH + 18} textAnchor="middle" fill="var(--slab-text)" fontSize="11" fontWeight="600">
                {lane.label}
              </text>
              <text x={cx} y={gelY + gelH + 31} textAnchor="middle" fill="var(--slab-muted)" fontSize="9.5">
                {lane.id === 'marker' ? 'bp 标尺' : `${lane.bandsBp.length} 条带`}
              </text>
            </g>
          )
        })}

        {/* Floating info pill inside dark UV region when a band is active */}
        {selectedBand && (
          <g>
            <rect x={gelX + gelW - 196} y={gelY + 8} width="188" height="24" rx="6" fill="rgba(15, 23, 42, 0.9)" stroke="#38bdf8" strokeWidth="1" />
            <text x={gelX + gelW - 102} y={gelY + 24} textAnchor="middle" fill="#e0f2fe" fontSize="11" fontWeight="600">
              {selectedBand.laneLabel} · {selectedBand.bp} bp（d={selectedBand.migration.toFixed(2)}）
            </text>
          </g>
        )}
      </svg>
    )
  }

  return (
    <div className="slab">
      <div className="slab-head">
        <strong>DNA 琼脂糖凝胶电泳与遗传病 RFLP 诊断实验室</strong>
        <small>半对数迁移率模拟 · 正反接鉴定与系谱基因型判定</small>
      </div>

      <PredictBar key={subMode} {...predictConfig} />

      <div className="slab-presets">
        {SUB_MODES.map(m => (
          <button key={m.id} type="button" className="slab-chip" aria-pressed={subMode === m.id} onClick={() => setSubMode(m.id)}>
            {m.label}
          </button>
        ))}
      </div>

      {subMode === 'restriction' && (
        <>
          <div className="slab-actions">
            <button
              type="button"
              className={'slab-btn' + (includeReverse ? ' primary' : '')}
              onClick={() => setIncludeReverse(v => !v)}
            >
              {includeReverse ? '隐藏反接泳道 (HindIII)' : '显示反接泳道 (HindIII)'}
            </button>
          </div>

          <div className="slab-canvas">{renderGelSvg()}</div>

          <div className="slab-metrics">
            <div className="slab-metric">正接 HindIII<strong>{restriction.forwardBands.join(' + ')} bp</strong></div>
            <div className="slab-metric">反接 HindIII<strong>{restriction.reverseBands.join(' + ')} bp</strong></div>
            <div className="slab-metric">EcoRI 验证<strong>{restriction.ecoRIBands.join(' + ')} bp</strong></div>
            <div className="slab-metric">
              当前选中条带
              <strong>{selectedBand ? `${selectedBand.bp} bp` : '点击任意条带'}</strong>
            </div>
          </div>

          <div className="slab-formula">
            <Formula value="\text{迁移率 } d \propto -\log_{10}(\mathrm{bp}),\quad \text{正接 } [4000,1000]\ \mathrm{bp},\quad \text{反接 } [3400,1600]\ \mathrm{bp}" />
          </div>
          <p className="slab-note">
            {selectedBand ? `${selectedBand.laneLabel}：${selectedBand.note}` : restriction.summary}
          </p>
        </>
      )}

      {subMode === 'pedigree-gel' && (
        <>
          <div className="slab-actions">
            {PEDIGREE_MODELS.map(m => (
              <button
                key={m.id}
                type="button"
                className={'slab-btn' + (pedigreeModel === m.id ? ' primary' : '')}
                onClick={() => setPedigreeModel(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="slab-canvas">{renderGelSvg()}</div>

          <div className="slab-canvas" style={{ padding: 10, overflowX: 'auto' }}>
            <table className="slab-grid-table">
              <thead>
                <tr>
                  <th>泳道 / 个体</th>
                  <th>电泳条带 (bp)</th>
                  <th>判定说明</th>
                </tr>
              </thead>
              <tbody>
                {pedigree.lanes.filter(l => l.id !== 'marker').map(lane => (
                  <tr key={lane.id}>
                    <th>{lane.label}</th>
                    <td>{lane.bandsBp.join(' / ')}</td>
                    <td style={{ textAlign: 'left', color: 'var(--slab-muted)' }}>{lane.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">遗传病模型<strong>{pedigree.label}</strong></div>
            <div className="slab-metric">正常等位基因<strong>{pedigree.normalBp} bp</strong></div>
            <div className="slab-metric">突变酶切片段<strong>{pedigree.mutantFragmentsBp.join(' + ')} bp</strong></div>
            <div className="slab-metric">
              当前选中条带
              <strong>{selectedBand ? `${selectedBand.bp} bp` : '点击任意条带'}</strong>
            </div>
          </div>

          <div className="slab-formula">
            <Formula value="\text{正常：}1200\ \mathrm{bp} \;\xrightarrow{\text{突变新增酶切位点}}\; 700\ \mathrm{bp} + 500\ \mathrm{bp}" />
          </div>
          <p className="slab-note">
            {selectedBand ? `${selectedBand.laneLabel}：${selectedBand.note}` : pedigree.rule}
          </p>
        </>
      )}
    </div>
  )
}
