import { createElement, lazy, Suspense, type ComponentType, type LazyExoticComponent, type ReactNode } from 'react'
import { Enlarge } from '../Visual'
import type { KnowledgeCard, LabMode, LabSnapshot } from '../platform/schema'

export type LabComponentProps = {
  lessonId: string
  mode: LabMode
  preset?: Record<string, number | string>
  onSnapshot?: (snapshot: LabSnapshot) => void
}

const ConicLabLazy = lazy(() => import('./conics/ConicLab')) as unknown as LazyExoticComponent<ComponentType<LabComponentProps>>
const DerivativeLabLazy = lazy(() => import('./math/DerivativeLab'))
const SolidGeoLabLazy = lazy(() => import('./math/SolidGeoLab'))
const ProjectileLabLazy = lazy(() => import('./physics/ProjectileLab'))
const LorentzLabLazy = lazy(() => import('./physics/LorentzLab'))
const EquilibriumLabLazy = lazy(() => import('./chemistry/EquilibriumLab'))
const GeneticsLabLazy = lazy(() => import('./biology/GeneticsLab'))

export const LAB_REGISTRY: Record<LabMode, { label: string; component: LazyExoticComponent<ComponentType<LabComponentProps>> }> = {
  'line-ellipse': { label: '二次曲线三联动实验', component: ConicLabLazy },
  'focus-eccentricity': { label: '焦点与离心率实验', component: ConicLabLazy },
  'fixed-invariant': { label: '定点定值实验', component: ConicLabLazy },
  'math-deriv-tangent': { label: '导数切线与零点双图联动实验室', component: DerivativeLabLazy },
  'math-solid-proj': { label: '立体几何空间法向量投影实验室', component: SolidGeoLabLazy },
  'phy-projectile': { label: '平抛/斜抛分解与偏转角实验室', component: ProjectileLabLazy },
  'phy-lorentz': { label: '洛伦兹力与速度选择器实验室', component: LorentzLabLazy },
  'chem-equilibrium': { label: '化学平衡移动与 v-t 曲线实验室', component: EquilibriumLabLazy },
  'bio-punnett': { label: '孟德尔与伴性遗传棋盘实验室', component: GeneticsLabLazy },
}

export function renderLabSlot(
  card: Pick<KnowledgeCard, 'lessonId' | 'labMode' | 'labPreset'>,
  onSnapshot?: (snapshot: LabSnapshot) => void,
): ReactNode {
  if (!card.labMode) return null
  const entry = LAB_REGISTRY[card.labMode]
  if (!entry) return null
  const Comp = entry.component
  return createElement(
    Enlarge,
    null,
    createElement(
      Suspense,
      { fallback: createElement('p', null, `正在加载${entry.label}…`) },
      createElement(Comp, { lessonId: card.lessonId, mode: card.labMode, preset: card.labPreset, onSnapshot }),
    ),
  )
}
