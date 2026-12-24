import conicCards from '../../content/knowledge/math/conics/cards.json'
import setCards from '../../content/knowledge/math/sets/cards.json'
import functionCards from '../../content/knowledge/math/functions/cards.json'
import derivativeCards from '../../content/knowledge/math/derivative/cards.json'
import sequenceCards from '../../content/knowledge/math/sequence/cards.json'
import trigCards from '../../content/knowledge/math/trig/cards.json'
import solidGeoCards from '../../content/knowledge/math/solid-geo/cards.json'
import probStatCards from '../../content/knowledge/math/prob-stat/cards.json'
import vectorComplexCards from '../../content/knowledge/math/vector-complex/cards.json'
import topicCards from '../../content/knowledge/math/topics/cards.json'
import type { KnowledgeCard, SubjectId } from './schema'

export const knowledgeCards: KnowledgeCard[] = [
  ...(setCards as unknown as KnowledgeCard[]),
  ...(conicCards as unknown as KnowledgeCard[]),
  ...(functionCards as unknown as KnowledgeCard[]),
  ...(derivativeCards as unknown as KnowledgeCard[]),
  ...(sequenceCards as unknown as KnowledgeCard[]),
  ...(trigCards as unknown as KnowledgeCard[]),
  ...(solidGeoCards as unknown as KnowledgeCard[]),
  ...(probStatCards as unknown as KnowledgeCard[]),
  ...(vectorComplexCards as unknown as KnowledgeCard[]),
  ...(topicCards as unknown as KnowledgeCard[]),
]

const byLesson = new Map<string, KnowledgeCard>()
const byId = new Map<string, KnowledgeCard>()
for (const card of knowledgeCards) {
  byLesson.set(card.lessonId, card)
  byId.set(card.id, card)
}

export function getKnowledgeByLesson(lessonId: string): KnowledgeCard | undefined {
  return byLesson.get(lessonId)
}

export function getKnowledgeById(id: string): KnowledgeCard | undefined {
  return byId.get(id)
}

export function listKnowledgeBySubject(subject: SubjectId): KnowledgeCard[] {
  return knowledgeCards.filter(card => card.subject === subject)
}

export function isConicLesson(lessonId: string): boolean {
  return byLesson.has(lessonId)
}
