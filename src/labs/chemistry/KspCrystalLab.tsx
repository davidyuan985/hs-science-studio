import { useEffect, useMemo, useState } from 'react'
import { Formula } from '../../ui'
import type { LabComponentProps } from '../registry'
import { PredictBar } from '../PredictBar'
import {
  simulateCrystal,
  simulateKsp,
  type CrystalType,
  type KspSaltId,
} from './kspCrystalEngine'
import '../lab-shell.css'

type KspSubMode = 'ksp' | 'crystal'

const SALTS: Array<{ id: KspSaltId; label: string }> = [
  { id: 'agcl', label: 'AgCl' },
  { id: 'ag2cro4', label: 'Ag₂CrO₄' },
  { id: 'agi', label: 'AgI' },
]

const CRYSTALS: Array<{ id: CrystalType; label: string }> = [
  { id: 'fcc', label: '面心立方 (Cu)' },
  { id: 'bcc', label: '体心立方 (α-Fe)' },
  { id: 'nacl', label: '氯化钠型 (NaCl)' },
]

function parseSubMode(raw: unknown): KspSubMode {
  if (raw === 'crystal' || raw === 'ksp') return raw
  return 'ksp'
}

export default function KspCrystalLab({ lessonId, mode, preset, onSnapshot }: LabComponentProps) {
  const [subMode, setSubMode] = useState<KspSubMode>(() => parseSubMode(preset?.subMode))
  const [saltId, setSaltId] = useState<KspSaltId>('agcl')
  const [pM, setPM] = useState<number>(4.5)
  const [pX, setPX] = useState<number>(5.0)
  const [crystalType, setCrystalType] = useState<CrystalType>('fcc')

  const ksp = useMemo(() => simulateKsp({ saltId, pM, pX }), [saltId, pM, pX])
  const crystal = useMemo(() => simulateCrystal({ type: crystalType }), [crystalType])

  useEffect(() => {
    if (subMode === 'ksp') {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          subMode,
          saltId,
          pM: Number(pM.toFixed(1)),
          pX: Number(pX.toFixed(1)),
          state: ksp.state,
        },
        summary: `沉淀溶解平衡(${ksp.name})：pM=${pM.toFixed(1)}，pX=${pX.toFixed(1)}，lg Q=${ksp.logQ.toFixed(2)} vs lg Ksp=${ksp.logKsp.toFixed(2)} → ${ksp.stateText}。`,
      })
    } else {
      onSnapshot?.({
        mode,
        lessonId,
        params: {
          subMode,
          crystalType,
          z: crystal.z,
          coordNum: crystal.coordNum,
        },
        summary: `晶胞投影(${crystal.name})：Z=${crystal.z}，配位数=${crystal.coordNum}，空间利用率=${crystal.packingText}。`,
      })
    }
  }, [subMode, saltId, pM, pX, ksp, crystalType, crystal, lessonId, mode, onSnapshot])

  // pM–pX plot geometry
  const W = 520, H = 250
  const PAD_L = 54, PAD_R = 24, PAD_T = 24, PAD_B = 40
  const pXMax = 16
  const pMMax = 14
  const mapX = (x: number) => PAD_L + (x / pXMax) * (W - PAD_L - PAD_R)
  const mapY = (y: number) => H - PAD_B - (y / pMMax) * (H - PAD_T - PAD_B)

  const clipLine = (pts: Array<{ pX: number; pM: number }>) => {
    const b = pts[0].pM
    const m = pts[1].pM - pts[0].pM
    const raw: Array<{ x: number; y: number }> = [
      { x: 0, y: b },
      { x: pXMax, y: b + m * pXMax },
    ]
    if (m !== 0) {
      raw.push({ x: (pMMax - b) / m, y: pMMax })
      raw.push({ x: (0 - b) / m, y: 0 })
    }
    const eps = 1e-9
    const inside = raw
      .filter(p => p.x >= -eps && p.x <= pXMax + eps && p.y >= -eps && p.y <= pMMax + eps)
      .map(p => ({ x: Math.min(pXMax, Math.max(0, p.x)), y: Math.min(pMMax, Math.max(0, p.y)) }))
      .sort((a, bPt) => a.x - bPt.x)
    const uniq: Array<{ x: number; y: number }> = []
    for (const p of inside) {
      if (!uniq.length || Math.hypot(p.x - uniq[uniq.length - 1].x, p.y - uniq[uniq.length - 1].y) > 1e-6) {
        uniq.push(p)
      }
    }
    return uniq
  }

  const activeLine = clipLine(ksp.linePoints)
  const linePath = activeLine
    .map((pt, i) => `${i === 0 ? 'M' : 'L'}${mapX(pt.x).toFixed(1)},${mapY(pt.y).toFixed(1)}`)
    .join(' ')

  // Precipitate region polygon: small pX / small pM (below-left of equilibrium line)
  const precipPoly = (() => {
    if (activeLine.length < 2) return ''
    const first = activeLine[0]
    const last = activeLine[activeLine.length - 1]
    const corners: Array<[number, number]> = []
    corners.push([mapX(0), mapY(0)])
    if (first.y < pMMax) {
      corners.push([mapX(0), mapY(first.y)])
    } else {
      corners.push([mapX(first.x), mapY(pMMax)])
    }
    for (const pt of activeLine) corners.push([mapX(pt.x), mapY(pt.y)])
    if (last.y > 0) {
      corners.push([mapX(pXMax), mapY(last.y)])
      corners.push([mapX(pXMax), mapY(0)])
    } else {
      corners.push([mapX(last.x), mapY(0)])
    }
    return corners.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  })()

  const pointColor =
    ksp.state === 'precipitate'
      ? 'var(--slab-curve-b)'
      : ksp.state === 'saturated'
        ? 'var(--slab-ok)'
        : 'var(--slab-curve-a)'

  const kspFormula =
    saltId === 'agcl'
      ? '\\mathrm{AgCl(s) \\rightleftharpoons Ag^+ + Cl^-},\\quad K_{sp}=1.8\\times 10^{-10}'
      : saltId === 'ag2cro4'
        ? '\\mathrm{Ag_2CrO_4(s) \\rightleftharpoons 2Ag^+ + CrO_4^{2-}},\\quad K_{sp}=1.1\\times 10^{-12}'
        : '\\mathrm{AgI(s) \\rightleftharpoons Ag^+ + I^-},\\quad K_{sp}=8.5\\times 10^{-17}'

  // Crystal projection geometry

  const crystalFormula =
    crystalType === 'bcc'
      ? 'Z = 8 \\times \\tfrac{1}{8} + 1 = 2'
      : crystalType === 'nacl'
        ? '\\mathrm{Cl^-}: 8\\times\\tfrac{1}{8}+6\\times\\tfrac{1}{2}=4,\\qquad \\mathrm{Na^+}: 12\\times\\tfrac{1}{4}+1=4'
        : 'Z = 8 \\times \\tfrac{1}{8} + 6 \\times \\tfrac{1}{2} = 4'
  const CW = 460, CH = 260
  const CBOX = 176
  const CX0 = 142, CY0 = 42
  const cmapX = (x: number) => CX0 + x * CBOX
  const cmapY = (y: number) => CY0 + (1 - y) * CBOX

  return (
    <div className="slab">
      <div className="slab-head">
        <strong>沉淀溶解平衡与晶胞投影实验室</strong>
        <small>pM–pX 直线判据 · 晶胞 z 分数坐标</small>
      </div>

      <PredictBar
        question="在 pM–pX 坐标图中（pM = −lg c(Ag⁺)，pX = −lg c(X⁻)），点落在溶解平衡线的左下方区域时代表什么状态？"
        options={['过饱和（有沉淀析出）', '恰好饱和', '未饱和（无沉淀）']}
        correctIndex={0}
        explanation="pM、pX 越小意味着离子浓度 c 越大，因此左下方区域满足 Q > Ksp，属于过饱和析出沉淀区；右上方区域 Q < Ksp 为未饱和区。"
      />

      <div className="slab-presets" role="group" aria-label="子实验切换">
        <button
          type="button"
          className="slab-chip"
          aria-pressed={subMode === 'ksp'}
          onClick={() => setSubMode('ksp')}
        >
          沉淀溶解平衡 (pM–pX)
        </button>
        <button
          type="button"
          className="slab-chip"
          aria-pressed={subMode === 'crystal'}
          onClick={() => setSubMode('crystal')}
        >
          晶胞二维投影与计数
        </button>
      </div>

      {subMode === 'ksp' && (
        <>
          <div className="slab-presets" role="group" aria-label="选择难溶盐">
            {SALTS.map(s => (
              <button
                key={s.id}
                type="button"
                className="slab-chip"
                aria-pressed={saltId === s.id}
                onClick={() => setSaltId(s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="slab-controls">
            <label className="slab-ctrl">
              <div className="slab-ctrl-row">
                <span>pM = −lg c(Ag⁺)</span>
                <b>{pM.toFixed(1)}</b>
              </div>
              <input
                type="range"
                min={0}
                max={12}
                step={0.1}
                value={pM}
                onChange={e => setPM(Number(e.target.value))}
              />
            </label>
            <label className="slab-ctrl">
              <div className="slab-ctrl-row">
                <span>pX = −lg c(阴离子)</span>
                <b>{pX.toFixed(1)}</b>
              </div>
              <input
                type="range"
                min={0}
                max={16}
                step={0.1}
                value={pX}
                onChange={e => setPX(Number(e.target.value))}
              />
            </label>
          </div>

          <div className="slab-canvas">
            <svg viewBox={`0 0 ${W} ${H}`} aria-label="pM-pX 沉淀溶解平衡直线图">
              {/* Grid */}
              {[0, 4, 8, 12, 16].map(gx => (
                <g key={'gx' + gx}>
                  <line x1={mapX(gx)} y1={PAD_T} x2={mapX(gx)} y2={H - PAD_B} stroke="var(--slab-grid)" strokeWidth="1" />
                  <text x={mapX(gx)} y={H - PAD_B + 16} textAnchor="middle" fill="var(--slab-muted)" fontSize="11">{gx}</text>
                </g>
              ))}
              {[0, 2, 4, 6, 8, 10, 12, 14].map(gy => (
                <g key={'gy' + gy}>
                  <line x1={PAD_L} y1={mapY(gy)} x2={W - PAD_R} y2={mapY(gy)} stroke="var(--slab-grid)" strokeWidth="1" />
                  <text x={PAD_L - 8} y={mapY(gy) + 4} textAnchor="end" fill="var(--slab-muted)" fontSize="11">{gy}</text>
                </g>
              ))}

              {/* Precipitate shaded region */}
              {precipPoly && <polygon points={precipPoly} fill="var(--slab-warn-soft)" opacity="0.65" />}

              {/* Region labels */}
              <text x={PAD_L + 16} y={H - PAD_B - 14} fill="var(--slab-curve-b)" fontSize="11.5" fontWeight="650">
                过饱和沉淀区 (Q &gt; Ksp)
              </text>
              <text x={W - PAD_R - 14} y={PAD_T + 18} textAnchor="end" fill="var(--slab-curve-a)" fontSize="11.5" fontWeight="650">
                未饱和区 (Q &lt; Ksp)
              </text>

              {/* Axes */}
              <line x1={PAD_L} y1={H - PAD_B} x2={W - PAD_R} y2={H - PAD_B} stroke="var(--slab-axis)" strokeWidth="1.5" />
              <line x1={PAD_L} y1={PAD_T} x2={PAD_L} y2={H - PAD_B} stroke="var(--slab-axis)" strokeWidth="1.5" />
              <text x={(PAD_L + W - PAD_R) / 2} y={H - 8} textAnchor="middle" fill="var(--slab-text)" fontSize="12">
                pX = −lg c(Xⁿ⁻)
              </text>
              <text
                x={16}
                y={(PAD_T + H - PAD_B) / 2}
                textAnchor="middle"
                fill="var(--slab-text)"
                fontSize="12"
                transform={`rotate(-90 16 ${(PAD_T + H - PAD_B) / 2})`}
              >
                pM = −lg c(Ag⁺)
              </text>

              {/* Equilibrium line */}
              {linePath && <path d={linePath} fill="none" stroke="var(--slab-ok)" strokeWidth="2.8" />}

              {/* Current state point */}
              <line x1={mapX(pX)} y1={H - PAD_B} x2={mapX(pX)} y2={mapY(pM)} stroke={pointColor} strokeWidth="1.2" strokeDasharray="4 3" />
              <line x1={PAD_L} y1={mapY(pM)} x2={mapX(pX)} y2={mapY(pM)} stroke={pointColor} strokeWidth="1.2" strokeDasharray="4 3" />
              <circle cx={mapX(pX)} cy={mapY(pM)} r="6.5" fill={pointColor} stroke="var(--slab-bg)" strokeWidth="2" />
              <text
                x={Math.min(mapX(pX) + 10, W - PAD_R - 70)}
                y={Math.max(mapY(pM) - 10, PAD_T + 14)}
                fill="var(--slab-text)"
                fontSize="11.5"
                fontWeight="700"
              >
                ({pX.toFixed(1)}, {pM.toFixed(1)})
              </text>
            </svg>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">当前状态<strong>{ksp.state === 'precipitate' ? '沉淀析出' : ksp.state === 'saturated' ? '恰好饱和' : '未饱和'}</strong></div>
            <div className="slab-metric">lg Q / lg Ksp<strong>{ksp.logQ.toFixed(2)} / {ksp.logKsp.toFixed(2)}</strong></div>
            <div className="slab-metric">AgCl → AgI 转化常数<strong>{(ksp.convToAgIK / 1e6).toFixed(2)}×10⁶</strong></div>
            <div className="slab-metric">当前难溶盐<strong>{ksp.name}</strong></div>
          </div>

          <div className="slab-formula">
            <Formula value={kspFormula} />
          </div>
          <p className="slab-note">
            {ksp.stateText}。注意 2:1 型盐（Ag₂CrO₄）平衡直线斜率为 −1/2（pM = −½lg Ksp − ½pX），而 1:1 型（AgCl/AgI）斜率为 −1，因此不能仅凭 Ksp 大小直接比较不同类型盐的溶解度。
          </p>
        </>
      )}

      {subMode === 'crystal' && (
        <>
          <div className="slab-presets" role="group" aria-label="选择晶胞类型">
            {CRYSTALS.map(c => (
              <button
                key={c.id}
                type="button"
                className="slab-chip"
                aria-pressed={crystalType === c.id}
                onClick={() => setCrystalType(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="slab-canvas">
            <svg viewBox={`0 0 ${CW} ${CH}`} aria-label={`${crystal.name}二维投影图`}>
              {/* Cell outline and half-grid */}
              <rect x={CX0} y={CY0} width={CBOX} height={CBOX} fill="var(--slab-bg-2)" stroke="var(--slab-axis)" strokeWidth="2" />
              <line x1={cmapX(0.5)} y1={CY0} x2={cmapX(0.5)} y2={CY0 + CBOX} stroke="var(--slab-grid)" strokeWidth="1.2" strokeDasharray="4 4" />
              <line x1={CX0} y1={cmapY(0.5)} x2={CX0 + CBOX} y2={cmapY(0.5)} stroke="var(--slab-grid)" strokeWidth="1.2" strokeDasharray="4 4" />

              {/* Atoms */}
              {crystal.atoms.map((a, idx) => {
                const cx = cmapX(a.x)
                const cy = cmapY(a.y)
                const isNaCl = crystalType === 'nacl'
                const r = a.kind === 'main' ? 11.5 : 6.8
                const fill = a.kind === 'main' ? 'var(--slab-curve-a)' : 'var(--slab-curve-b)'
                const labelY = isNaCl
                  ? a.kind === 'main'
                    ? cy - 16
                    : cy + 23
                  : cy - 16
                return (
                  <g key={`${a.kind}-${a.x}-${a.y}-${idx}`}>
                    <circle cx={cx} cy={cy} r={r} fill={fill} stroke="var(--slab-bg)" strokeWidth="1.8" opacity={a.kind === 'sub' ? 0.96 : 0.9} />
                    <text x={cx} y={labelY} textAnchor="middle" fill={fill} fontSize="10.5" fontWeight="700">
                      {a.coordText}
                    </text>
                  </g>
                )
              })}

              {/* Legend */}
              <text x="16" y="22" fill="var(--slab-text)" fontSize="12" fontWeight="700">{crystal.name}（俯视 z 投影）</text>
              <circle cx="30" cy={CH - 16} r="6" fill="var(--slab-curve-a)" />
              <text x="42" y={CH - 12} fill="var(--slab-muted)" fontSize="11">
                {crystalType === 'nacl' ? 'Cl⁻（上方标注 z 分数坐标）' : '金属原子（标注 z 分数坐标）'}
              </text>
              {crystalType === 'nacl' && (
                <>
                  <circle cx="245" cy={CH - 16} r="5" fill="var(--slab-curve-b)" />
                  <text x="256" y={CH - 12} fill="var(--slab-muted)" fontSize="11">Na⁺（下方标注 z 分数坐标）</text>
                </>
              )}
            </svg>
          </div>

          <div className="slab-metrics">
            <div className="slab-metric">晶胞数 Z<strong>{crystal.z}</strong></div>
            <div className="slab-metric">配位数 CN<strong>{crystal.coordNum}</strong></div>
            <div className="slab-metric">空间利用率<strong>{crystal.packingText}</strong></div>
            <div className="slab-metric">同类最近邻<strong>{crystal.sameIonNeighbor ?? crystal.coordNum}</strong></div>
          </div>

          <div className="slab-formula">
            <Formula value={crystalFormula} />
          </div>
          <p className="slab-note">
            投影图沿 z 轴俯视，数字表示原子在晶胞内的 z 方向分数坐标（顶底面同时存在时记为 “0, 1”，体心或侧棱中点记为 “1/2”）。
          </p>
        </>
      )}
    </div>
  )
}
