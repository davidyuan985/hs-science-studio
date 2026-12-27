import test from 'node:test'
import assert from 'node:assert/strict'
import { countZeros, tangentAt } from '../../src/labs/math/derivEngine.ts'
import { SOLID_PRESETS, analyzeSolidPreset } from '../../src/labs/math/solidEngine.ts'
import { simulateProjectile } from '../../src/labs/physics/projectileEngine.ts'
import { simulateLorentz } from '../../src/labs/physics/lorentzEngine.ts'
import { EQ_REACTIONS, simulateEquilibrium } from '../../src/labs/chemistry/equilibriumEngine.ts'
import { buildDihybridCross, buildXLinkedCross } from '../../src/labs/biology/geneticsEngine.ts'
import { simulateHooke, simulateNewton2, simulatePendulum } from '../../src/labs/physics/mechanicsLabEngine.ts'
import { simulateEmfR, simulateVIMethod } from '../../src/labs/physics/circuitLabEngine.ts'
import { simulateTitration, simulateVolumetric, solveTitrationPH } from '../../src/labs/chemistry/titrationPrepEngine.ts'
import { diagnoseApparatus, simulateTgCurve } from '../../src/labs/chemistry/apparatusTgEngine.ts'
import { simulateChromatography, simulateMicroscope, simulatePlasmolysis } from '../../src/labs/biology/microChromaEngine.ts'
import { bpToMigration, buildPedigreeGel, buildRestrictionGel } from '../../src/labs/biology/electrophoresisEngine.ts'
import { simulateDoubleSlit, simulateRefraction, simulateWave } from '../../src/labs/physics/wavesOpticsEngine.ts'
import { simulateIdealGas, simulateOhmmeter, simulatePhotoelectric } from '../../src/labs/physics/modernMeterEngine.ts'
import { simulateBpm, simulateElectrolysis, simulateGalvanic } from '../../src/labs/chemistry/electrochemEngine.ts'
import { simulateCrystal, simulateKsp } from '../../src/labs/chemistry/kspCrystalEngine.ts'
import { simulateActionPotential, simulateCellDivision } from '../../src/labs/biology/nerveDivisionEngine.ts'
import { simulatePhotosynthesis, simulatePopulation } from '../../src/labs/biology/ecologyMetabEngine.ts'
import { simulateExpLog, simulateNike, simulateQuadInterval, simulateTrigWave } from '../../src/labs/math/funcTrigEngine.ts'
import { REGRESSION_PRESETS, simulateBinomialNormal, simulateMarkov, simulateRegression } from '../../src/labs/math/probStatEngine.ts'
import { simulateComplexProduct, simulateSequence, simulateSets, simulateVector } from '../../src/labs/math/seqVecSetEngine.ts'
import { buildValenceOrbitalBoxes, getPeriodicAnomalies, getPeriodicTrend, simulateVsepr } from '../../src/labs/chemistry/structurePeriodicEngine.ts'
import { calculateUnsaturation, getIsomersByFormula, getReagentInfo, summarizeIsomerNmr } from '../../src/labs/chemistry/organicEngine.ts'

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

test('mechanicsLabEngine: m<<M error grows, Hooke dx=mg/k, pendulum slope eliminates radius bias', () => {
  const nSmall = simulateNewton2({ M: 1.0, m: 0.05, frictionOffset: 'balanced' })
  const nLarge = simulateNewton2({ M: 1.0, m: 0.4, frictionOffset: 'balanced' })
  assert.ok(nLarge.relErrorPct > nSmall.relErrorPct)
  assert.ok(Math.abs(nSmall.aIdeal - (0.05 * 9.8) / 1.0) < 1e-6)
  assert.ok(nSmall.aActual < nSmall.aIdeal)

  const hk = simulateHooke({ k: 49, l0: 12, m: 0.5 })
  assert.ok(Math.abs(hk.F - 4.9) < 1e-6)
  assert.ok(Math.abs(hk.dxCm - 10) < 1e-6)
  assert.ok(Math.abs(hk.totalLenCm - 22) < 1e-6)

  const pend = simulatePendulum({ lCm: 80, dCm: 2.0, forgotRadius: true })
  assert.ok(pend.gByFormula < 9.8)
  assert.ok(Math.abs(pend.gBySlope - 9.8) < 1e-6)
  assert.ok(Math.abs(pend.xInterceptCm - (-1.0)) < 1e-6)
})

