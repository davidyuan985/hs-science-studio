import { existsSync, readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { preparePages } from './scripts/prepare-pages.mjs'
import { BRAND } from './src/platform/brand.ts'

const pagesBase = '/ShiJieMath/'
const version = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version
const fullName = BRAND.name + ' · ' + BRAND.subtitle
const prodBase = process.env.VITE_BASE_PATH || '/science/'
export default defineConfig(({ command, mode }) => {
  const pages = mode === 'pages'
  return {
  base: pages ? pagesBase : (command === 'build' ? prodBase : '/'),
  build: pages ? { outDir: 'web', emptyOutDir: true } : undefined,
  plugins: pages ? [
    {
      name: 'shijie-pages',
      buildStart() {
        if (!existsSync('public/cache-cleanup.js')) this.error('缺少 Pages 缓存维护脚本')
      },
      transformIndexHtml: {
        order: 'pre',
        handler: () => [
          { tag: 'meta', attrs: { name: 'version', content: version } },
          { tag: 'meta', attrs: { name: 'apple-mobile-web-app-title', content: BRAND.shortName } },
          { tag: 'link', attrs: { rel: 'apple-touch-icon', sizes: '180x180', href: pagesBase + 'icons/apple-touch-icon.png' } },
          { tag: 'script', attrs: { type: 'module', src: '/src/pwaStatus.ts' }, injectTo: 'body' },
        ],
      },
      async writeBundle() { await preparePages('web') },
    },
    VitePWA({
      scope: pagesBase,
      injectRegister: false,
      includeManifestIcons: false,
      registerType: 'prompt',
      manifest: {
        id: pagesBase, name: fullName, short_name: BRAND.shortName,
        lang: 'zh-CN', start_url: pagesBase, scope: pagesBase,
        theme_color: '#f3f8f4', background_color: '#f3f8f4', display: 'standalone',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        ],
      },
      workbox: {
        cacheId: 'shijie-math',
        importScripts: ['./cache-cleanup.js'],
        // 插件会单独加入 manifest。字体仅预缓存 woff2 以缩小离线包体积。
        globPatterns: ['**/*.{html,js,css,woff2,png,webp,svg,txt}'],
        maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
        cleanupOutdatedCaches: false,
        clientsClaim: true,
        navigateFallback: 'index.html',
        navigateFallbackAllowlist: [/^\/ShiJieMath\/(?:index\.html)?(?:\?|$)/],
      },
    }),
  ] : [],
  optimizeDeps: { entries: ['index.html'] },
  server: {
    proxy: {
      '/api/ai': {
        target: process.env.VITE_AI_SERVER_URL || 'http://127.0.0.1:4174',
        changeOrigin: true,
      },
    },
    watch: { ignored: ['**/research/**', '**/.npm-cache/**', '**/test-results/**', '**/docs/**'] },
  },
  }
})
