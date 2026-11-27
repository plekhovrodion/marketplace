import type { CallMap, CallState, Club, Filters, SortKey, StatusKey } from './types'
import { STATUS_ORDER } from './statuses'
import { endOfToday, startOfToday } from './format'

export const freshFilters = (): Filters => ({
  q: '', st: [], cat: [], rub: '', rel: [], wave: [], has: [], chain: 'any',
  chmin: '', rtmin: '', rvmin: '', rvmax: '', adr: '', by: '', trmin: '', note: false, last: '',
})

export const cats = (c: Club) => (c.cat || 'не определена').split(' | ')
export const primaryCat = (c: string) => (c || '').split(' | ')[0] || 'не определена'
export const gkey = (c: Club) => c.n.toLowerCase().replace(/\s+/g, ' ').trim()
export const stOf = (calls: CallMap, id: string): StatusKey => calls[id]?.st || 'new'
export const cbTime = (d: CallState | undefined): number | null => {
  if (!d?.cb) return null
  const t = new Date(d.cb).getTime()
  return isNaN(t) ? null : t
}

export const HAS: [string, string, (c: Club) => unknown][] = [
  ['ph', 'Телефон', c => c.ph.length], ['em', 'Email', c => c.em.length], ['site', 'Сайт', c => c.site],
  ['vk', 'ВКонтакте', c => c.vk], ['tg', 'Telegram', c => c.tg], ['wa', 'WhatsApp', c => c.wa], ['hrs', 'Режим работы', c => c.hrs],
]

export function activeCount(F: Filters): number {
  let n = 0
  if (F.st.length) n++
  if (F.cat.length) n++
  if (F.rub) n++
  if (F.rel.length) n++
  if (F.wave.length) n++
  if (F.has.length) n++
  if (F.chain !== 'any') n++
  if (F.chmin !== '') n++
  if (F.rtmin !== '') n++
  if (F.rvmin !== '' || F.rvmax !== '') n++
  if (F.adr) n++
  if (F.by) n++
  if (F.trmin !== '') n++
  if (F.note) n++
  if (F.last) n++
  return n
}

function matches(c: Club, F: Filters, calls: CallMap, q: string, t0: number, e: number): boolean {
  const d = calls[c.id]
  const s: StatusKey = d?.st || 'new'
  if (F.st.length) {
    let ok = false
    for (const k of F.st) {
      if (k === 'due') { if (s === 'cb' && (cbTime(d) ?? 0) <= e) { ok = true; break } }
      else if (k === s) { ok = true; break }
    }
    if (!ok) return false
  }
  if (F.cat.length && !cats(c).some(x => F.cat.includes(x))) return false
  if (F.rub && !(';' + c.rub + ';').includes(';' + F.rub + ';')) return false
  if (F.rel.length && !F.rel.includes(c.rel)) return false
  if (F.wave.length && !F.wave.includes(String(c.w))) return false
  for (const h of F.has) { const def = HAS.find(x => x[0] === h); if (def && !def[2](c)) return false }
  if (F.chain === 'single' && c.ch > 1) return false
  if (F.chain === 'chain' && c.ch < 3) return false
  if (F.chmin !== '' && c.ch < Number(F.chmin)) return false
  if (F.rtmin !== '' && (c.rt == null || c.rt < Number(F.rtmin))) return false
  if (F.rvmin !== '' && c.rv < Number(F.rvmin)) return false
  if (F.rvmax !== '' && c.rv > Number(F.rvmax)) return false
  if (F.adr && !c.adr.toLowerCase().includes(F.adr.toLowerCase())) return false
  if (F.by && d?.by !== F.by) return false
  if (F.trmin !== '' && (d?.tries || 0) < Number(F.trmin)) return false
  if (F.note && !(d?.note && d.note.trim())) return false
  if (F.last) {
    const at = d?.at || 0
    if (F.last === 'never' && at) return false
    if (F.last === 'today' && at < t0) return false
    if (F.last === '7d' && (!at || at < t0 - 6 * 864e5)) return false
    if (F.last === 'old' && (!at || at >= t0 - 6 * 864e5)) return false
  }
  if (q) {
    const hay = (c.n + ' ' + c.adr + ' ' + c.ph.join(' ') + ' ' + c.rub + ' ' + c.em.join(' ') + ' ' + (d?.note || '') + ' ' + (d?.contact || '')).toLowerCase()
    if (!hay.includes(q)) return false
  }
  return true
}

