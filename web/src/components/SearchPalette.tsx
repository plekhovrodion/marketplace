import { useMemo, useState } from 'react'
import { ListIcon } from 'lucide-react'
import type { CallMap, Club } from '@/lib/types'
import { computeView, freshFilters, stOf } from '@/lib/logic'
import { fmtPhone } from '@/lib/format'
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { StatusDot } from './StatusDot'

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  clubs: Club[]
  byId: Map<string, Club>
  calls: CallMap
  onPick: (id: string) => void
  onQuery: (q: string) => void
}

export function SearchPalette({ open, onOpenChange, clubs, byId, calls, onPick, onQuery }: Props) {
  const [q, setQ] = useState('')
  const close = () => { onOpenChange(false); setQ('') }
  const found = useMemo(() => {
    if (q.trim().length < 2) return []
    return computeView(clubs, calls, { ...freshFilters(), st: [], q }, []).slice(0, 30)
  }, [q, clubs, calls])
  const needle = q.trim().toLowerCase()

  return (
    <CommandDialog open={open} onOpenChange={o => { onOpenChange(o); if (!o) setQ('') }}>
      <Command shouldFilter={false}>
        <CommandInput value={q} onValueChange={setQ} placeholder="Название, адрес, телефон или итог звонка" />
        <CommandList>
          <CommandEmpty>Ничего не найдено</CommandEmpty>
          {needle.length >= 2 && (
            <CommandGroup heading="Список">
              <CommandItem value="apply" onSelect={() => { onQuery(q.trim()); close() }}><ListIcon /> Показать в списке всё по «{q.trim()}»</CommandItem>
            </CommandGroup>
          )}
          {found.length > 0 && (
            <CommandGroup heading="Кружки">
              {found.map(id => {
                const c = byId.get(id)!
                return (
                  <CommandItem key={id} value={id} onSelect={() => { onPick(id); close() }}>
                    <StatusDot s={stOf(calls, id)} />
                    <span className="max-w-[45%] shrink-0 truncate font-bold">{c.n}</span>
                    <span className="truncate text-muted-foreground">{c.adr}</span>
                    {c.ph[0] && <span className="ml-auto shrink-0 text-muted-foreground">{fmtPhone(c.ph[0])}</span>}
                  </CommandItem>
                )
              })}
            </CommandGroup>
          )}
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
