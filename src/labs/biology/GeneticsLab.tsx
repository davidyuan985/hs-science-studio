import { useEffect, useMemo, useState } from 'react'
import type { LabComponentProps } from '../registry'
import { PredictBar } from '../PredictBar'
import { buildDihybridCross, buildMonoCross, buildXLinkedCross, type CrossPresetId, type EpistasisMode } from './geneticsEngine'
import '../lab-shell.css'

const EPISTASIS_OPTS: Array<{ id: EpistasisMode; label: string }> = [
  { id: 'standard', label: '标准 9:3:3:1' },
  { id: '9-3-4', label: '变式 9:3:4' },
  { id: '9-7', label: '变式 9:7' },
  { id: '12-3-1', label: '变式 12:3:1' },
]

export default function GeneticsLab({ lessonId, mode, preset, onSnapshot }: LabComponentProps) {
  const initKind = (typeof preset?.kind === 'string' ? preset.kind : 'dihybrid') as CrossPresetId
  const [kind, setKind] = useState<CrossPresetId>(initKind)
  const [epistasis, setEpistasis] = useState<EpistasisMode>('standard')
  const [monoP1, setMonoP1] = useState('Aa')
  const [monoP2, setMonoP2] = useState('Aa')
  const [mother, setMother] = useState<'XAXA' | 'XAXa' | 'XaXa'>('XAXa')
  const [father, setFather] = useState<'XAY' | 'XaY'>('XAY')

  const result = useMemo(() => {
    if (kind === 'mono') return buildMonoCross(monoP1, monoP2)
    if (kind === 'x-linked') return buildXLinkedCross(mother, father)
    return buildDihybridCross('AaBb', 'AaBb', epistasis)
  }, [kind, monoP1, monoP2, mother, father, epistasis])

  const ratioStr = Object.entries(result.counts).map(([k, v]) => `${k}: ${v}/${result.total}`).join('，')

  useEffect(() => {
    onSnapshot?.({
      mode,
      lessonId,
      params: { kind, epistasis, mother, father },
      summary: `遗传棋盘(${kind})：${ratioStr}。`,
    })
  }, [kind, epistasis, mother, father, ratioStr, lessonId, mode, onSnapshot])

  return (
    <div className="slab">
      <div className="slab-head">
        <strong>孟德尔自由组合与伴性遗传棋盘实验室</strong>
        <small>Punnett 方格自动统计基因型与表型比例</small>
      </div>

      <PredictBar
        question="伴 X 隐性遗传病中，若母亲患病（XᵃXᵃ）、父亲正常（XᴬY），儿子的患病概率是多少？"
        options={['0%', '50%', '100%']}
        correctIndex={2}
        explanation="儿子的唯一 X 染色体必定来自母亲，因此“母病子必病”（100% 患病）。切到“伴 X 隐性”选择 XᵃXᵃ × XᴬY 核对。"
      />

      <div className="slab-presets">
        <button type="button" className="slab-chip" aria-pressed={kind === 'mono'} onClick={() => setKind('mono')}>单因子杂交</button>
        <button type="button" className="slab-chip" aria-pressed={kind === 'dihybrid'} onClick={() => setKind('dihybrid')}>双因子与 9:3:3:1 变式</button>
        <button type="button" className="slab-chip" aria-pressed={kind === 'x-linked'} onClick={() => setKind('x-linked')}>伴 X 隐性遗传</button>
      </div>

      {kind === 'dihybrid' && (
        <div className="slab-actions">
          {EPISTASIS_OPTS.map(o => (
            <button key={o.id} type="button" className={'slab-btn' + (epistasis === o.id ? ' primary' : '')} onClick={() => setEpistasis(o.id)}>
              {o.label}
            </button>
          ))}
        </div>
      )}

      {kind === 'mono' && (
        <div className="slab-actions">
          {['AA', 'Aa', 'aa'].map(g => (
            <button key={'m1' + g} type="button" className={'slab-btn' + (monoP1 === g ? ' primary' : '')} onClick={() => setMonoP1(g)}>父本 {g}</button>
          ))}
          {['AA', 'Aa', 'aa'].map(g => (
            <button key={'m2' + g} type="button" className={'slab-btn' + (monoP2 === g ? ' primary' : '')} onClick={() => setMonoP2(g)}>母本 {g}</button>
          ))}
        </div>
      )}

      {kind === 'x-linked' && (
        <div className="slab-actions">
          {(['XAXA', 'XAXa', 'XaXa'] as const).map(g => (
            <button key={'xm' + g} type="button" className={'slab-btn' + (mother === g ? ' primary' : '')} onClick={() => setMother(g)}>母本 {g}</button>
          ))}
          {(['XAY', 'XaY'] as const).map(g => (
            <button key={'xf' + g} type="button" className={'slab-btn' + (father === g ? ' primary' : '')} onClick={() => setFather(g)}>父本 {g}</button>
          ))}
        </div>
      )}

      <div className="slab-canvas" style={{ padding: 10, overflowX: 'auto' }}>
        <table className="slab-grid-table">
          <thead>
            <tr>
              <th>配子</th>
              {result.g2.map((g, i) => <th key={g + i}>{g}</th>)}
            </tr>
          </thead>
          <tbody>
            {result.grid.map((row, ri) => (
              <tr key={ri}>
                <th>{result.g1[ri]}</th>
                {row.map((cell, ci) => (
                  <td key={ci} style={{ background: cell.pheno.includes('患病') || cell.pheno.includes('双隐') ? 'var(--slab-warn-soft)' : cell.pheno.includes('双显') || cell.pheno.includes('显性型') ? 'var(--slab-ok-soft)' : 'transparent' }}>
                    <strong>{cell.geno}</strong>
                    <div style={{ fontSize: 11, color: 'var(--slab-muted)' }}>{cell.pheno}</div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="slab-metrics">
        {Object.entries(result.counts).map(([label, cnt]) => (
          <div key={label} className="slab-metric">
            {label}
            <strong>{cnt} / {result.total}</strong>
          </div>
        ))}
      </div>
    </div>
  )
}
