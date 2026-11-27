import type { StatusKey } from './types'

export const STATUSES: { k: Exclude<StatusKey, 'new'>; t: string; key: string }[] = [
  { k: 'noans', t: 'Не дозвонился', key: '1' },
  { k: 'cb', t: 'Перезвонить', key: '2' },
  { k: 'int', t: 'Заинтересован', key: '3' },
  { k: 'sent', t: 'Ссылка отправлена', key: '4' },
  { k: 'no', t: 'Отказ', key: '5' },
  { k: 'dead', t: 'Не работает', key: '6' },
]
export const STATUS_LABEL: Record<StatusKey, string> = {
  new: 'Новый', noans: 'Не дозвонился', cb: 'Перезвонить', int: 'Заинтересован', sent: 'Ссылка отправлена', no: 'Отказ', dead: 'Не работает',
}
export const STATUS_ORDER: Record<StatusKey, number> = { new: 0, cb: 1, noans: 2, int: 3, sent: 4, no: 5, dead: 6 }
// только цветные точки: остальной интерфейс нейтральный
export const STATUS_DOT: Record<StatusKey, string> = {
  new: 'bg-muted-foreground/40', noans: 'bg-amber-500', cb: 'bg-blue-500', int: 'bg-emerald-500',
  sent: 'bg-teal-500', no: 'bg-red-500', dead: 'bg-zinc-500',
}