test('circuitLabEngine: V-I critical resistance and E-r inner/outer systematic bias', () => {
  const big = simulateVIMethod({ Rx: 1000, RA: 1, RV: 5000 })
  assert.ok(Math.abs(big.rCrit - Math.sqrt(5000)) < 1e-6)
  assert.equal(big.recommended, 'inner')
  assert.ok(big.rInner > 1000 && big.rOuter < 1000)

  const small = simulateVIMethod({ Rx: 10, RA: 1, RV: 5000 })
  assert.equal(small.recommended, 'outer')

  const outer = simulateEmfR({ E: 3.0, r: 2.0, RA: 1.0, RV: 50, mode: 'outer' })
  assert.equal(outer.eBias, 'low')
  assert.equal(outer.rBias, 'low')
  assert.ok(outer.eMeas < 3.0 && outer.rMeas < 2.0)

  const inner = simulateEmfR({ E: 3.0, r: 2.0, RA: 1.0, RV: 50, mode: 'inner' })
  assert.equal(inner.eBias, 'accurate')
  assert.equal(inner.rBias, 'high')
  assert.ok(Math.abs(inner.eMeas - 3.0) < 1e-6 && inner.rMeas > 2.0)
})

test('titrationPrepEngine: equivalence pH, indicator choice, volumetric sight errors', () => {
  const ss = simulateTitration('strong-strong', 20)
  assert.ok(Math.abs(ss.eqPH - 7.0) < 0.05)
  assert.equal(ss.indicator, 'either')

  const wa = simulateTitration('weak-acid', 20)
  assert.ok(wa.eqPH > 8.0)
  assert.equal(wa.indicator, 'phenolphthalein')

  const wb = simulateTitration('weak-base', 20)
  assert.ok(wb.eqPH < 6.0)
  assert.equal(wb.indicator, 'methyl-orange')

  assert.ok(solveTitrationPH('strong-strong', 0) < 1.2)
  assert.ok(solveTitrationPH('strong-strong', 40) > 12.0)

  const down = simulateVolumetric({ V0Ml: 250, c0: 0.5, op: 'look-down' })
  assert.equal(down.bias, 'high')
  assert.ok(down.cActual > 0.5)

  const up = simulateVolumetric({ V0Ml: 250, c0: 0.5, op: 'look-up' })
  assert.equal(up.bias, 'low')
  assert.ok(up.cActual < 0.5)
})

test('apparatusTgEngine: CaC2O4·H2O and CuSO4·5H2O residual ratios and chain faults', () => {
  const ca1 = simulateTgCurve('cac2o4-h2o', 250)
  const ca2 = simulateTgCurve('cac2o4-h2o', 550)
  const ca3 = simulateTgCurve('cac2o4-h2o', 850)
  assert.ok(Math.abs(ca1.residualPct - 87.7) < 0.2)
  assert.ok(Math.abs(ca2.residualPct - 68.5) < 0.2)
  assert.ok(Math.abs(ca3.residualPct - 38.4) < 0.2)

  const cu = simulateTgCurve('cuso4-5h2o', 120)
  assert.ok(Math.abs(cu.residualPct - 85.6) < 0.2)
  const cuFinal = simulateTgCurve('cuso4-5h2o', 800)
  assert.ok(Math.abs(cuFinal.residualPct - 32.0) < 0.2)

  const bad = diagnoseApparatus('fecl3', { purifyBeforeDry: false, endDryingTube: false, antiSuckBack: false })
  assert.equal(bad.isValid, false)
  assert.ok(bad.issues.length >= 3)

  const ok = diagnoseApparatus('fecl3', { purifyBeforeDry: true, endDryingTube: true, antiSuckBack: true })
  assert.equal(ok.isValid, true)
  assert.equal(ok.issues.length, 0)
})

