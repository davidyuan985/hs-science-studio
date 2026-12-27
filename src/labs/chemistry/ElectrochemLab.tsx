import { useEffect, useMemo, useState } from 'react'
import { Formula } from '../../ui'
import type { LabComponentProps } from '../registry'
import { PredictBar } from '../PredictBar'
import {
  simulateBpm,
  simulateElectrolysis,
  simulateGalvanic,
  type ElectrochemSubMode,
  type ElectrolyteId,
} from './electrochemEngine'
import '../lab-shell.css'

const SUB_MODES: Array<{ id: ElectrochemSubMode; label: string }> = [
  { id: 'galvanic', label: '铜锌盐桥原电池' },
  { id: 'electrolysis', label: '惰性电极电解池' },
  { id: 'bpm', label: '双极膜三室电解' },
]

const ELECTROLYTES: Array<{ id: ElectrolyteId; shortLabel: string }> = [
  { id: 'nacl', shortLabel: '饱和 NaCl' },
  { id: 'cuso4', shortLabel: 'CuSO₄' },
  { id: 'h2so4', shortLabel: '稀 H₂SO₄' },
  { id: 'cucl2', shortLabel: 'CuCl₂' },
]

function parseSubMode(raw: unknown): ElectrochemSubMode {
  if (raw === 'electrolysis' || raw === 'bpm' || raw === 'galvanic') return raw
  return 'galvanic'
}

