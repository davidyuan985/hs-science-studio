import type { SubjectId, SubjectSpec } from './schema'

export const SUBJECTS: Record<SubjectId, SubjectSpec> = {
  math: {
    id: 'math',
    name: '高中数学',
    shortName: '数学',
    enabled: true,
    statusText: '已开放 · 含圆锥曲线三联动样板',
    storageScope: { subject: 'math', course: 'anhui-2027' },
    description: '覆盖新高考五段阶梯课程，第一阶段重点增强二次曲线三联动直观实验、细粒度错因画像与 AI 伴读。',
    plannedModules: ['集合与逻辑', '函数与导数', '三角与向量', '数列', '立体几何', '圆锥曲线', '概率统计'],
  },
  physics: {
    id: 'physics',
    name: '高中物理',
    shortName: '物理',
    enabled: false,
    statusText: '架构预留 · 后续接入',
    storageScope: { subject: 'physics', course: 'hs-physics-2027' },
    description: '将复用知识卡 Schema、自适应错因画像与 AI 伴读侧栏，接入受力分析、运动学与电磁场动态实验。',
    plannedModules: ['运动与力', '能量与动量', '电场与磁场', '电磁感应', '光学与热学'],
  },
  chemistry: {
    id: 'chemistry',
    name: '高中化学',
    shortName: '化学',
    enabled: false,
    statusText: '架构预留 · 后续接入',
    storageScope: { subject: 'chemistry', course: 'hs-chemistry-2027' },
    description: '将复用同一课程包与伴读框架，接入化学平衡、电化学、有机反应路径与实验探究卡。',
    plannedModules: ['物质结构与周期律', '化学反应速率与平衡', '电解质溶液', '电化学', '有机化学基础'],
  },
  biology: {
    id: 'biology',
    name: '高中生物',
    shortName: '生物',
    enabled: false,
    statusText: '架构预留 · 后续接入',
    storageScope: { subject: 'biology', course: 'hs-biology-2027' },
    description: '将复用同一知识卡与闪卡/导图 Studio，接入细胞代谢、遗传概率、稳态调节与生态模型。',
    plannedModules: ['分子与细胞', '遗传与进化', '稳态与调节', '生物与环境', '生物技术与工程'],
  },
}

export const ENABLED_SUBJECTS = Object.values(SUBJECTS).filter(item => item.enabled)
