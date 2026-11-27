export const pad = (n: number) => String(n).padStart(2, '0')

export const fmtPhone = (p: string) => {
  const m = /^\+7(\d{3})(\d{3})(\d{2})(\d{2})$/.exec(p)
  return m ? `+7 ${m[1]} ${m[2]}-${m[3]}-${m[4]}` : p
}
export const urlOf = (u: string) => (!u ? '' : /^https?:\/\//i.test(u) ? u : 'https://' + u)
export const shortUrl = (u: string) => u.split('?')[0].replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')

export const fmtDT = (v: number | string | undefined) => {
  if (v == null || v === '') return ''
  const d = new Date(v)
  return isNaN(d.getTime()) ? '' : d.toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}
export const fmtDur = (s: number | undefined) => (s == null ? '' : `${Math.floor(s / 60)}:${pad(s % 60)}`)

export const localIso = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
export const tomorrow11 = () => {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  d.setHours(11, 0, 0, 0)
  return localIso(d)
}
export const endOfToday = () => { const d = new Date(); d.setHours(23, 59, 59, 999); return d.getTime() }
export const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime() }
