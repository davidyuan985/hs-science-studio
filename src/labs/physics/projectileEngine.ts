export type ProjectileParams = {
  v0: number
  angleDeg: number
  h0: number
  g: number
}

export type ProjectilePoint = {
  t: number
  x: number
  y: number
  vx: number
  vy: number
  speed: number
}

export type ProjectileSummary = {
  flightTime: number
  rangeX: number
  maxHeight: number
  impactSpeed: number
  alphaDeg: number // velocity deflection angle below horizontal at landing
  betaDeg: number // displacement deflection angle below horizontal at landing
  tanAlpha: number
  tanBeta: number
  points: ProjectilePoint[]
}

export function simulateProjectile(p: ProjectileParams, samples = 80): ProjectileSummary {
  const rad = (p.angleDeg * Math.PI) / 180
  const v0x = p.v0 * Math.cos(rad)
  const v0y = p.v0 * Math.sin(rad)
  const g = Math.max(1, p.g)
  // Solve h0 + v0y*t - 0.5*g*t^2 = 0
  const disc = Math.max(0, v0y * v0y + 2 * g * Math.max(0, p.h0))
  const flightTime = (v0y + Math.sqrt(disc)) / g
  const rangeX = v0x * flightTime
  const tApex = v0y > 0 ? v0y / g : 0
  const maxHeight = p.h0 + v0y * tApex - 0.5 * g * tApex * tApex

  const points: ProjectilePoint[] = []
  for (let i = 0; i <= samples; i++) {
    const t = (flightTime * i) / samples
    const x = v0x * t
    const y = Math.max(0, p.h0 + v0y * t - 0.5 * g * t * t)
    const vx = v0x
    const vy = v0y - g * t
    points.push({ t, x, y, vx, vy, speed: Math.hypot(vx, vy) })
  }

  const vxEnd = v0x
  const vyEnd = v0y - g * flightTime
  const impactSpeed = Math.hypot(vxEnd, vyEnd)
  const tanAlpha = Math.abs(vxEnd) > 1e-6 ? Math.abs(vyEnd) / vxEnd : Number.POSITIVE_INFINITY
  const tanBeta = rangeX > 1e-6 ? p.h0 / rangeX : Number.POSITIVE_INFINITY
  const alphaDeg = (Math.atan(tanAlpha) * 180) / Math.PI
  const betaDeg = (Math.atan(tanBeta) * 180) / Math.PI

  return { flightTime, rangeX, maxHeight, impactSpeed, alphaDeg, betaDeg, tanAlpha, tanBeta, points }
}