export default function ElectrochemLab({ lessonId, mode, preset, onSnapshot }: LabComponentProps) {
  const [subMode, setSubMode] = useState<ElectrochemSubMode>(() => parseSubMode(preset?.subMode))
  const [molE, setMolE] = useState<number>(0.5)
  const [electrolyte, setElectrolyte] = useState<ElectrolyteId>('nacl')
  const [reversePolarity, setReversePolarity] = useState<boolean>(false)

  const galvanic = useMemo(() => simulateGalvanic({ molE }), [molE])
  const elec = useMemo(() => simulateElectrolysis({ electrolyte, molE }), [electrolyte, molE])
  const bpm = useMemo(() => simulateBpm({ reversePolarity }), [reversePolarity])

  useEffect(() => {
    if (subMode === 'galvanic') {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          subMode,
          molE: Number(molE.toFixed(2)),
          znLossG: Number(galvanic.znLossG.toFixed(2)),
          cuGainG: Number(galvanic.cuGainG.toFixed(2)),
        },
        summary: `铜锌原电池转移 ${molE.toFixed(1)} mol e⁻：Zn 减轻 ${galvanic.znLossG.toFixed(2)} g，Cu 增重 ${galvanic.cuGainG.toFixed(2)} g，K⁺→CuSO₄ 室，Cl⁻→ZnSO₄ 室。`,
      })
    } else if (subMode === 'electrolysis') {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          subMode,
          electrolyte,
          molE: Number(molE.toFixed(2)),
          gasVolL: Number(elec.gasVolL.toFixed(2)),
          phTrend: elec.phTrend,
        },
        summary: `电解 ${elec.label}（${molE.toFixed(1)} mol e⁻）：阴极=${elec.cathodeProd}，阳极=${elec.anodeProd}，标况气体=${elec.gasVolL.toFixed(2)} L，复原加 ${elec.restoreWith}。`,
      })
    } else {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          subMode,
          polarity: bpm.isReversed ? 'reversed' : 'normal',
        },
        summary: `双极膜三室电解 Na₂SO₄（${bpm.isReversed ? '极性反接' : '正常极性'}）：${bpm.acidChamber}；${bpm.baseChamber}。`,
      })
    }
  }, [subMode, molE, electrolyte, galvanic, elec, bpm, lessonId, mode, onSnapshot])

  const hasCathodeGas = electrolyte === 'nacl' || electrolyte === 'h2so4'
  const hasCathodeCu = electrolyte === 'cuso4' || electrolyte === 'cucl2'
  const hasAnodeGas = true

  return (
    <div className="slab">
      <div className="slab-head">
        <strong>电化学综合实验室（原电池 · 电解池 · 双极膜）</strong>
        <small>跟踪电子方向、离子迁移与定量守恒</small>
      </div>

      <PredictBar
        question="在铜锌盐桥（KCl）原电池工作时，盐桥中的 K⁺ 和 Cl⁻ 分别移向哪一侧烧杯？"
        options={[
          'K⁺ → ZnSO₄(负极室)，Cl⁻ → CuSO₄(正极室)',
          'K⁺ → CuSO₄(正极室)，Cl⁻ → ZnSO₄(负极室)',
          '离子不通过盐桥，仅电子穿过盐桥',
        ]}
        correctIndex={1}
        explanation="电子只走外电路导线（Zn→Cu），绝不进溶液。内电路中阳离子 K⁺ 移向正极室（CuSO₄）补充电荷，阴离子 Cl⁻ 移向负极室（ZnSO₄）中和生成的 Zn²⁺。"
      />

      <div className="slab-presets" role="group" aria-label="电化学实验模式">
        {SUB_MODES.map(m => (
          <button
            key={m.id}
            type="button"
            className="slab-chip"
            aria-pressed={subMode === m.id}
            onClick={() => setSubMode(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>

      {subMode === 'galvanic' && (
        <>
          <div className="slab-controls">
            <label className="slab-ctrl">
              <div className="slab-ctrl-row">
                <span>外电路转移电子数 n(e⁻)</span>
                <b>{molE.toFixed(1)} mol</b>
              </div>
              <input
                type="range"
                min={0.1}
                max={2.0}
                step={0.1}
                value={molE}
                onChange={e => setMolE(Number(e.target.value))}
              />
            </label>
          </div>

          <div className="slab-canvas">
            <svg viewBox="0 0 540 245" aria-label="铜锌盐桥原电池示意图">
              <defs>
                <marker id="ec-arrow-a" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                  <path d="M0,1 L7,4 L0,7 Z" fill="var(--slab-curve-a)" />
                </marker>
                <marker id="ec-arrow-b" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                  <path d="M0,1 L7,4 L0,7 Z" fill="var(--slab-curve-b)" />
                </marker>
                <marker id="ec-arrow-ok" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                  <path d="M0,1 L7,4 L0,7 Z" fill="var(--slab-ok)" />
                </marker>
              </defs>

              {/* External wire */}
              <path d="M120,86 L120,34 L420,34 L420,86" fill="none" stroke="var(--slab-axis)" strokeWidth="2.4" />
              {/* Electron flow arrow */}
              <line x1="168" y1="22" x2="236" y2="22" stroke="var(--slab-curve-a)" strokeWidth="2.2" markerEnd="url(#ec-arrow-a)" />
              <line x1="306" y1="22" x2="374" y2="22" stroke="var(--slab-curve-a)" strokeWidth="2.2" markerEnd="url(#ec-arrow-a)" />
              {/* Voltmeter circle */}
              <circle cx="270" cy="34" r="17" fill="var(--slab-bg)" stroke="var(--slab-axis)" strokeWidth="2" />
              <text x="270" y="39" textAnchor="middle" fill="var(--slab-text)" fontSize="13" fontWeight="700">V</text>
              <text x="202" y="15" textAnchor="middle" fill="var(--slab-curve-a)" fontSize="11" fontWeight="600">e⁻</text>
              <text x="340" y="15" textAnchor="middle" fill="var(--slab-curve-a)" fontSize="11" fontWeight="600">e⁻</text>

              {/* Left beaker (ZnSO4) */}
              <rect x="75" y="128" width="130" height="88" rx="4" fill="var(--slab-bg-2)" stroke="none" />
              <path d="M75,108 L75,214 Q75,218 79,218 L201,218 Q205,218 205,214 L205,108" fill="none" stroke="var(--slab-axis)" strokeWidth="2" />
              <text x="140" y="205" textAnchor="middle" fill="var(--slab-muted)" fontSize="12">ZnSO₄ 溶液</text>

              {/* Right beaker (CuSO4) */}
              <rect x="335" y="128" width="130" height="88" rx="4" fill="var(--slab-accent-soft)" stroke="none" />
              <path d="M335,108 L335,214 Q335,218 339,218 L461,218 Q465,218 465,214 L465,108" fill="none" stroke="var(--slab-axis)" strokeWidth="2" />
              <text x="400" y="205" textAnchor="middle" fill="var(--slab-muted)" fontSize="12">CuSO₄ 溶液</text>

              {/* Salt bridge */}
              <path
                d="M178,162 L178,94 Q178,80 192,80 L348,80 Q362,80 362,94 L362,162"
                fill="none"
                stroke="var(--slab-border)"
                strokeWidth="20"
                strokeLinecap="round"
              />
              <path
                d="M178,162 L178,94 Q178,80 192,80 L348,80 Q362,80 362,94 L362,162"
                fill="none"
                stroke="var(--slab-bg)"
                strokeWidth="15"
                strokeLinecap="round"
              />
              <text x="270" y="74" textAnchor="middle" fill="var(--slab-muted)" fontSize="10.5">KCl 盐桥（琼脂）</text>
              {/* Salt bridge ion arrows */}
              <line x1="258" y1="84" x2="196" y2="84" stroke="var(--slab-curve-b)" strokeWidth="2" markerEnd="url(#ec-arrow-b)" />
              <text x="225" y="102" textAnchor="middle" fill="var(--slab-curve-b)" fontSize="11" fontWeight="600">Cl⁻</text>
              <line x1="282" y1="84" x2="344" y2="84" stroke="var(--slab-ok)" strokeWidth="2" markerEnd="url(#ec-arrow-ok)" />
              <text x="315" y="102" textAnchor="middle" fill="var(--slab-ok)" fontSize="11" fontWeight="600">K⁺</text>

              {/* Zn electrode */}
              <rect x="108" y="84" width="24" height="96" rx="2" fill="var(--slab-muted)" stroke="var(--slab-axis)" strokeWidth="1.2" />
              <text x="120" y="140" textAnchor="middle" fill="var(--slab-bg)" fontSize="11" fontWeight="700">Zn</text>
              <text x="92" y="96" textAnchor="end" fill="var(--slab-curve-b)" fontSize="12" fontWeight="700">负极(-)</text>
              <text x="140" y="236" textAnchor="middle" fill="var(--slab-text)" fontSize="11.5">Δm(Zn) = -{galvanic.znLossG.toFixed(2)} g</text>

              {/* Cu electrode */}
              <rect x="408" y="84" width="24" height="96" rx="2" fill="var(--slab-curve-b)" stroke="var(--slab-axis)" strokeWidth="1.2" />
              <text x="420" y="140" textAnchor="middle" fill="var(--slab-bg)" fontSize="11" fontWeight="700">Cu</text>
              <text x="448" y="96" textAnchor="start" fill="var(--slab-ok)" fontSize="12" fontWeight="700">正极(+)</text>
              <text x="400" y="236" textAnchor="middle" fill="var(--slab-text)" fontSize="11.5">Δm(Cu) = +{galvanic.cuGainG.toFixed(2)} g</text>
            </svg>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">负极 Zn 减轻<strong>{galvanic.znLossG.toFixed(2)} g</strong></div>
            <div className="slab-metric">正极 Cu 增重<strong>{galvanic.cuGainG.toFixed(2)} g</strong></div>
            <div className="slab-metric">外电路电子流向<strong>{galvanic.electronDir}</strong></div>
            <div className="slab-metric">盐桥离子迁移<strong>{galvanic.saltBridgeK}</strong></div>
          </div>

          <div className="slab-formula">
            <Formula value={`\\text{总反应：}\\mathrm{Zn+Cu^{2+}=Zn^{2+}+Cu},\\qquad n(e^-)=${molE.toFixed(1)}\\ \\mathrm{mol}`} />
          </div>
          <p className="slab-note">
            负极：{galvanic.anodeEq}（氧化反应）；正极：{galvanic.cathodeEq}（还原反应）；盐桥中 {galvanic.saltBridgeCl}，{galvanic.saltBridgeK}。
          </p>
        </>
      )}

      {subMode === 'electrolysis' && (
        <>
          <div className="slab-presets" role="group" aria-label="选择电解质">
            {ELECTROLYTES.map(el => (
              <button
                key={el.id}
                type="button"
                className="slab-chip"
                aria-pressed={electrolyte === el.id}
                onClick={() => setElectrolyte(el.id)}
              >
                {el.shortLabel}
              </button>
            ))}
          </div>

          <div className="slab-controls">
            <label className="slab-ctrl">
              <div className="slab-ctrl-row">
                <span>转移电子数 n(e⁻)</span>
                <b>{molE.toFixed(1)} mol</b>
              </div>
              <input
                type="range"
                min={0.1}
                max={2.0}
                step={0.1}
                value={molE}
                onChange={e => setMolE(Number(e.target.value))}
              />
            </label>
          </div>

          <div className="slab-canvas">
            <svg viewBox="0 0 540 235" aria-label="惰性电极电解池示意图">
              <defs>
                <marker id="el-arr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                  <path d="M0,1 L7,4 L0,7 Z" fill="var(--slab-curve-a)" />
                </marker>
              </defs>

              {/* DC power source */}
              <path d="M185,96 L185,36 L252,36" fill="none" stroke="var(--slab-axis)" strokeWidth="2.2" />
              <path d="M288,36 L355,36 L355,96" fill="none" stroke="var(--slab-axis)" strokeWidth="2.2" />
              {/* + long plate left, - short plate right */}
              <line x1="258" y1="20" x2="258" y2="52" stroke="var(--slab-axis)" strokeWidth="2.6" />
              <line x1="280" y1="28" x2="280" y2="44" stroke="var(--slab-axis)" strokeWidth="3.6" />
              <text x="242" y="25" textAnchor="middle" fill="var(--slab-curve-b)" fontSize="14" fontWeight="700">+</text>
              <text x="296" y="25" textAnchor="middle" fill="var(--slab-curve-a)" fontSize="14" fontWeight="700">−</text>
              <text x="270" y="64" textAnchor="middle" fill="var(--slab-muted)" fontSize="10.5">直流电源</text>
              {/* Electron arrow from anode up to power source and into cathode */}
              <line x1="185" y1="74" x2="185" y2="48" stroke="var(--slab-curve-a)" strokeWidth="2" markerEnd="url(#el-arr)" />
              <line x1="355" y1="48" x2="355" y2="74" stroke="var(--slab-curve-a)" strokeWidth="2" markerEnd="url(#el-arr)" />
              <text x="166" y="64" textAnchor="end" fill="var(--slab-curve-a)" fontSize="10.5">e⁻ 流出</text>
              <text x="374" y="64" textAnchor="start" fill="var(--slab-curve-a)" fontSize="10.5">e⁻ 流入</text>

              {/* Tank */}
              <rect x="110" y="122" width="320" height="88" rx="4" fill="var(--slab-accent-soft)" />
              <path d="M110,104 L110,206 Q110,210 114,210 L426,210 Q430,210 430,206 L430,104" fill="none" stroke="var(--slab-axis)" strokeWidth="2.2" />
              <text x="270" y="198" textAnchor="middle" fill="var(--slab-text)" fontSize="12" fontWeight="600">{elec.label}</text>

              {/* Anode (left, inert graphite) */}
              <rect x="173" y="96" width="24" height="86" rx="2" fill="var(--slab-text)" />
              <text x="158" y="114" textAnchor="end" fill="var(--slab-curve-b)" fontSize="12" fontWeight="700">阳极(+)</text>
              <text x="158" y="132" textAnchor="end" fill="var(--slab-muted)" fontSize="11">失电子·氧化</text>
              <text x="185" y="227" textAnchor="middle" fill="var(--slab-text)" fontSize="11.5">产物：{elec.anodeProd}</text>
              {hasAnodeGas && (
                <g fill="var(--slab-bg)" stroke="var(--slab-curve-b)" strokeWidth="1.4">
                  <circle cx="204" cy="162" r="4" />
                  <circle cx="211" cy="144" r="3.5" />
                  <circle cx="203" cy="128" r="4.2" />
                  <circle cx="214" cy="116" r="3" />
                </g>
              )}

              {/* Cathode (right, inert graphite) */}
              <rect x="343" y="96" width="24" height="86" rx="2" fill="var(--slab-text)" />
              <text x="382" y="114" textAnchor="start" fill="var(--slab-curve-a)" fontSize="12" fontWeight="700">阴极(−)</text>
              <text x="382" y="132" textAnchor="start" fill="var(--slab-muted)" fontSize="11">得电子·还原</text>
              <text x="355" y="227" textAnchor="middle" fill="var(--slab-text)" fontSize="11.5">产物：{elec.cathodeProd}</text>
              {hasCathodeGas && (
                <g fill="var(--slab-bg)" stroke="var(--slab-curve-a)" strokeWidth="1.4">
                  <circle cx="336" cy="164" r="4" />
                  <circle cx="329" cy="146" r="3.5" />
                  <circle cx="337" cy="130" r="4.2" />
                  <circle cx="326" cy="116" r="3" />
                </g>
              )}
              {hasCathodeCu && (
                <g>
                  <rect x="339" y="122" width="32" height="60" rx="2" fill="var(--slab-curve-b)" opacity="0.88" />
                  <text x="355" y="156" textAnchor="middle" fill="var(--slab-bg)" fontSize="10.5" fontWeight="700">Cu 析出</text>
                </g>
              )}
            </svg>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">标况总气体体积<strong>{elec.gasVolL.toFixed(2)} L</strong></div>
            <div className="slab-metric">溶液 pH 趋势<strong>{elec.phTrend === 'up' ? '升高 ↑' : elec.phTrend === 'down' ? '降低 ↓' : '基本不变 →'}</strong></div>
            <div className="slab-metric">复原需加入<strong>{elec.restoreWith}</strong></div>
            <div className="slab-metric">阴阳极产物<strong>{elec.cathodeProd} / {elec.anodeProd}</strong></div>
          </div>

          <p className="slab-note">
            阴极反应：{elec.cathodeEq}；阳极反应：{elec.anodeEq}。{elec.phText}。“出什么补什么”原则：电解后只需向溶液补充 <b>{elec.restoreWith}</b> 即可恢复原浓度与成分。
          </p>
        </>
      )}

      {subMode === 'bpm' && (
        <>
          <div className="slab-actions">
            <button
              type="button"
              className={'slab-btn' + (!bpm.isReversed ? ' primary' : '')}
              onClick={() => setReversePolarity(false)}
            >
              正常接法（左阳极+ / 右阴极−）
            </button>
            <button
              type="button"
              className={'slab-btn' + (bpm.isReversed ? ' primary' : '')}
              onClick={() => setReversePolarity(true)}
            >
              极性反接（左阴极− / 右阳极+）
            </button>
          </div>

          <div className="slab-canvas">
            <svg viewBox="0 0 560 235" aria-label="双极膜三室电解 Na2SO4 示意图">
              <defs>
                <marker id="bpm-arr-ok" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto">
                  <path d="M0,1 L6,3.5 L0,6 Z" fill="var(--slab-ok)" />
                </marker>
                <marker id="bpm-arr-a" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto">
                  <path d="M0,1 L6,3.5 L0,6 Z" fill="var(--slab-curve-a)" />
                </marker>
                <marker id="bpm-arr-b" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto">
                  <path d="M0,1 L6,3.5 L0,6 Z" fill="var(--slab-curve-b)" />
                </marker>
              </defs>

              {/* Chamber backgrounds */}
              <rect x="68" y="42" width="110" height="154" rx="4" fill="var(--slab-warn-soft)" stroke="var(--slab-border)" />
              <rect x="192" y="42" width="176" height="154" rx="4" fill="var(--slab-bg-2)" stroke="var(--slab-border)" />
              <rect x="382" y="42" width="110" height="154" rx="4" fill="var(--slab-accent-soft)" stroke="var(--slab-border)" />

              {/* Left & Right Electrodes */}
              <rect x="18" y="42" width="22" height="154" rx="3" fill={bpm.isReversed ? 'var(--slab-curve-a)' : 'var(--slab-curve-b)'} />
              <text x="29" y="114" textAnchor="middle" fill="var(--slab-bg)" fontSize="11" fontWeight="700">{bpm.isReversed ? '阴极' : '阳极'}</text>
              <text x="29" y="132" textAnchor="middle" fill="var(--slab-bg)" fontSize="13" fontWeight="700">{bpm.isReversed ? '−' : '+'}</text>

              <rect x="520" y="42" width="22" height="154" rx="3" fill={bpm.isReversed ? 'var(--slab-curve-b)' : 'var(--slab-curve-a)'} />
              <text x="531" y="114" textAnchor="middle" fill="var(--slab-bg)" fontSize="11" fontWeight="700">{bpm.isReversed ? '阳极' : '阴极'}</text>
              <text x="531" y="132" textAnchor="middle" fill="var(--slab-bg)" fontSize="13" fontWeight="700">{bpm.isReversed ? '+' : '−'}</text>

              {/* Left BPM */}
              <rect x="48" y="36" width="12" height="166" rx="2" fill="var(--slab-text)" />
              <text x="54" y="28" textAnchor="middle" fill="var(--slab-text)" fontSize="10" fontWeight="700">BPM</text>

              {/* AEM (Anion exchange membrane) */}
              <line x1="185" y1="36" x2="185" y2="202" stroke="var(--slab-curve-b)" strokeWidth="4" strokeDasharray="7 4" />
              <text x="185" y="28" textAnchor="middle" fill="var(--slab-curve-b)" fontSize="10" fontWeight="700">阴膜(AEM)</text>

              {/* CEM (Cation exchange membrane) */}
              <line x1="375" y1="36" x2="375" y2="202" stroke="var(--slab-ok)" strokeWidth="4" strokeDasharray="7 4" />
              <text x="375" y="28" textAnchor="middle" fill="var(--slab-ok)" fontSize="10" fontWeight="700">阳膜(CEM)</text>

              {/* Right BPM */}
              <rect x="500" y="36" width="12" height="166" rx="2" fill="var(--slab-text)" />
              <text x="506" y="28" textAnchor="middle" fill="var(--slab-text)" fontSize="10" fontWeight="700">BPM</text>

              {/* Chamber titles */}
              <text x="123" y="62" textAnchor="middle" fill="var(--slab-text)" fontSize="12" fontWeight="700">酸室</text>
              <text x="123" y="182" textAnchor="middle" fill="var(--slab-muted)" fontSize="11">{bpm.isReversed ? '无 H₂SO₄' : '产 H₂SO₄'}</text>

              <text x="280" y="62" textAnchor="middle" fill="var(--slab-text)" fontSize="12" fontWeight="700">原料室（Na₂SO₄）</text>
              <text x="280" y="182" textAnchor="middle" fill="var(--slab-muted)" fontSize="11">H₂O ⇌ H⁺ + OH⁻ 在 BPM 内发生</text>

              <text x="437" y="62" textAnchor="middle" fill="var(--slab-text)" fontSize="12" fontWeight="700">碱室</text>
              <text x="437" y="182" textAnchor="middle" fill="var(--slab-muted)" fontSize="11">{bpm.isReversed ? '无 NaOH' : '产 NaOH'}</text>

              {!bpm.isReversed ? (
                <>
                  {/* H+ right into Acid chamber */}
                  <line x1="60" y1="104" x2="108" y2="104" stroke="var(--slab-ok)" strokeWidth="2.4" markerEnd="url(#bpm-arr-ok)" />
                  <text x="84" y="96" textAnchor="middle" fill="var(--slab-ok)" fontSize="11.5" fontWeight="700">H⁺</text>

                  {/* SO4^2- left through AEM into Acid chamber */}
                  <line x1="238" y1="138" x2="138" y2="138" stroke="var(--slab-curve-b)" strokeWidth="2.4" markerEnd="url(#bpm-arr-b)" />
                  <text x="218" y="130" textAnchor="middle" fill="var(--slab-curve-b)" fontSize="11.5" fontWeight="700">SO₄²⁻</text>

                  {/* Na+ right through CEM into Base chamber */}
                  <line x1="322" y1="104" x2="422" y2="104" stroke="var(--slab-curve-a)" strokeWidth="2.4" markerEnd="url(#bpm-arr-a)" />
                  <text x="344" y="96" textAnchor="middle" fill="var(--slab-curve-a)" fontSize="11.5" fontWeight="700">Na⁺</text>

                  {/* OH- left into Base chamber */}
                  <line x1="500" y1="138" x2="452" y2="138" stroke="var(--slab-curve-b)" strokeWidth="2.4" markerEnd="url(#bpm-arr-b)" />
                  <text x="476" y="130" textAnchor="middle" fill="var(--slab-curve-b)" fontSize="11.5" fontWeight="700">OH⁻</text>
                </>
              ) : (
                <>
                  {/* Blocked signs */}
                  <text x="84" y="114" textAnchor="middle" fill="var(--slab-bad)" fontSize="12" fontWeight="700">× H⁺受阻</text>
                  <text x="185" y="122" textAnchor="middle" fill="var(--slab-bad)" fontSize="11.5" fontWeight="700">× Na⁺被拦</text>
                  <text x="375" y="122" textAnchor="middle" fill="var(--slab-bad)" fontSize="11.5" fontWeight="700">× SO₄²⁻被拦</text>
                  <text x="476" y="114" textAnchor="middle" fill="var(--slab-bad)" fontSize="12" fontWeight="700">× OH⁻受阻</text>
                </>
              )}
              <text x="280" y="220" textAnchor="middle" fill="var(--slab-muted)" fontSize="11">
                {bpm.isReversed
                  ? '反接电场：左阴极(−) 右阳极(+) · 双极膜反向偏置，酸碱不生成'
                  : '正常电场：阳离子(H⁺/Na⁺)向右移向阴极(−) · 阴离子(OH⁻/SO₄²⁻)向左移向阳极(+)'}
              </text>
            </svg>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">H⁺ 迁移方向<strong>{bpm.hDir}</strong></div>
            <div className="slab-metric">OH⁻ 迁移方向<strong>{bpm.ohDir}</strong></div>
            <div className="slab-metric">酸室状态<strong>{bpm.acidChamber}</strong></div>
            <div className="slab-metric">碱室状态<strong>{bpm.baseChamber}</strong></div>
          </div>

          <p className="slab-note">{bpm.note}</p>
        </>
      )}
    </div>
  )
}
