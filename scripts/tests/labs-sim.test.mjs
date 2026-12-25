import test from 'node:test'
import assert from 'node:assert/strict'
import { countZeros, tangentAt } from '../../src/labs/math/derivEngine.ts'
import { SOLID_PRESETS, analyzeSolidPreset } from '../../src/labs/math/solidEngine.ts'
import { simulateProjectile } from '../../src/labs/physics/projectileEngine.ts'
import { simulateLorentz } from '../../src/labs/physics/lorentzEngine.ts'
import { EQ_REACTIONS, simulateEquilibrium } from '../../src/labs/chemistry/equilibriumEngine.ts'
import { buildDihybridCross, buildXLinkedCross } from '../../src/labs/biology/geneticsEngine.ts'

test('derivEngine: e^x - ax zero counts across a<0, a=0, 0<a<e, a=e, a>e', () => {
  assert.equal(countZeros('exp-ax', -1), 1)
  assert.equal(countZeros('exp-ax', 0), 0)
  assert.equal(countZeros('exp-ax', 2), 0)
  assert.equal(countZeros('exp-ax', Math.E), 1)
  assert.equal(countZeros('exp-ax', 4), 2)
  const t = tangentAt('exp-ax', 1, Math.E)
  assert.ok(Math.abs(t.slope) < 1e-6)
  assert.ok(Math.abs(t.y0) < 1e-6)
})

test('solidEngine: cube diagonal AC1 is perpendicular to plane A1BD', () => {
  const cubePlane = SOLID_PRESETS.find(p => p.id === 'cube-plane')
  assert.ok(cubePlane)
  const res = analyzeSolidPreset(cubePlane)
  assert.equal(res.isPerpendicular, true)
  assert.ok(Math.abs(res.thetaDeg - 90) < 1e-4)

  const cubeDiag = SOLID_PRESETS.find(p => p.id === 'cube-diag')
  assert.ok(cubeDiag)
  const r2 = analyzeSolidPreset(cubeDiag)
  assert.ok(Math.abs(r2.dist - 2) < 1e-6)
  assert.ok(Math.abs(r2.sinTheta - 1 / Math.sqrt(3)) < 1e-6)
})

test('projectileEngine: horizontal launch satisfies tan(alpha) = 2 * tan(beta)', () => {
  const sim = simulateProjectile({ v0: 15, angleDeg: 0, h0: 20, g: 10 })
  assert.ok(Math.abs(sim.flightTime - 2) < 1e-6)
  assert.ok(Math.abs(sim.rangeX - 30) < 1e-6)
  assert.ok(Math.abs(sim.tanAlpha - 2 * sim.tanBeta) < 1e-6)
})

test('lorentzEngine: radius R = mv/(qB) and velocity selector straight pass', () => {
  const mag = simulateLorentz({ subMode: 'magnetic-region', v0: 4, B: 2, E: 0, qm: 1, width: 1 })
  assert.ok(Math.abs(mag.radius - 2) < 1e-6)
  assert.equal(mag.exitedRight, true)
  assert.ok(Math.abs(mag.deflectionDeg - 30) < 1e-4)

  const sel = simulateLorentz({ subMode: 'velocity-selector', v0: 3, B: 2, E: 6, qm: 1, width: 2 })
  assert.ok(Math.abs(sel.balanceError) < 1e-6)
  assert.ok(Math.abs(sel.exitY) < 1e-6)
})

test('equilibriumEngine: catalyst does not shift; heating exothermic shifts reverse', () => {
  const nh3 = EQ_REACTIONS.find(r => r.id === 'ammonia')
  assert.ok(nh3)
  const cat = simulateEquilibrium(nh3, 'catalyst')
  assert.equal(cat.shift, 'none')
  assert.equal(cat.kChange, 'unchanged')

  const heat = simulateEquilibrium(nh3, 'heat')
  assert.equal(heat.shift, 'reverse')
  assert.equal(heat.kChange, 'decrease')

  const hi = EQ_REACTIONS.find(r => r.id === 'hi')
  assert.ok(hi)
  const comp = simulateEquilibrium(hi, 'compress')
  assert.equal(comp.shift, 'none')
})

test('geneticsEngine: dihybrid 9:3:3:1, epistasis 9:3:4 / 9:7, X-linked mother affected -> 100% sons', () => {
  const std = buildDihybridCross('AaBb', 'AaBb', 'standard')
  assert.equal(std.counts['A_B_ (双显)'], 9)
  assert.equal(std.counts['A_bb (单显A)'], 3)
  assert.equal(std.counts['aaB_ (单显B)'], 3)
  assert.equal(std.counts['aabb (双隐)'], 1)

  const e934 = buildDihybridCross('AaBb', 'AaBb', '9-3-4')
  assert.equal(e934.counts['显性双型 (A_B_)'], 9)
  assert.equal(e934.counts['单显 A (A_bb)'], 3)
  assert.equal(e934.counts['白/隐性类 (aa__)'], 4)

  const x = buildXLinkedCross('XaXa', 'XAY')
  assert.equal(x.sonAffectedRate, 1)
  assert.equal(x.counts['携带女儿'], 2)
  assert.equal(x.counts['患病儿子'], 2)
})
