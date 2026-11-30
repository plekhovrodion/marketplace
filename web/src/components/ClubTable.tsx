import { memo, useEffect, useRef } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { ArrowDownIcon, ArrowUpIcon, Settings2Icon } from 'lucide-react'
import type { CallMap, Club, SortKey } from '@/lib/types'
import { COLUMNS, cbTime, primaryCat, stOf, type Col } from '@/lib/logic'
import { STATUS_LABEL } from '@/lib/statuses'
import { fmtDT, fmtPhone } from '@/lib/format'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { StatusDot } from './StatusDot'
import { cn } from '@/lib/utils'

const ROW = 56

function cell(col: Col, c: Club, calls: CallMap, gs: number): React.ReactNode {
  switch (col.k) {
    case 'st': { const s = stOf(calls, c.id); return <span className="flex items-center gap-2"><StatusDot s={s} />{STATUS_LABEL[s]}</span> }
    case 'n': return <span className="font-bold">{c.n}{gs > 1 && <span className="ml-2 font-normal text-muted-foreground">сеть · {gs}</span>}</span>
    case 'cat': return primaryCat(c.cat)
    case 'rt': return c.rt != null ? c.rt.toFixed(1) : ''
    case 'rv': return c.rv || ''
    case 'ph': return c.ph[0] ? fmtPhone(c.ph[0]) : <span className="text-muted-foreground">нет</span>
    case 'adr': return c.adr
    case 'emc': return c.em.length || ''
    case 'ch': return c.ch > 1 ? c.ch : ''
    case 'rub': return c.rub.replace(/;/g, ', ')
    case 'rel': return c.rel
    case 'tries': return calls[c.id]?.tries || ''
    case 'at': return fmtDT(calls[c.id]?.at)
    case 'cb': { const t = cbTime(calls[c.id]); return t ? fmtDT(t) : '' }
  }
  return ''
}

interface Props {
  ids: string[]
  byId: Map<string, Club>
  calls: CallMap
  cols: Col[]
  sorts: SortKey[]
  onSort: (k: string, multi: boolean) => void
  selected: string | null
  onSelect: (id: string) => void
  scrollTick: number
  groupSize: Map<string, number>
  colKeys: string[]
  onCols: (keys: string[]) => void
}

function ClubTableImpl({ ids, byId, calls, cols, sorts, onSort, selected, onSelect, scrollTick, groupSize, colKeys, onCols }: Props) {
  const parent = useRef<HTMLDivElement>(null)
  const v = useVirtualizer({ count: ids.length, getScrollElement: () => parent.current, estimateSize: () => ROW, overscan: 12 })
  useEffect(() => {
    if (!selected) return
    const i = ids.indexOf(selected)
    if (i >= 0) v.scrollToIndex(i, { align: 'auto' })
    // прокрутка только по явному запросу (клавиатура), а не при каждом клике мышью
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrollTick])

  const items = v.getVirtualItems()
  const top = items.length ? items[0].start : 0
  const bottom = items.length ? v.getTotalSize() - items[items.length - 1].end : 0
  const width = cols.reduce((a, c) => a + c.w, 0) + 72

  return (
    <div className="h-full" data-tour="table">
    <ScrollArea viewportRef={parent} horizontal className="h-full">
      <Table className="table-fixed" style={{ width: '100%', minWidth: width }}>
        <colgroup>{cols.map(c => <col key={c.k} style={{ width: c.w }} />)}<col style={{ width: 72 }} /></colgroup>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {cols.map(c => {
              const i = sorts.findIndex(s => s.k === c.k)
              return (
                <TableHead key={c.k} className="sticky top-0 z-10 h-10 cursor-pointer bg-card select-none" onClick={e => onSort(c.k, e.shiftKey)}>
                  <span className="inline-flex items-center gap-1">
                    {c.t}
                    {i >= 0 && (sorts[i].dir === 1 ? <ArrowUpIcon className="size-3.5" /> : <ArrowDownIcon className="size-3.5" />)}
                    {i >= 0 && sorts.length > 1 && <span className="text-xs text-muted-foreground">{i + 1}</span>}
                  </span>
                </TableHead>
              )
            })}
            <TableHead className="sticky top-0 right-0 z-20 h-12 bg-card p-0">
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="secondary" size="icon" title="Колонки" aria-label="Колонки" className="mx-auto" />}>
        <Settings2Icon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {COLUMNS.map(c => (
          <DropdownMenuCheckboxItem key={c.k} checked={colKeys.includes(c.k)} closeOnClick={false}
            onCheckedChange={on => {
              const next = on ? COLUMNS.filter(x => colKeys.includes(x.k) || x.k === c.k).map(x => x.k) : colKeys.filter(k => k !== c.k)
              if (next.length) onCols(next)
            }}>{c.t}</DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {top > 0 && <tr style={{ height: top }} />}
          {items.map(it => {
            const c = byId.get(ids[it.index])!
            return (
              <TableRow
                key={c.id}
                data-state={selected === c.id ? 'selected' : undefined}
                className={cn('cursor-pointer', selected === c.id && 'bg-muted')}
                style={{ height: ROW }}
                onClick={() => onSelect(c.id)}
              >
                {cols.map(col => <TableCell key={col.k} className="truncate">{cell(col, c, calls, groupSize.get(c.id) || 0)}</TableCell>)}
                <TableCell className="p-0" />
              </TableRow>
            )
          })}
          {bottom > 0 && <tr style={{ height: bottom }} />}
        </TableBody>
      </Table>
      {ids.length === 0 && <p className="p-8 text-center text-muted-foreground">Ничего не найдено.</p>}
    </ScrollArea>
    </div>
  )
}

export const ClubTable = memo(ClubTableImpl)
