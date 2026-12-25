export type LorentzMode = 'magnetic-region' | 'velocity-selector'

export type LorentzParams = {
  subMode: LorentzMode
  v0: number // speed (arb. normalized units, e.g. 1..10)
  B: number // magnetic field (0.2..4.0)
  E: number // electric field (0..12) used in velocity selector
  qm: number // charge-to-mass ratio q/m (0.5..3.0)
  width: number // region width d (0.5..4.0)
}

export type LorentzResult = {
  radius: number
  deflectionDeg: number
  exitedRight: boolean
  exitY: number
  flightTime: number
  vSelect: number
  balanceError: number
  points: Array<{ x: number; y: number }>
}

export function simulateLorentz(p: LorentzParams, samples = 90): LorentzResult {
  const qm = Math.max(0.1, p.qm)
  const B = Math.max(0.05, p.B)
  const v0 = Math.max(0.2, p.v0)

  if (p.subMode === 'velocity-selector') {
    const vSelect = p.E / B
    const netA = qm * (p.E - v0 * B) // upward electric, downward magnetic (for q>0)
    const tTotal = p.width / v0
    const points: Array<{ x: number; y: number }> = []
    for (let i = 0; i <= samples; i++) {
      const t = (tTotal * i) / samples
      const x = v0 * t
      const y = 0.5 * netA * t * t
      points.push({ x, y })
    }
    const exitY = 0.5 * netA * tTotal * tTotal
    return {
      radius: Number.POSITIVE_INFINITY,
      deflectionDeg: (Math.atan2(netA * tTotal, v0) * 180) / Math.PI,
      exitedRight: true,
      exitY,
      flightTime: tTotal,
      vSelect,
      balanceError: v0 - vSelect,
      points,
    }
  }

  // Uniform magnetic field B into the page for 0 <= x <= d; particle q>0 enters at (0,0) heading +x
  // Lorentz force q(v x B) initially points +y (upward), center at (0, R)
  const R = v0 / (qm * B)
  const omega = qm * B
  const exitedRight = p.width < R
  const thetaMax = exitedRight ? Math.asin(Math.min(1, p.width / R)) : Math.PI
  const flightTime = thetaMax / omega
  const points: Array<{ x: number; y: number }> = []
  for (let i = 0; i <= samples; i++) {
    const th = (thetaMax * i) / samples
    points.push({ x: R * Math.sin(th), y: R * (1 - Math.cos(th)) })
  }
  const last = points[points.length - 1]
  return {
    radius: R,
    deflectionDeg: (thetaMax * 180) / Math.PI,
    exitedRight,
    exitY: last.y,
    flightTime,
    vSelect: 0,
    balanceError: 0,
    points,
  }
}
