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
const MechanicsLabLazy = lazy(() => import('./physics/MechanicsLab'))
const CircuitLabLazy = lazy(() => import('./physics/CircuitLab'))
const TitrationPrepLabLazy = lazy(() => import('./chemistry/TitrationPrepLab'))
const ApparatusTgLabLazy = lazy(() => import('./chemistry/ApparatusTgLab'))
const MicroChromaLabLazy = lazy(() => import('./biology/MicroChromaLab'))
const ElectrophoresisLabLazy = lazy(() => import('./biology/ElectrophoresisLab'))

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
  'phy-mechanics-lab': { label: '力学必做实验台（牛顿/胡克/单摆）', component: MechanicsLabLazy },
  'phy-circuit-lab': { label: '电学实验台（伏安法/测电源 E 与 r）', component: CircuitLabLazy },
  'chem-titration-prep': { label: '酸碱滴定曲线与容量瓶配液实验室', component: TitrationPrepLabLazy },
  'chem-apparatus-tg': { label: '热重（TG）曲线与无水装置链诊断实验室', component: ApparatusTgLabLazy },
  'bio-micro-chroma': { label: '显微镜、色素层析与质壁分离实验室', component: MicroChromaLabLazy },
  'bio-electrophoresis': { label: '酶切电泳与遗传系谱基因诊断实验室', component: ElectrophoresisLabLazy },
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
