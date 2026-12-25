export type Vec3 = [number, number, number]

export type SolidPresetId = 'cube-diag' | 'cube-plane' | 'prism-angle'

export type SolidPreset = {
  id: SolidPresetId
  label: string
  description: string
  vertices: Record<string, Vec3>
  edges: Array<[string, string]>
  planePts: [string, string, string]
  lineSeg: [string, string]
  queryPoint: string
}

export const SOLID_PRESETS: SolidPreset[] = [
  {
    id: 'cube-diag',
    label: '正方体 · 体对角线与底面',
    description: '正方体 ABCD-A₁B₁C₁D₁（棱长 2），考察直线 A₁C 与底面 ABCD 所成角及点 A₁ 到平面距离。',
    vertices: {
      A: [0, 0, 0],
      B: [2, 0, 0],
      C: [2, 2, 0],
      D: [0, 2, 0],
      A1: [0, 0, 2],
      B1: [2, 0, 2],
      C1: [2, 2, 2],
      D1: [0, 2, 2],
    },
    edges: [
      ['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A'],
      ['A1', 'B1'], ['B1', 'C1'], ['C1', 'D1'], ['D1', 'A1'],
      ['A', 'A1'], ['B', 'B1'], ['C', 'C1'], ['D', 'D1'],
    ],
    planePts: ['A', 'B', 'C'],
    lineSeg: ['A1', 'C'],
    queryPoint: 'A1',
  },
  {
    id: 'cube-plane',
    label: '正方体 · 截面 A₁BD 与 AC₁',
    description: '棱长 2 的正方体，考察体对角线 AC₁ 与截面 A₁BD 的法向量关系（垂直证法经典模型）。',
    vertices: {
      A: [0, 0, 0],
      B: [2, 0, 0],
      C: [2, 2, 0],
      D: [0, 2, 0],
      A1: [0, 0, 2],
      B1: [2, 0, 2],
      C1: [2, 2, 2],
      D1: [0, 2, 2],
    },
    edges: [
      ['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A'],
      ['A1', 'B1'], ['B1', 'C1'], ['C1', 'D1'], ['D1', 'A1'],
      ['A', 'A1'], ['B', 'B1'], ['C', 'C1'], ['D', 'D1'],
    ],
    planePts: ['A1', 'B', 'D'],
    lineSeg: ['A', 'C1'],
    queryPoint: 'C1',
  },
  {
    id: 'prism-angle',
    label: '正方体 · B₁C 与平面 A₁BD',
    description: '棱长 2 的正方体，计算侧面对角线 B₁C 与斜截面 A₁BD 的线面角及点 B₁ 到面距离。',
    vertices: {
      A: [0, 0, 0],
      B: [2, 0, 0],
      C: [2, 2, 0],
      D: [0, 2, 0],
      A1: [0, 0, 2],
      B1: [2, 0, 2],
      C1: [2, 2, 2],
      D1: [0, 2, 2],
    },
    edges: [
      ['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A'],
      ['A1', 'B1'], ['B1', 'C1'], ['C1', 'D1'], ['D1', 'A1'],
      ['A', 'A1'], ['B', 'B1'], ['C', 'C1'], ['D', 'D1'],
    ],
    planePts: ['A1', 'B', 'D'],
    lineSeg: ['B1', 'C'],
    queryPoint: 'B1',
  },
]

export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export const norm = (a: Vec3): number => Math.hypot(a[0], a[1], a[2])

export function analyzeSolidPreset(preset: SolidPreset) {
  const [p0, p1, p2] = preset.planePts.map(k => preset.vertices[k])
  const u = sub(p1, p0)
  const v = sub(p2, p0)
  const n = cross(u, v)
  const nLen = norm(n)

  const [la, lb] = preset.lineSeg.map(k => preset.vertices[k])
  const dir = sub(lb, la)
  const dLen = norm(dir)

  const sinTheta = nLen > 0 && dLen > 0 ? Math.min(1, Math.abs(dot(dir, n)) / (dLen * nLen)) : 0
  const thetaDeg = (Math.asin(sinTheta) * 180) / Math.PI

  const q = preset.vertices[preset.queryPoint]
  const pq = sub(q, p0)
  const dist = nLen > 0 ? Math.abs(dot(pq, n)) / nLen : 0

  return {
    normal: n,
    dir,
    sinTheta,
    thetaDeg,
    dist,
    isPerpendicular: Math.abs(sinTheta - 1) < 1e-6,
  }
}

/** Orthographic projection around cube center (1,1,1) with yaw/pitch in degrees. */
export function projectPoint(p: Vec3, yawDeg: number, pitchDeg: number, scale = 88, cx = 230, cy = 155): { x: number; y: number; depth: number } {
  const yaw = (yawDeg * Math.PI) / 180
  const pitch = (pitchDeg * Math.PI) / 180
  const dx = p[0] - 1
  const dy = p[1] - 1
  const dz = p[2] - 1

  const x1 = dx * Math.cos(yaw) - dy * Math.sin(yaw)
  const y1 = dx * Math.sin(yaw) + dy * Math.cos(yaw)
  const z1 = dz

  const y2 = y1 * Math.cos(pitch) - z1 * Math.sin(pitch)
  const z2 = y1 * Math.sin(pitch) + z1 * Math.cos(pitch)

  return {
    x: cx + x1 * scale,
    y: cy - z2 * scale,
    depth: y2,
  }
}
