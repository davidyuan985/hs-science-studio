export type EpistasisMode = 'standard' | '9-3-4' | '9-7' | '12-3-1'

export type CrossPresetId = 'mono' | 'dihybrid' | 'x-linked'

export function normalizeAlleles(a: string, b: string): string {
  // Uppercase (dominant) first
  if (a === a.toUpperCase() && b === b.toLowerCase()) return a + b
  if (a === a.toLowerCase() && b === b.toUpperCase()) return b + a
  return a <= b ? a + b : b + a
}

export function getDihybridPhenotype(geno: string, mode: EpistasisMode): string {
  const domA = geno.includes('A')
  const domB = geno.includes('B')
  if (mode === '9-3-4') {
    if (!domA) return '白/隐性类 (aa__)'
    return domB ? '显性双型 (A_B_)' : '单显 A (A_bb)'
  }
  if (mode === '9-7') {
    return domA && domB ? '显性型 (A_B_)' : '隐性型 (其余)'
  }
  if (mode === '12-3-1') {
    if (domA) return '上位显性 (A___)'
    return domB ? '显性 B (aaB_)' : '双隐 (aabb)'
  }
  if (domA && domB) return 'A_B_ (双显)'
  if (domA && !domB) return 'A_bb (单显A)'
  if (!domA && domB) return 'aaB_ (单显B)'
  return 'aabb (双隐)'
}

export function getGametesDihybrid(p: string): string[] {
  const a1 = p[0], a2 = p[1], b1 = p[2], b2 = p[3]
  return [a1 + b1, a1 + b2, a2 + b1, a2 + b2]
}

export function buildDihybridCross(p1: string, p2: string, mode: EpistasisMode = 'standard') {
  const g1 = getGametesDihybrid(p1)
  const g2 = getGametesDihybrid(p2)
  const grid: Array<Array<{ geno: string; pheno: string }>> = []
  const counts: Record<string, number> = {}
  for (const a of g1) {
    const row: Array<{ geno: string; pheno: string }> = []
    for (const b of g2) {
      const geno = normalizeAlleles(a[0], b[0]) + normalizeAlleles(a[1], b[1])
      const pheno = getDihybridPhenotype(geno, mode)
      row.push({ geno, pheno })
      counts[pheno] = (counts[pheno] || 0) + 1
    }
    grid.push(row)
  }
  return { g1, g2, grid, counts, total: g1.length * g2.length }
}

export function buildMonoCross(p1: string, p2: string) {
  const g1 = [p1[0], p1[1]]
  const g2 = [p2[0], p2[1]]
  const grid: Array<Array<{ geno: string; pheno: string }>> = []
  const counts: Record<string, number> = {}
  for (const a of g1) {
    const row: Array<{ geno: string; pheno: string }> = []
    for (const b of g2) {
      const geno = normalizeAlleles(a, b)
      const pheno = geno.includes('A') ? '显性 (A_)' : '隐性 (aa)'
      row.push({ geno, pheno })
      counts[pheno] = (counts[pheno] || 0) + 1
    }
    grid.push(row)
  }
  return { g1, g2, grid, counts, total: 4 }
}

/** X-linked recessive cross: mother in ['XAXA', 'XAXa', 'XaXa'], father in ['XAY', 'XaY'] */
export function buildXLinkedCross(mother: 'XAXA' | 'XAXa' | 'XaXa', father: 'XAY' | 'XaY') {
  const mGametes = mother === 'XAXA' ? ['XA', 'XA'] : mother === 'XAXa' ? ['XA', 'Xa'] : ['Xa', 'Xa']
  const fGametes = father === 'XAY' ? ['XA', 'Y'] : ['Xa', 'Y']
  const grid: Array<Array<{ geno: string; pheno: string }>> = []
  const counts: Record<string, number> = {}
  let sons = 0
  let affectedSons = 0
  for (const mg of mGametes) {
    const row: Array<{ geno: string; pheno: string }> = []
    for (const fg of fGametes) {
      if (fg === 'Y') {
        sons++
        const affected = mg === 'Xa'
        if (affected) affectedSons++
        const geno = mg + 'Y'
        const pheno = affected ? '患病儿子' : '正常儿子'
        row.push({ geno, pheno })
        counts[pheno] = (counts[pheno] || 0) + 1
      } else {
        const geno = mg === 'Xa' && fg === 'XA' ? 'XAXa' : mg + fg
        const pheno = geno === 'XaXa' ? '患病女儿' : geno === 'XAXa' ? '携带女儿' : '正常女儿'
        row.push({ geno, pheno })
        counts[pheno] = (counts[pheno] || 0) + 1
      }
    }
    grid.push(row)
  }
  return {
    g1: mGametes,
    g2: fGametes,
    grid,
    counts,
    total: 4,
    sonAffectedRate: sons ? affectedSons / sons : 0,
  }
}
