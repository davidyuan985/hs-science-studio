import { test, expect } from '@playwright/test'
import fs from 'node:fs'

const SHOT_DIR = 'docs/theme-audit'
const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900, isDesktop: true },
  { name: 'mobile', width: 390, height: 844, isDesktop: false },
] as const

async function assertNoDarkWhiteLeaks(page: import('@playwright/test').Page) {
  const leaks = await page.evaluate(() => {
    const selectors = ['body', '.site-header', '.leaf', '.hd-card', '.ep-card', '.outline-drawer', '.companion-dock-card']
    const bad: string[] = []
    for (const sel of selectors) {
      for (const el of document.querySelectorAll(sel)) {
        const bg = getComputedStyle(el).backgroundColor
        if (bg === 'rgb(255, 255, 255)') bad.push(sel)
      }
    }
    return bad
  })
  expect(leaks, '暗色模式下不应出现纯白背景泄漏').toEqual([])
}

test.describe('亮暗双主题与全端回归验收（Phase 5）', () => {
  test.beforeAll(() => {
    fs.mkdirSync(SHOT_DIR, { recursive: true })
  })

  test('默认浅绿主题启动、切换暖炭暗色并持久化', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f3f8f4')

    await page.locator('.theme-toggle').click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#171411')

    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#171411')
  })

  for (const vp of VIEWPORTS) {
    for (const theme of ['light', 'dark'] as const) {
      test(`${vp.name} (${vp.width}px) × ${theme} 首页/课程/伴学/总目录回归`, async ({ page }) => {
        const errors: string[] = []
        page.on('pageerror', err => errors.push(err.message))
        page.on('console', msg => {
          if (msg.type() === 'error') errors.push(msg.text())
        })

        await page.setViewportSize({ width: vp.width, height: vp.height })
        await page.addInitScript(t => {
          localStorage.setItem('ui-theme', t)
        }, theme)

        // 1. 首页看板
        await page.goto('/')
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
        await expect(page.locator('.site-header')).toBeVisible()
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBeTruthy()
        if (theme === 'dark') await assertNoDarkWhiteLeaks(page)
        await page.screenshot({ path: `${SHOT_DIR}/${vp.name}-${theme}-home.png`, fullPage: false })

        // 2. 进入模块与一节带课文+实验的课程
        await page.locator('.hd-card').first().click()
        const lessonBtn = page.locator('.hd-lesson-btn, .hd-lesson-card, button:has-text("开始学习")').first()
        if (await lessonBtn.isVisible().catch(() => false)) {
          await lessonBtn.click()
        }
        await page.waitForTimeout(300)
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBeTruthy()
        if (theme === 'dark') await assertNoDarkWhiteLeaks(page)
        await page.screenshot({ path: `${SHOT_DIR}/${vp.name}-${theme}-lesson.png`, fullPage: false })

        // 3. 桌面端验证可折叠 AI 伴读双栏
        if (vp.isDesktop) {
          const dockBtn = page.locator('.header-dock-btn')
          if (await dockBtn.isVisible().catch(() => false)) {
            const before = await dockBtn.getAttribute('aria-pressed')
            await dockBtn.click()
            const after = await dockBtn.getAttribute('aria-pressed')
            expect(after).not.toBe(before)
            await dockBtn.click()
          }
        }

        // 4. 全书总目录抽屉
        await page.locator('.outline-open').click()
        await expect(page.locator('.outline-drawer')).toBeVisible()
        if (theme === 'dark') await assertNoDarkWhiteLeaks(page)
        await page.screenshot({ path: `${SHOT_DIR}/${vp.name}-${theme}-outline.png`, fullPage: false })

        expect(errors, '页面不应产生运行时或控制台报错').toEqual([])
      })
    }
  }
})
