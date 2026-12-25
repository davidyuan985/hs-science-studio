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
    enabled: true,
    statusText: '已开放 · 人教版 2019 · 正文与真题',
    storageScope: { subject: 'physics', course: 'hs-physics-2027' },
    description: '复用知识卡 Schema、自适应错因画像与 AI 伴读侧栏，覆盖人教版 2019 必修与选择性必修全部 8 大核心模块。',
    plannedModules: [
      '运动的描述与匀变速直线运动',
      '相互作用与牛顿运动定律',
      '曲线运动与万有引力',
      '机械能与动量',
      '机械振动、机械波与光',
      '静电场与电路',
      '磁场、电磁感应与交变电流',
      '热学与近代物理',
    ],
  },
  chemistry: {
    id: 'chemistry',
    name: '高中化学',
    shortName: '化学',
    enabled: true,
    statusText: '已开放 · 人教版 2019 · 正文与真题',
    storageScope: { subject: 'chemistry', course: 'hs-chemistry-2027' },
    description: '覆盖人教版 2019 物质结构、化学平衡、电解质溶液、电化学与有机合成核心模块，配备精编练习与历年高考无图真题。',
    plannedModules: ['物质结构与周期律', '化学反应速率与平衡', '电解质溶液', '电化学', '有机化学基础'],
  },
  biology: {
    id: 'biology',
    name: '高中生物',
    shortName: '生物',
    enabled: true,
    statusText: '已开放 · 人教版 2019 · 正文与真题',
    storageScope: { subject: 'biology', course: 'hs-biology-2027' },
    description: '覆盖人教版 2019 分子与细胞、遗传与进化、稳态与调节、生物与环境、生物技术与工程 5 大核心模块及历年高考无图真题。',
    plannedModules: ['分子与细胞', '遗传与进化', '稳态与调节', '生物与环境', '生物技术与工程'],
  },
}

export const ENABLED_SUBJECTS = Object.values(SUBJECTS).filter(item => item.enabled)