type Val = string | number | null
export interface Col {
  k: string          // ключ сортировки и колонки
  t: string          // заголовок
  w: number          // ширина, px (при шрифте 18px)
  s?: boolean        // строковое сравнение
  d: 1 | -1          // направление по умолчанию
  val: (c: Club, calls: CallMap) => Val
  def: boolean       // показывается по умолчанию
}
export const COLUMNS: Col[] = [
  { k: 'st', t: 'Статус', w: 170, d: 1, def: true, val: (c, m) => STATUS_ORDER[stOf(m, c.id)] },
  { k: 'n', t: 'Название', w: 300, d: 1, s: true, def: true, val: c => c.n.toLowerCase() },
  { k: 'cat', t: 'Категория', w: 170, d: 1, s: true, def: true, val: c => primaryCat(c.cat) },
  { k: 'rt', t: 'Рейтинг', w: 100, d: -1, def: true, val: c => c.rt },
  { k: 'rv', t: 'Отзывов', w: 100, d: -1, def: true, val: c => c.rv },
  { k: 'ph', t: 'Телефон', w: 190, d: 1, s: true, def: true, val: c => c.ph[0] || null },
  { k: 'adr', t: 'Адрес', w: 320, d: 1, s: true, def: true, val: c => c.adr },
  { k: 'emc', t: 'Email', w: 90, d: -1, def: false, val: c => c.em.length },
  { k: 'ch', t: 'Сеть', w: 90, d: -1, def: false, val: c => c.ch },
  { k: 'rub', t: 'Рубрика', w: 240, d: 1, s: true, def: false, val: c => c.rub },
  { k: 'rel', t: 'A/B', w: 80, d: 1, s: true, def: false, val: c => c.rel },
  { k: 'tries', t: 'Попыток', w: 110, d: -1, def: false, val: (c, m) => m[c.id]?.tries || 0 },
  { k: 'at', t: 'Последний итог', w: 160, d: -1, def: false, val: (c, m) => m[c.id]?.at || null },
  { k: 'cb', t: 'Перезвонить', w: 150, d: 1, def: false, val: (c, m) => cbTime(m[c.id]) },
]
const COLMAP = new Map(COLUMNS.map(c => [c.k, c]))

export function computeView(clubs: Club[], calls: CallMap, F: Filters, sorts: SortKey[]): string[] {
  const q = F.q.trim().toLowerCase(), t0 = startOfToday(), e = endOfToday()
  const out = clubs.filter(c => matches(c, F, calls, q, t0, e))
  const keys = sorts.map(s => ({ col: COLMAP.get(s.k)!, dir: s.dir })).filter(s => s.col)
  out.sort((a, b) => {
    for (const { col, dir } of keys) {
      const x = col.val(a, calls), y = col.val(b, calls)
      if (x == null && y == null) continue
      if (x == null) return 1
      if (y == null) return -1
      const r = col.s ? String(x).localeCompare(String(y), 'ru') : x < y ? -1 : x > y ? 1 : 0
      if (r) return r * dir
    }
    return a.pr - b.pr
  })
  return out.map(c => c.id)
}

export function dueCount(clubs: Club[], calls: CallMap): number {
  const e = endOfToday()
  let n = 0
  for (const c of clubs) if (stOf(calls, c.id) === 'cb' && (cbTime(calls[c.id]) ?? 0) <= e) n++
  return n
}

const csvCell = (x: unknown) => {
  const s = String(x ?? '')
  return /[",;\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
}
export function toCsv(ids: string[], byId: Map<string, Club>, calls: CallMap, statusLabel: Record<string, string>): string {
  const rows: unknown[][] = [['Приоритет', 'Название', 'Категории', 'Релевантность', 'Рубрики 2ГИС', 'Адрес', 'Телефоны', 'Email', 'Сайт', 'ВКонтакте', 'Telegram', 'WhatsApp', 'Рейтинг', 'Отзывов', 'Точек сети', 'Статус', 'Кто звонил', 'Когда', 'Попыток', 'Перезвонить', 'Контактное лицо', 'Email подтверждён', 'Комментарий', 'Код кружка']]
  for (const id of ids) {
    const c = byId.get(id)!, d = calls[id] || {}
    rows.push([c.pr, c.n, c.cat, c.rel, c.rub, c.adr, c.ph.join(' '), c.em.join(' '), c.site, c.vk, c.tg, c.wa, c.rt ?? '', c.rv, c.ch,
      statusLabel[d.st || 'new'], d.by || '', d.at ? new Date(d.at).toLocaleString('ru-RU') : '', d.tries || '', d.cb || '', d.contact || '', d.mail || '', d.note || '', '2GIS-' + id])
  }
  return '﻿' + rows.map(r => r.map(csvCell).join(';')).join('\r\n')
}
