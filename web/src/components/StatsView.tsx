import { useMemo } from 'react'
import type { CallMap, Club, StatusKey } from '@/lib/types'
import { STATUSES, STATUS_DOT, STATUS_LABEL } from '@/lib/statuses'
import { dueCount, primaryCat, stOf } from '@/lib/logic'
import { startOfToday } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ScrollArea } from '@/components/ui/scroll-area'

const DAYS = 14
const DAY = 864e5
const POSITIVE: StatusKey[] = ['int', 'sent']
const nf = (n: number) => n.toLocaleString('ru-RU')

function Card({ title, hint, className, children }: { title: string; hint?: string; className?: string; children: React.ReactNode }) {
  return (
    <section className={cn('flex flex-col gap-5 rounded-2xl bg-card p-6', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-bold">{title}</h2>
        {hint && <span className="text-sm text-muted-foreground">{hint}</span>}
      </div>
      {children}
    </section>
  )
}

function Kpi({ k, v, sub, bar }: { k: string; v: string; sub?: string; bar?: number }) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-card p-6">
      <span className="text-sm text-muted-foreground">{k}</span>
      <span className="text-4xl leading-none font-bold">{v}</span>
      {bar != null ? (
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary" style={{ width: Math.max(bar > 0 ? 2 : 0, Math.min(100, bar)) + '%' }} />
        </div>
      ) : null}
      {sub && <span className="text-sm text-muted-foreground">{sub}</span>}
    </div>
  )
}