test('microChromaEngine: 400x cell counts, CaCO3 deficiency, KNO3 auto-recovery', () => {
  const m100 = simulateMicroscope({ eyepiece: 10, objective: 10 })
  const m400 = simulateMicroscope({ eyepiece: 10, objective: 40 })
  assert.equal(m400.lineCount, Math.round(m100.lineCount / 4))
  assert.equal(m400.areaCount, Math.round(m100.areaCount / 16))

  const noCa = simulateChromatography('no-caco3')
  const chlA = noCa.bands.find(b => b.id === 'chlA')
  const chlB = noCa.bands.find(b => b.id === 'chlB')
  assert.ok(chlA && chlA.opacity <= 0.4 && chlA.width <= 0.4)
  assert.ok(chlB && chlB.opacity <= 0.4 && chlB.width <= 0.4)

  const early = simulatePlasmolysis({ solution: 'kno3', conc: 0.3, tMin: 3 })
  const late = simulatePlasmolysis({ solution: 'kno3', conc: 0.3, tMin: 15 })
  assert.equal(late.recovered, true)
  assert.ok(late.vacuoleRatio >= 0.82 && early.vacuoleRatio < late.vacuoleRatio)
})

test('electrophoresisEngine: HindIII orientation bands and semi-log migration order', () => {
  const gel = buildRestrictionGel(true)
  assert.deepEqual(gel.forwardBands, [4000, 1000])
  assert.deepEqual(gel.reverseBands, [3400, 1600])
  assert.deepEqual(gel.ecoRIBands, [4000, 1000])
  assert.ok(bpToMigration(1000) > bpToMigration(4000))
  assert.ok(bpToMigration(500) > bpToMigration(1000))

  const ar = buildPedigreeGel('ar')
  assert.equal(ar.normalBp, 1200)
  assert.deepEqual(ar.mutantFragmentsBp, [700, 500])
  assert.ok(ar.lanes.length >= 4)
})

test('wavesOpticsEngine: wave speed, TIR critical angle, double-slit Δx in mm', () => {
  const w = simulateWave({ lambdaM: 4, periodS: 2, dir: 'right', tSec: 0, probeX: 0 })
  assert.equal(w.speed, 2)
  assert.equal(w.probeDir, 'up')

  const tir = simulateRefraction({ n: 1.5, angleDeg: 45 })
  assert.equal(tir.isTIR, true)
  assert.equal(tir.refractDeg, null)
  assert.ok(Math.abs(tir.critDeg - (Math.asin(1 / 1.5) * 180) / Math.PI) < 1e-4)

  const ds = simulateDoubleSlit({ dMm: 0.2, lM: 1.0, lambdaNm: 600 })
  assert.ok(Math.abs(ds.deltaXMm - 3.0) < 1e-6)
  assert.equal(ds.fringes.length, 9)
})

test('modernMeterEngine: ohmmeter zone, photoelectric cutoff & gas P-V', () => {
  const good = simulateOhmmeter({ rangeMult: 10, rxOhm: 150 })
  assert.equal(good.zone, 'good')
  assert.ok(Math.abs(good.deflectFrac - 0.5) < 1e-6)

  const big = simulateOhmmeter({ rangeMult: 10, rxOhm: 2000 })
  assert.equal(big.zone, 'too-big')

  const peNo = simulatePhotoelectric({ metalId: 'w', freq14: 5 })
  assert.equal(peNo.emitted, false)
  assert.equal(peNo.ekMaxEv, 0)

  const peYes = simulatePhotoelectric({ metalId: 'cs', freq14: 8 })
  assert.equal(peYes.emitted, true)
  assert.ok(peYes.ekMaxEv > 1.0 && Math.abs(peYes.ucVolt - peYes.ekMaxEv) < 1e-6)

  const g = simulateIdealGas({ tempK: 400, volL: 10, nMol: 1 })
  assert.ok(Math.abs(g.pKPa - (8.314 * 400) / 10) < 1e-4)
})

test('electrochemEngine: galvanic masses, electrolysis gas volumes, BPM polarity', () => {
  const gal = simulateGalvanic({ molE: 2 })
  assert.equal(gal.znLossG, 65)
  assert.equal(gal.cuGainG, 64)

  assert.ok(Math.abs(simulateElectrolysis({ electrolyte: 'nacl', molE: 1 }).gasVolL - 22.4) < 1e-6)
  assert.ok(Math.abs(simulateElectrolysis({ electrolyte: 'cuso4', molE: 1 }).gasVolL - 5.6) < 1e-6)
  assert.ok(Math.abs(simulateElectrolysis({ electrolyte: 'h2so4', molE: 1 }).gasVolL - 16.8) < 1e-6)
  assert.ok(Math.abs(simulateElectrolysis({ electrolyte: 'cucl2', molE: 1 }).gasVolL - 11.2) < 1e-6)

  const bpmOk = simulateBpm({ reversePolarity: false })
  const bpmRev = simulateBpm({ reversePolarity: true })
  assert.equal(bpmOk.isReversed, false)
  assert.equal(bpmRev.isReversed, true)
})

