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
import phyKinematicsCards from '../../content/knowledge/physics/kinematics/cards.json'
import phyDynamicsCards from '../../content/knowledge/physics/dynamics/cards.json'
import phyCurvilinearCards from '../../content/knowledge/physics/curvilinear/cards.json'
import phyConservationCards from '../../content/knowledge/physics/conservation/cards.json'
import phyWavesCards from '../../content/knowledge/physics/waves/cards.json'
import phyElectricCards from '../../content/knowledge/physics/electric/cards.json'
import phyMagneticCards from '../../content/knowledge/physics/magnetic/cards.json'
import phyThermoModernCards from '../../content/knowledge/physics/thermo-modern/cards.json'
import chemStructureCards from '../../content/knowledge/chemistry/structure/cards.json'
import chemInorganicCards from '../../content/knowledge/chemistry/inorganic/cards.json'
import chemEquilibriumCards from '../../content/knowledge/chemistry/equilibrium/cards.json'
import chemElectrolyteCards from '../../content/knowledge/chemistry/electrolyte/cards.json'
import chemElectrochemCards from '../../content/knowledge/chemistry/electrochem/cards.json'
import chemOrganicCards from '../../content/knowledge/chemistry/organic/cards.json'
import chemExperimentCards from '../../content/knowledge/chemistry/experiment/cards.json'
import bioCellBasisCards from '../../content/knowledge/biology/cell-basis/cards.json'
import bioCellCards from '../../content/knowledge/biology/cell/cards.json'
import bioGeneticsCards from '../../content/knowledge/biology/genetics/cards.json'
import bioRegulationCards from '../../content/knowledge/biology/regulation/cards.json'
import bioEcologyCards from '../../content/knowledge/biology/ecology/cards.json'
import bioBiotechCards from '../../content/knowledge/biology/biotech/cards.json'
import bioExperimentCards from '../../content/knowledge/biology/experiment/cards.json'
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
  ...(phyKinematicsCards as unknown as KnowledgeCard[]),
  ...(phyDynamicsCards as unknown as KnowledgeCard[]),
  ...(phyCurvilinearCards as unknown as KnowledgeCard[]),
  ...(phyConservationCards as unknown as KnowledgeCard[]),
  ...(phyWavesCards as unknown as KnowledgeCard[]),
  ...(phyElectricCards as unknown as KnowledgeCard[]),
  ...(phyMagneticCards as unknown as KnowledgeCard[]),
  ...(phyThermoModernCards as unknown as KnowledgeCard[]),
  ...(chemInorganicCards as unknown as KnowledgeCard[]),
  ...(chemStructureCards as unknown as KnowledgeCard[]),
  ...(chemEquilibriumCards as unknown as KnowledgeCard[]),
  ...(chemElectrolyteCards as unknown as KnowledgeCard[]),
  ...(chemElectrochemCards as unknown as KnowledgeCard[]),
  ...(chemOrganicCards as unknown as KnowledgeCard[]),
  ...(chemExperimentCards as unknown as KnowledgeCard[]),
  ...(bioCellBasisCards as unknown as KnowledgeCard[]),
  ...(bioCellCards as unknown as KnowledgeCard[]),
  ...(bioGeneticsCards as unknown as KnowledgeCard[]),
  ...(bioRegulationCards as unknown as KnowledgeCard[]),
  ...(bioEcologyCards as unknown as KnowledgeCard[]),
  ...(bioBiotechCards as unknown as KnowledgeCard[]),
  ...(bioExperimentCards as unknown as KnowledgeCard[]),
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

export function hasKnowledgeCard(lessonId: string): boolean {
  return byLesson.has(lessonId)
}

export function isConicLesson(lessonId: string): boolean {
  return byLesson.has(lessonId)
}
