/**
 * 全站品牌配置。
 * 页面标题、PWA manifest、文档 title 与各页 Header 统一从这里取，
 * 不要在组件里再硬编码品牌名。
 */
export const BRAND = {
  name: '数理自学实验室',
  shortName: '数理自学',
  subtitle: '高中知识体系 · 互动自学',
} as const

export type Brand = typeof BRAND