test('kspCrystalEngine: AgCl/Ag2CrO4/AgI state & crystal FCC/BCC/NaCl metrics', () => {
  const p = simulateKsp({ saltId: 'agcl', pM: 4, pX: 4 })
  assert.equal(p.state, 'precipitate')
  const u = simulateKsp({ saltId: 'agcl', pM: 7, pX: 7 })
  assert.equal(u.state, 'unsaturated')
  const cr = simulateKsp({ saltId: 'ag2cro4', pM: 4, pX: 3 })
  assert.ok(Math.abs(cr.logQ - (-11)) < 1e-6)
  assert.equal(cr.state, 'precipitate')

  assert.equal(simulateCrystal({ type: 'fcc' }).coordNum, 12)
  assert.equal(simulateCrystal({ type: 'bcc' }).coordNum, 8)
  assert.equal(simulateCrystal({ type: 'nacl' }).coordNum, 6)
})

test('nerveDivisionEngine: all-or-none peak invariance & mitosis/meiosis counts', () => {
  const sub = simulateActionPotential({ extNaRatio: 1, stimulusLevel: 'sub' })
  const supra = simulateActionPotential({ extNaRatio: 1, stimulusLevel: 'supra' })
  const strong = simulateActionPotential({ extNaRatio: 1, stimulusLevel: 'strong' })
  assert.equal(sub.fired, false)
  assert.equal(supra.fired, true)
  assert.equal(supra.peakMv, strong.peakMv)

  const mAna = simulateCellDivision({ mode: 'mitosis', stageIndex: 3 })
  assert.equal(mAna.current.chromosomes, 8)
  assert.equal(mAna.current.chromatids, 0)
  const gam = simulateCellDivision({ mode: 'meiosis', stageIndex: 5 })
  assert.equal(gam.current.nuclearDNA, 2)
  assert.equal(gam.current.chromosomes, 2)
})

test('ecologyMetabEngine: logistic K/2 max rate & C3 vs C4 photosynthesis', () => {
  const pop = simulatePopulation({ K: 1000, r: 0.4, N0: 50 })
  assert.equal(pop.halfK, 500)
  assert.ok(Math.abs(pop.maxRate - 100) < 1e-6)
  assert.ok(pop.tHalfK > 0)

  const c3 = simulatePhotosynthesis({ plantType: 'c3', light: 100, respRate: 4 })
  const c4 = simulatePhotosynthesis({ plantType: 'c4', light: 100, respRate: 4 })
  assert.ok(c4.pNet > c3.pNet)
  assert.ok(c3.lcp !== null && c4.lcp !== null)
})

test('funcTrigEngine: quad interval, nike AM-GM, trig period/phase, exp-log zeros', () => {
  const q = simulateQuadInterval({ a: 1, h: 1, k: -2, L: -1, R: 2 })
  assert.equal(q.minPoint.x, 1)
  assert.equal(q.minValue, -2)
  assert.equal(q.maxValue, 2)

  const nk = simulateNike({ p: 4 })
  assert.ok(Math.abs(nk.minX - 2) < 1e-6)
  assert.ok(Math.abs(nk.minY - 4) < 1e-6)

  const tr = simulateTrigWave({ A: 2, omega: 2, phi: Math.PI / 3, B: 1, theta: 0 })
  assert.ok(Math.abs(tr.period - Math.PI) < 1e-6)
  assert.ok(Math.abs(tr.phaseShift - (-Math.PI / 6)) < 1e-6)
  assert.equal(tr.maxValue, 3)
  assert.equal(tr.minValue, -1)

  const dec = simulateExpLog({ base: 0.5, c: 0 })
  assert.equal(dec.monotonicity, 'decreasing')
  assert.equal(dec.zeroCount, 1)

  const inc2 = simulateExpLog({ base: Math.E, c: 2 })
  assert.equal(inc2.monotonicity, 'increasing')
  assert.equal(inc2.zeroCount, 2)
})

