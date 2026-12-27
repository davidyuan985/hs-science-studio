export type ThemeMode = 'light' | 'dark'

const THEME_KEY = 'ui-theme'
const THEME_META_COLOR: Record<ThemeMode, string> = {
  light: '#f3f8f4',
  dark: '#171411',
}

export function readTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    /* ignore storage errors */
  }
  return 'light'
}

export function applyTheme(theme: ThemeMode): void {
  document.documentElement.dataset.theme = theme
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', THEME_META_COLOR[theme])
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {
    /* ignore storage errors */
  }
}
