import { hotKeys as mathHotKeys } from '../catalogData'
import type { SubjectId } from './schema'

export type SubjectModuleMeta = {
  id: string
  title: string
  subtitle: string
  description: string
}

export type SubjectRoute = {
  firstModuleId: string
  firstLabel: string
  secondModuleId: string
  secondLabel: string
}

export const PHYSICS_MODULES: SubjectModuleMeta[] = [
  {
    id: 'phy-kinematics',
    title: '运动的描述与匀变速直线运动',
    subtitle: '必修第一册 · 第1–2章',
    description: '质点与加速度、匀变速公式与比例式、自由落体与竖直上抛、图像分析、追及相遇与纸带实验。',
  },
  {
    id: 'phy-dynamics',
    title: '相互作用与牛顿运动定律',
    subtitle: '必修第一册 · 第3–4章',
    description: '弹力与摩擦力突变、正交分解与动态平衡、牛顿三定律、连接体内力分配、超失重与板块模型。',
  },
  {
    id: 'phy-curvilinear',
    title: '曲线运动与万有引力',
    subtitle: '必修第二册 · 第5–7章',
    description: '小船渡河与关联速度、平抛偏转角结论、圆周临界与竖直面绳杆模型、黄金代换与卫星变轨。',
  },
  {
    id: 'phy-conservation',
    title: '机械能与动量',
    subtitle: '必修第二册 第8章 · 选必一 第1章',
    description: '机车启动、动能定理、功能关系与生热、流体微元动量定理、动量守恒与三大碰撞模型。',
  },
  {
    id: 'phy-waves',
    title: '机械振动、机械波与光',
    subtitle: '选必一 · 第2–4章',
    description: '简谐运动对称性、波形图与多解、干涉衍射与驻波、折射全反射与双缝干涉测波长。',
  },
  {
    id: 'phy-electric',
    title: '静电场与电路',
    subtitle: '必修第三册 · 第9–12章',
    description: '场强电势与等势面、电容器动态分析、带电粒子偏转二级结论、闭合电路与电学实验。',
  },
  {
    id: 'phy-magnetic',
    title: '磁场、电磁感应与交变电流',
    subtitle: '选必二 · 第1–3章',
    description: '安培力与洛伦兹力圆周轨迹、速度选择器与回旋加速器、法拉第定律、单双杆模型与变压器。',
  },
  {
    id: 'phy-thermo-modern',
    title: '热学与近代物理',
    subtitle: '选必三 · 第1–5章',
    description: '分子动理论、气体实验定律、热力学第一二定律、光电效应与能级跃迁核反应。',
  },
]

export const SUBJECT_HOTKEYS: Record<SubjectId, string[]> = {
  math: mathHotKeys,
  physics: ['匀变速', '牛顿定律', '平抛', '圆周', '动量', '电场', '电磁感应', '光电效应'],
  chemistry: [],
  biology: [],
}

export const SUBJECT_ROUTES: Record<SubjectId, SubjectRoute | null> = {
  math: {
    firstModuleId: 'sets-logic',
    firstLabel: '先看集合与常用逻辑',
    secondModuleId: 'conics',
    secondLabel: '再进圆锥曲线实验',
  },
  physics: {
    firstModuleId: 'phy-kinematics',
    firstLabel: '先学运动的描述',
    secondModuleId: 'phy-dynamics',
    secondLabel: '再进牛顿运动定律',
  },
  chemistry: null,
  biology: null,
}
