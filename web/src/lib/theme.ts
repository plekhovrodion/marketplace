export type Theme = 'system' | 'light' | 'dark'
const mq = window.matchMedia('(prefers-color-scheme: dark)')

export function getTheme(): Theme {
  try { const v = localStorage.getItem('theme'); if (v === 'light' || v === 'dark') return v } catch { /* */ }
  return 'system'
}
export function applyTheme(t: Theme = getTheme()) {
  document.documentElement.classList.toggle('dark', t === 'dark' || (t === 'system' && mq.matches))
}
export function setTheme(t: Theme) {
  try { localStorage.setItem('theme', t) } catch { /* */ }
  applyTheme(t)
}
mq.addEventListener('change', () => applyTheme())
