import conicCards from '../../content/knowledge/math/conics/cards.json'
import setCards from '../../content/knowledge/math/sets/cards.json'
import type { KnowledgeCard, SubjectId } from './schema'

export const knowledgeCards: KnowledgeCard[] = [
  ...(setCards as unknown as KnowledgeCard[]),
  ...(conicCards as unknown as KnowledgeCard[]),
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
