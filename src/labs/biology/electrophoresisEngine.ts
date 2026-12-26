export type GelSubMode = 'restriction' | 'pedigree-gel'

export type PedigreeModel = 'ar' | 'ad' | 'xr'

export interface GelLane {
  id: string
  label: string
  bandsBp: number[]
  note: string
}

export interface RestrictionGelResult {
  lanes: GelLane[]
  forwardBands: number[]
  reverseBands: number[]
  ecoRIBands: number[]
  summary: string
}

export interface PedigreeGelResult {
  model: PedigreeModel
  label: string
  rule: string
  lanes: GelLane[]
  normalBp: number
  mutantFragmentsBp: number[]
}

const MARKER_BANDS = [5000, 3500, 2000, 1500, 1000, 500]

export function bpToMigration(bp: number): number {
  const raw = (Math.log10(6000) - Math.log10(Math.max(100, bp))) / (Math.log10(6000) - Math.log10(300))
  return Math.max(0.06, Math.min(0.94, raw))
}

export function buildRestrictionGel(includeReverse = true): RestrictionGelResult {
  const forwardBands = [4000, 1000]
  const reverseBands = [3400, 1600]
  const ecoRIBands = [4000, 1000]

  const lanes: GelLane[] = [
    {
      id: 'marker',
      label: 'Marker',
      bandsBp: [...MARKER_BANDS],
      note: 'DNA 分子量标准梯带（bp），用于对照估读片段长度。',
    },
    {
      id: 'vector',
      label: '空载体',
      bandsBp: [4000],
      note: '4000 bp 环形质粒经 EcoRI 单酶切线性化后形成单一条带。',
    },
    {
      id: 'insert',
      label: '目的基因',
      bandsBp: [1000],
      note: '1000 bp 目的基因片段（含 EcoRI 黏性末端）。',
    },
    {
      id: 'forward-hindiii',
      label: '正接 HindIII',
      bandsBp: [...forwardBands],
      note: '正向连接：载体 HindIII 位点距 EcoRI 为 800 bp，目的基因前端距 HindIII 为 200 bp → 切出 800+200=1000 bp 与 800+3200=4000 bp。',
    },
  ]

  if (includeReverse !== false) {
    lanes.push({
      id: 'reverse-hindiii',
      label: '反接 HindIII',
      bandsBp: [...reverseBands],
      note: '反向连接：目的基因后端（800 bp）朝向载体 HindIII 位点 → 切出 800+800=1600 bp 与 200+3200=3400 bp。',
    })
  }

  lanes.push({
    id: 'ecori-verify',
    label: 'EcoRI 验证',
    bandsBp: [...ecoRIBands],
    note: 'EcoRI 双切验证只能证明目的基因已插入载体（正反接均为 4000+1000 bp），不能区分连接方向。',
  })

  return {
    lanes,
    forwardBands,
    reverseBands,
    ecoRIBands,
    summary: 'EcoRI 切出 [4000, 1000] bp 仅验证插入；利用不对称 HindIII 位点可区分正接 [4000, 1000] bp 与反接 [3400, 1600] bp。',
  }
}

export function buildPedigreeGel(model: PedigreeModel): PedigreeGelResult {
  const normalBp = 1200
  const mutantFragmentsBp = [700, 500]

  if (model === 'ad') {
    return {
      model,
      label: '常染色体显性（AD）',
      rule: '正常等位基因无酶切位点（1200 bp）；致病显性等位基因突变产生新酶切位点（700 + 500 bp）。携带至少一个致病等位基因（Aa 或 AA）即患病。',
      normalBp,
      mutantFragmentsBp,
      lanes: [
        { id: 'marker', label: 'Marker', bandsBp: [...MARKER_BANDS], note: 'DNA 分子量标准梯带（bp）' },
        { id: 'aa', label: '正常 (aa)', bandsBp: [1200], note: '纯合正常个体：仅 1 条 1200 bp 条带' },
        { id: 'Aa', label: '杂合患者 (Aa)', bandsBp: [1200, 700, 500], note: '杂合患者：同时含正常与致病等位基因，呈 3 条带' },
        { id: 'AA', label: '纯合患者 (AA)', bandsBp: [700, 500], note: '纯合患者：两条染色体均为突变型，仅呈 700 + 500 bp' },
      ],
    }
  }

  if (model === 'xr') {
    return {
      model,
      label: '伴 X 隐性（XR）',
      rule: '致病基因位于 X 染色体。女性有两条 X（杂合 XᴬXᵃ 为正常携带者，呈 3 条带）；男性仅一条 X，正常男性只有 1200 bp，患病男性只有 700 + 500 bp。',
      normalBp,
      mutantFragmentsBp,
      lanes: [
        { id: 'marker', label: 'Marker', bandsBp: [...MARKER_BANDS], note: 'DNA 分子量标准梯带（bp）' },
        { id: 'XAXA', label: '正常女 (XᴬXᴬ)', bandsBp: [1200], note: '正常纯合女性：仅 1200 bp' },
        { id: 'XAXa', label: '携带女 (XᴬXᵃ)', bandsBp: [1200, 700, 500], note: '表型正常携带女性：呈 1200 / 700 / 500 bp 三条带' },
        { id: 'XAY', label: '正常男 (XᴬY)', bandsBp: [1200], note: '正常半合子男性：仅 1200 bp' },
        { id: 'XaY', label: '患病男 (XᵃY)', bandsBp: [700, 500], note: '患病半合子男性：仅含 Xᵃ 切点，呈 700 + 500 bp' },
      ],
    }
  }

  return {
    model: 'ar',
    label: '常染色体隐性（AR）',
    rule: '正常等位基因无酶切位点（1200 bp）；致病隐性等位基因突变产生新酶切位点（700 + 500 bp）。仅纯合突变（aa）患病，杂合子（Aa）为表型正常携带者。',
    normalBp,
    mutantFragmentsBp,
    lanes: [
      { id: 'marker', label: 'Marker', bandsBp: [...MARKER_BANDS], note: 'DNA 分子量标准梯带（bp）' },
      { id: 'AA', label: '正常 (AA)', bandsBp: [1200], note: '正常纯合个体：仅 1 条 1200 bp 条带' },
      { id: 'Aa', label: '携带者 (Aa)', bandsBp: [1200, 700, 500], note: '表型正常携带者：同时含正常与突变基因，呈 3 条带' },
      { id: 'aa', label: '患者 (aa)', bandsBp: [700, 500], note: '纯合患病个体：无 1200 bp 条带，仅呈 700 + 500 bp' },
    ],
  }
}
