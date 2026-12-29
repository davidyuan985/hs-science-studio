import type { KnowledgeCard, SubjectId } from './schema'

export const knowledgeCards: KnowledgeCard[] = []

const byLesson = new Map<string, KnowledgeCard>()
const byId = new Map<string, KnowledgeCard>()
const bySubject = new Map<SubjectId, KnowledgeCard[]>()
const inflight = new Map<SubjectId, Promise<KnowledgeCard[]>>()
const listeners = new Set<() => void>()

function registerSubjectCards(subject: SubjectId, cards: KnowledgeCard[]) {
  if (bySubject.has(subject)) return bySubject.get(subject)!
  bySubject.set(subject, cards)
  for (const card of cards) {
    knowledgeCards.push(card)
    byLesson.set(card.lessonId, card)
    byId.set(card.id, card)
  }
  for (const fn of listeners) fn()
  return cards
}

export function subscribeKnowledge(fn: () => void): () => void {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

export function isSubjectKnowledgeLoaded(subject: SubjectId): boolean {
  return bySubject.has(subject)
}

async function importSubjectCards(subject: SubjectId): Promise<KnowledgeCard[]> {
  switch (subject) {
    case 'math': {
      const mods = await Promise.all([
        import('../../content/knowledge/math/sets/cards.json'),
        import('../../content/knowledge/math/conics/cards.json'),
        import('../../content/knowledge/math/functions/cards.json'),
        import('../../content/knowledge/math/derivative/cards.json'),
        import('../../content/knowledge/math/sequence/cards.json'),
        import('../../content/knowledge/math/trig/cards.json'),
        import('../../content/knowledge/math/solid-geo/cards.json'),
        import('../../content/knowledge/math/prob-stat/cards.json'),
        import('../../content/knowledge/math/vector-complex/cards.json'),
        import('../../content/knowledge/math/topics/cards.json'),
      ])
      return mods.flatMap(m => (m.default ?? m) as unknown as KnowledgeCard[])
    }
    case 'physics': {
      const mods = await Promise.all([
        import('../../content/knowledge/physics/kinematics/cards.json'),
        import('../../content/knowledge/physics/dynamics/cards.json'),
        import('../../content/knowledge/physics/curvilinear/cards.json'),
        import('../../content/knowledge/physics/conservation/cards.json'),
        import('../../content/knowledge/physics/waves/cards.json'),
        import('../../content/knowledge/physics/electric/cards.json'),
        import('../../content/knowledge/physics/magnetic/cards.json'),
        import('../../content/knowledge/physics/thermo-modern/cards.json'),
      ])
      return mods.flatMap(m => (m.default ?? m) as unknown as KnowledgeCard[])
    }
    case 'chemistry': {
      const mods = await Promise.all([
        import('../../content/knowledge/chemistry/inorganic/cards.json'),
        import('../../content/knowledge/chemistry/structure/cards.json'),
        import('../../content/knowledge/chemistry/equilibrium/cards.json'),
        import('../../content/knowledge/chemistry/electrolyte/cards.json'),
        import('../../content/knowledge/chemistry/electrochem/cards.json'),
        import('../../content/knowledge/chemistry/organic/cards.json'),
        import('../../content/knowledge/chemistry/experiment/cards.json'),
      ])
      return mods.flatMap(m => (m.default ?? m) as unknown as KnowledgeCard[])
    }
    case 'biology': {
      const mods = await Promise.all([
        import('../../content/knowledge/biology/cell-basis/cards.json'),
        import('../../content/knowledge/biology/cell/cards.json'),
        import('../../content/knowledge/biology/genetics/cards.json'),
        import('../../content/knowledge/biology/regulation/cards.json'),
        import('../../content/knowledge/biology/ecology/cards.json'),
        import('../../content/knowledge/biology/biotech/cards.json'),
        import('../../content/knowledge/biology/experiment/cards.json'),
      ])
      return mods.flatMap(m => (m.default ?? m) as unknown as KnowledgeCard[])
    }
    default:
      return []
  }
}

export async function loadSubjectKnowledge(subject: SubjectId): Promise<KnowledgeCard[]> {
  const hit = bySubject.get(subject)
  if (hit) return hit
  const pending = inflight.get(subject)
  if (pending) return pending
  const p = importSubjectCards(subject)
    .then(cards => registerSubjectCards(subject, cards))
    .finally(() => {
      inflight.delete(subject)
    })
  inflight.set(subject, p)
  return p
}

export async function loadAllKnowledge(): Promise<KnowledgeCard[]> {
  await Promise.all([
    loadSubjectKnowledge('math'),
    loadSubjectKnowledge('physics'),
    loadSubjectKnowledge('chemistry'),
    loadSubjectKnowledge('biology'),
  ])
  return knowledgeCards
}

export function getKnowledgeByLesson(lessonId: string): KnowledgeCard | undefined {
  return byLesson.get(lessonId)
}

export function getKnowledgeById(id: string): KnowledgeCard | undefined {
  return byId.get(id)
}

export function listKnowledgeBySubject(subject: SubjectId): KnowledgeCard[] {
  return bySubject.get(subject) ?? []
}

export function hasKnowledgeCard(lessonId: string): boolean {
  return byLesson.has(lessonId)
}

export function isConicLesson(lessonId: string): boolean {
  return byLesson.has(lessonId)
}