test('probStatEngine: binomial-normal, OLS center point, Markov stationary limit', () => {
  const bn = simulateBinomialNormal({ n: 20, p: 0.5, sigmaBand: 1 })
  assert.ok(Math.abs(bn.mu - 10) < 1e-6)
  assert.ok(Math.abs(bn.variance - 5) < 1e-6)
  const sumPmf = bn.bars.reduce((s, b) => s + b.pmf, 0)
  assert.ok(Math.abs(sumPmf - 1) < 1e-6)

  const reg = simulateRegression(REGRESSION_PRESETS[0].points)
  const yAtXBar = reg.slope * reg.xBar + reg.intercept
  assert.ok(Math.abs(yAtXBar - reg.yBar) < 1e-6)
  assert.ok(reg.rSquared >= 0 && reg.rSquared <= 1)

  const mk = simulateMarkov({ p12: 0.2, p21: 0.6, p0State1: 0, steps: 20 })
  assert.ok(Math.abs(mk.pi1 - 0.75) < 1e-6)
  assert.ok(Math.abs(mk.steps[mk.steps.length - 1].p1 - 0.75) < 0.01)
})

test('seqVecSetEngine: fixed point & arithmetic guard, vector/complex, empty-set logic', () => {
  const seq = simulateSequence({ p: 0.5, q: 3, a1: 2, count: 10 })
  assert.equal(seq.isArithmetic, false)
  assert.ok(Math.abs((seq.fixedPoint ?? 0) - 6) < 1e-6)

  const arith = simulateSequence({ p: 1, q: 2, a1: 1, count: 5 })
  assert.equal(arith.isArithmetic, true)
  assert.equal(arith.fixedPoint, null)

  const v = simulateVector({ ax: 3, ay: 4, bx: 4, by: -3 })
  assert.ok(Math.abs(v.dot) < 1e-6)
  assert.ok(Math.abs(v.angleDeg - 90) < 1e-4)

  const cp = simulateComplexProduct({ r1: 2, deg1: 30, r2: 3, deg2: 60 })
  assert.ok(Math.abs(cp.product.r - 6) < 1e-6)
  assert.ok(Math.abs(cp.product.deg - 90) < 1e-6)

  const emptyA = simulateSets({ a1: 3, a2: 1, b1: 0, b2: 4 })
  assert.equal(emptyA.A.empty, true)
  assert.equal(emptyA.relation, 'A-in-B')
  assert.ok(emptyA.emptyWarning !== null)
})

test('structurePeriodicEngine: VSEPR angles/polarity, I1 anomalies, Hund orbital boxes', () => {
  assert.equal(simulateVsepr('CO2').bondAngleDeg, 180)
  assert.equal(simulateVsepr('CO2').polarity, 'nonpolar')
  assert.ok(simulateVsepr('CH4').bondAngleDeg > simulateVsepr('NH3').bondAngleDeg)
  assert.ok(simulateVsepr('NH3').bondAngleDeg > simulateVsepr('H2O').bondAngleDeg)
  assert.equal(simulateVsepr('H2O').polarity, 'polar')

  const anoms = getPeriodicAnomalies()
  assert.equal(anoms.length, 4)
  assert.ok(anoms.every(a => a.higherVal > a.lowerVal))

  const p2en = getPeriodicTrend('electronegativity', 2)
  assert.equal(p2en.points.find(p => p.symbol === 'Ne')?.value, null)

  const nBoxes = buildValenceOrbitalBoxes(2, 2, 3)
  assert.deepEqual(nBoxes.map(b => b.arrows.length), [2, 1, 1, 1])
})

test('organicEngine: unsaturation degree, reagent metadata, isomer NMR proton sums', () => {
  assert.equal(calculateUnsaturation({ C: 4, H: 10, O: 1 }).omega, 0)
  assert.equal(calculateUnsaturation({ C: 4, H: 8, O: 2 }).omega, 1)
  assert.equal(calculateUnsaturation({ C: 8, H: 10 }).omega, 4)
  assert.equal(calculateUnsaturation({ C: 2, H: 5, N: 1 }).omega, 1)
  assert.equal(calculateUnsaturation({ C: 2, H: 10 }).valid, false)

  assert.ok(getReagentInfo('tollens').activeEdgeIds.length >= 1)
  const c4 = getIsomersByFormula('C4H10O')
  assert.ok(c4.length >= 4)
  for (const iso of c4) {
    const s = summarizeIsomerNmr(iso.id)
    assert.equal(s.totalProtons, 10)
  }
  const px = summarizeIsomerNmr('p-xylene')
  assert.equal(px.groupCount, 2)
  assert.equal(px.simplifiedRatioText, '3:2')
})
