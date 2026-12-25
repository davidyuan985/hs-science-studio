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

export const CHEMISTRY_MODULES: SubjectModuleMeta[] = [
  {
    id: 'chem-inorganic',
    title: '元素化合物与工业流程',
    subtitle: '必修一/二 · 选必二',
    description: '氧化还原电子守恒、Na/Al/Fe 与 Cl/S/N 转化、化工流程除杂调 pH 与产率、配合物与晶胞密度。',
  },
  {
    id: 'chem-structure',
    title: '物质结构与周期律',
    subtitle: '必修一/二 · 选必二',
    description: '核外电子排布、元素周期律位构性、化学键与分子构型、物质的量与阿伏加德罗常数陷阱。',
  },
  {
    id: 'chem-equilibrium',
    title: '化学反应速率与平衡',
    subtitle: '选必一 · 第1–2章',
    description: '盖斯定律与焓变计算、速率影响因素、勒夏特列原理与平衡常数 K、平衡图像拐点判读。',
  },
  {
    id: 'chem-electrolyte',
    title: '电解质溶液',
    subtitle: '选必一 · 第3章',
    description: '弱电解质电离平衡、水的电离与 pH 计算、盐类水解与三大守恒、沉淀溶解平衡 Ksp。',
  },
  {
    id: 'chem-electrochem',
    title: '电化学',
    subtitle: '选必一 · 第4章',
    description: '原电池盐桥与燃料电池、电解池离子放电顺序与溶液复原、金属腐蚀防护与二次电池。',
  },
  {
    id: 'chem-organic',
    title: '有机化学基础',
    subtitle: '选必三 · 第1–5章',
    description: '烃类与取代加成消去、官能团转化网络、同分异构体等效氢计数、有机合成路线设计。',
  },
  {
    id: 'chem-experiment',
    title: '化学实验基础与探究',
    subtitle: '必修 / 选必综合实验',
    description: '气体制备净化与防倒吸、酸碱/氧化还原滴定误差、离子检验分离提纯、综合实验设计评价。',
  },
]

export const BIOLOGY_MODULES: SubjectModuleMeta[] = [
  {
    id: 'bio-cell-basis',
    title: '细胞的分子组成与生命历程',
    subtitle: '必修一 · 第1–2、6章',
    description: '糖脂蛋白质核酸与计算、酶特性曲线与 ATP、有丝分裂与减数鉴别、分化衰老凋亡与全能性。',
  },
  {
    id: 'bio-cell',
    title: '分子与细胞',
    subtitle: '必修一 · 第3–5章',
    description: '细胞器分工与生物膜系统、跨膜运输与质壁分离、细胞呼吸计算、光合作用与 C3/C5 瞬时变化。',
  },
  {
    id: 'bio-genetics',
    title: '遗传与进化',
    subtitle: '必修二 · 第1–6章',
    description: '减数分裂与染色体行为、孟德尔定律与 9:3:3:1 变式、伴性遗传系谱、中心法则与现代进化。',
  },
  {
    id: 'bio-regulation',
    title: '稳态与调节',
    subtitle: '选必一 · 第1–5章',
    description: '内环境稳态、神经冲动传导与突触传递、体液免疫分级负反馈、植物激素两重性与协同拮抗。',
  },
  {
    id: 'bio-ecology',
    title: '生物与环境',
    subtitle: '选必二 · 第1–4章',
    description: '种群数量 J/S 型增长与 K 值、群落种间关系与演替、生态系统能量流动效率与碳循环。',
  },
  {
    id: 'bio-biotech',
    title: '生物技术与工程',
    subtitle: '选必三 · 第1–3章',
    description: '传统发酵与微生物无菌培养、植物组培与单克隆抗体、基因工程四步与 PCR 引物扩增。',
  },
  {
    id: 'bio-experiment',
    title: '生物学高频实验与变异育种',
    subtitle: '必修 / 选必综合实验',
    description: '显微镜与色素层析、基因突变与染色体变异育种、遗传系谱概率与电泳、探究实验对照设计。',
  },
]

export const SUBJECT_HOTKEYS: Record<SubjectId, string[]> = {
  math: mathHotKeys,
  physics: ['匀变速', '牛顿定律', '平抛', '圆周', '动量', '电场', '电磁感应', '光电效应'],
  chemistry: ['氧化还原', '周期律', '化学平衡', '水解', 'Ksp', '原电池', '滴定', '有机合成'],
  biology: ['蛋白质', '有丝分裂', '光合作用', '减数分裂', '孟德尔', '突触', '免疫', '基因工程'],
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
  chemistry: {
    firstModuleId: 'chem-structure',
    firstLabel: '先学物质结构与周期律',
    secondModuleId: 'chem-equilibrium',
    secondLabel: '再进化学平衡与速率',
  },
  biology: {
    firstModuleId: 'bio-cell',
    firstLabel: '先学分子与细胞',
    secondModuleId: 'bio-genetics',
    secondLabel: '再进遗传与进化',
  },
}