export function StatsView({ clubs, calls }: { clubs: Club[]; calls: CallMap }) {
  const s = useMemo(() => {
    const t0 = startOfToday()
    const by: Record<string, number> = { new: 0 }
    const catAll = new Map<string, number>(), catDone = new Map<string, number>()
    for (const c of clubs) {
      const k = stOf(calls, c.id)
      by[k] = (by[k] || 0) + 1
      const cat = primaryCat(c.cat)
      catAll.set(cat, (catAll.get(cat) || 0) + 1)
      if (k !== 'new') catDone.set(cat, (catDone.get(cat) || 0) + 1)
    }
    // звонки по дням: всего и результативные
    const days = Array.from({ length: DAYS }, (_, i) => ({ t: t0 - (DAYS - 1 - i) * DAY, all: 0, good: 0 }))
    // считаем кружки, а не нажатия: за день берём последний итог по каждому кружку
    let today = 0
    const ops = new Map<string, { week: number; today: number }>()
    for (const d of Object.values(calls)) {
      const last = new Map<number, { st: StatusKey; by: string }>()
      for (const r of d.calls || []) {
        const i = Math.floor((r.t - days[0].t) / DAY)
        if (i >= 0 && i < DAYS) last.set(i, { st: r.st, by: r.by })
      }
      for (const [i, { st, by: who }] of last) {
        days[i].all++
        if (POSITIVE.includes(st)) days[i].good++
        if (i === DAYS - 1) today++
        const o = ops.get(who || 'без имени') ?? { week: 0, today: 0 }
        o.week++
        if (i === DAYS - 1) o.today++
        ops.set(who || 'без имени', o)
      }
    }
    const cats = [...catAll.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)
      .map(([name, all]) => ({ name, all, done: catDone.get(name) || 0 }))
    const done = clubs.length - by.new
    const good = (by.int || 0) + (by.sent || 0)
    return { ops: [...ops.entries()].sort((a, b) => b[1].week - a[1].week), by, days, cats, today, done, good, due: dueCount(clubs, calls), maxDay: Math.max(1, ...days.map(d => d.all)) }
  }, [clubs, calls])

  const total = clubs.length
  const statuses = STATUSES.map(x => x.k)
  const doneCount = Math.max(1, s.done)

  return (
    <ScrollArea className="min-h-0 flex-1"><div className="px-6 pb-6">
      <div className="mx-auto flex max-w-6xl flex-col gap-4">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Kpi k="Обработано сегодня" v={nf(s.today)} />
          <Kpi k="Обработано" v={nf(s.done)} sub={`из ${nf(total)} · ${total ? ((s.done / total) * 100).toFixed(1) : 0}%`} bar={total ? (s.done / total) * 100 : 0} />
          <Kpi k="Заинтересованы и ссылка" v={nf(s.good)} sub={s.done ? `${Math.round((s.good / s.done) * 100)}% от обработанных` : 'пока нет данных'} bar={s.done ? (s.good / s.done) * 100 : 0} />
          <Kpi k="Перезвонить сегодня" v={nf(s.due)} />
        </div>

        <Card title="Обработано по дням" hint={`последние ${DAYS} дней`}>
          <div className="flex h-56 items-end gap-2">
            {s.days.map((d, i) => {
              const h = (d.all / s.maxDay) * 100
              const g = d.all ? (d.good / d.all) * 100 : 0
              const date = new Date(d.t)
              return (
                <div key={i} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                  title={`${date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}: ${d.all} кружков, из них заинтересованы или ссылка: ${d.good}`}>
                  <span className="text-xs text-muted-foreground">{d.all || ''}</span>
                  <div className="flex w-full flex-1 items-end">
                    <div className="relative w-full overflow-hidden rounded-t-xl rounded-b-md bg-muted-foreground/25 transition-colors group-hover:bg-muted-foreground/40"
                      style={{ height: d.all ? Math.max(h, 3) + '%' : '3%', opacity: d.all ? 1 : 0.4 }}>
                      <div className="absolute inset-x-0 bottom-0 bg-primary" style={{ height: g + '%' }} />
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">{date.getDate()}</span>
                </div>
              )
            })}
          </div>
          <div className="flex gap-5 text-sm text-muted-foreground">
            <span className="flex items-center gap-2"><i className="size-3 rounded-sm bg-muted-foreground/25" /> все итоги</span>
            <span className="flex items-center gap-2"><i className="size-3 rounded-sm bg-primary" /> заинтересованы или ссылка</span>
          </div>
        </Card>

        {s.ops.length > 0 && (
          <Card title="По операторам" hint={`последние ${DAYS} дней`}>
            <ul className="flex flex-col gap-4">
              {s.ops.map(([name, o]) => (
                <li key={name} className="flex flex-col gap-1.5">
                  <div className="flex justify-between gap-3">
                    <span>{name}</span>
                    <span className="text-muted-foreground">сегодня {nf(o.today)} · всего {nf(o.week)}</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary" style={{ width: (o.week / s.ops[0][1].week) * 100 + '%' }} />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="Итоги звонков" hint={`${nf(s.done)} обработано`}>
            <div className="flex h-4 overflow-hidden rounded-full bg-muted">
              {statuses.map(k => (s.by[k] ? <div key={k} className={STATUS_DOT[k]} style={{ width: (s.by[k] / doneCount) * 100 + '%' }} title={`${STATUS_LABEL[k]}: ${s.by[k]}`} /> : null))}
            </div>
            <ul className="flex flex-col gap-3">
              {statuses.map(k => {
                const n = s.by[k] || 0
                return (
                  <li key={k} className="flex items-center gap-3">
                    <i className={cn('size-2.5 shrink-0 rounded-full', STATUS_DOT[k])} />
                    <span className="flex-1">{STATUS_LABEL[k]}</span>
                    <span className="font-bold">{nf(n)}</span>
                    <span className="w-12 text-right text-muted-foreground">{s.done ? Math.round((n / doneCount) * 100) + '%' : '—'}</span>
                  </li>
                )
              })}
              <li className="flex items-center gap-3 border-t pt-3 text-muted-foreground">
                <i className={cn('size-2.5 shrink-0 rounded-full', STATUS_DOT.new)} />
                <span className="flex-1">Ещё не звонили</span>
                <span>{nf(s.by.new || 0)}</span>
                <span className="w-12" />
              </li>
            </ul>
          </Card>

          <Card title="По категориям" hint="обработано из всех">
            <ul className="flex flex-col gap-4">
              {s.cats.map(c => (
                <li key={c.name} className="flex flex-col gap-1.5">
                  <div className="flex justify-between gap-3">
                    <span>{c.name}</span>
                    <span className="text-muted-foreground">{nf(c.done)} / {nf(c.all)}</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary" style={{ width: Math.max(c.done ? 2 : 0, (c.done / c.all) * 100) + '%' }} />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div></ScrollArea>
  )
}
