import { useEffect, useRef, useState } from 'react'
import { PencilIcon, XIcon } from 'lucide-react'
import type { CallMap, CallState, Club, ClubOverride, StatusKey } from '@/lib/types'
import { tomorrow11 } from '@/lib/format'
import { STATUSES } from '@/lib/statuses'
import { stOf } from '@/lib/logic'
import { fmtDT, fmtPhone, shortUrl, urlOf } from '@/lib/format'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { CopyButton } from './CopyButton'
import { StatusDot } from './StatusDot'
import { cn } from '@/lib/utils'

interface Props {
  club: Club
  call: CallState
  onStartCall: (phone: string) => void
  onStatus: (k: StatusKey, cb?: string) => void
  branches: Club[]
  calls: CallMap
  onPick: (id: string) => void
  onSave: (patch: Partial<CallState>) => void
  onClose?: () => void
}

export function ClubCard({ club: base, call, onStartCall, onStatus, onSave, onClose, branches, calls, onPick }: Props) {
  const c: Club = call.ov ? { ...base, ...call.ov } : base
  const [resOpen, setResOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [form, setForm] = useState<Record<string, string>>({})
  const [cbVal, setCbVal] = useState('')
  const s: StatusKey = call.st || 'new'
  // текстовые поля правим локально и сохраняем с задержкой, чтобы не писать на каждую букву
  const [note, setNote] = useState(call.note || '')
  const pending = useRef<Partial<CallState>>({})
  const timer = useRef<number>(0)
  const saveRef = useRef(onSave); saveRef.current = onSave

  const flush = () => {
    clearTimeout(timer.current)
    if (Object.keys(pending.current).length) { saveRef.current(pending.current); pending.current = {} }
  }
  const edit = (patch: Partial<CallState>) => {
    Object.assign(pending.current, patch)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(flush, 600)
  }
  useEffect(() => flush, []) // eslint-disable-line react-hooks/exhaustive-deps

  const lines = (v: string) => v.split('\n').map(x => x.trim()).filter(Boolean)
  const openEdit = () => {
    setForm({ n: c.n, adr: c.adr, hrs: c.hrs, ph: c.ph.join('\n'), em: c.em.join('\n'), site: c.site, vk: c.vk, tg: c.tg, wa: c.wa })
    setEditOpen(true)
  }
  const saveEdit = () => {
    const ov: ClubOverride = {
      n: form.n.trim() || base.n, adr: form.adr.trim(), hrs: form.hrs.trim(), ph: lines(form.ph), em: lines(form.em),
      site: form.site.trim(), vk: form.vk.trim(), tg: form.tg.trim(), wa: form.wa.trim(),
    }
    flush(); onSave({ ov }); setEditOpen(false)
  }
  const fields: { k: string; t: string; area?: boolean }[] = [
    { k: 'n', t: 'Название' }, { k: 'adr', t: 'Адрес' }, { k: 'hrs', t: 'Режим работы' },
    { k: 'ph', t: 'Телефоны (по одному в строке)', area: true }, { k: 'em', t: 'Электронная почта (по одной в строке)', area: true },
    { k: 'site', t: 'Сайт' }, { k: 'vk', t: 'ВКонтакте' }, { k: 'tg', t: 'Telegram' }, { k: 'wa', t: 'WhatsApp' },
  ]

  const site = urlOf(c.site), vk = urlOf(c.vk), tg = urlOf(c.tg)

  return (
    <div className="flex h-full flex-col">
    <ScrollArea className="min-h-0 flex-1"><div className="flex flex-col gap-7 p-6">
      {onClose && <Button variant="ghost" size="sm" className="self-start" onClick={onClose}><XIcon /> Закрыть</Button>}

      <header className="flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-2xl leading-tight font-bold [overflow-wrap:anywhere]">{c.n}</h2>
          <Button variant="ghost" size="icon" className="-mt-1 -mr-2 shrink-0" title="Редактировать карточку" aria-label="Редактировать карточку" onClick={openEdit}><PencilIcon /></Button>
        </div>
        {(c.rt != null || c.ch > 1) && (
          <p className="text-sm text-muted-foreground">
            {[c.rt != null ? `★ ${c.rt.toFixed(1)} (${c.rv})` : '', c.ch > 1 ? `сеть, ${c.ch} точек` : ''].filter(Boolean).join(' · ')}
          </p>
        )}
        {c.adr && (
          <p className="text-sm">
            <a href={c.lat != null && c.lon != null ? `https://yandex.ru/maps/?pt=${c.lon},${c.lat}&z=16&l=map` : `https://yandex.ru/maps/?text=${encodeURIComponent(c.adr)}`} target="_blank" rel="noopener noreferrer">{c.adr}</a>
          </p>
        )}
        <div className="mt-3 flex items-center gap-2">
          <Select value={s} items={STATUSES_ALL.map(x => ({ value: x.k, label: x.t }))}
            onValueChange={(v) => {
              if (!v || v === s) return
              if (v === 'cb') { setCbVal(call.cb || tomorrow11()); setResOpen(true); return }
              flush(); onStatus(v as StatusKey)
            }}>
            <SelectTrigger className="h-11 w-full text-base">
              <StatusDot s={s} /><SelectValue />
              {s === 'cb' && call.cb && <span className="ml-auto text-muted-foreground">{fmtDT(call.cb)}</span>}
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false} className="w-(--anchor-width)">
              {STATUSES_ALL.map(x => <SelectItem key={x.k} value={x.k}><StatusDot s={x.k} />{x.t}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <dl className="mt-4 flex flex-col divide-y text-base">
          <Row k="Режим работы">{c.hrs || '—'}</Row>
            <Row k="Телефон">
              {c.ph.length ? c.ph.map(p => (
                <div key={p} className="flex items-center gap-1">
                  <a href={'tel:' + p} onClick={() => onStartCall(p)}>{fmtPhone(p)}</a>
                  <CopyButton text={p} label="Копировать номер" />
                </div>
              )) : '—'}
            </Row>
            <Row k="Электронная почта">
              {c.em.length ? c.em.map(e => <div key={e} className="flex items-center gap-1 [overflow-wrap:anywhere]"><a href={`mailto:${e}`}>{e}</a><CopyButton text={e} label="Копировать email" /></div>) : '—'}
            </Row>
            <Row k="Сайт">{site ? <a href={site} target="_blank" rel="noopener noreferrer">{shortUrl(site)}</a> : '—'}</Row>
            {vk && <Row k="ВКонтакте"><a href={vk} target="_blank" rel="noopener noreferrer">{shortUrl(vk)}</a></Row>}
            {tg && <Row k="Telegram"><a href={tg} target="_blank" rel="noopener noreferrer">{shortUrl(tg)}</a></Row>}
            {c.wa && <Row k="WhatsApp"><a href={'https://wa.me/' + c.wa.replace(/\D/g, '')} target="_blank" rel="noopener noreferrer">+{c.wa}</a></Row>}
          <Row k="Рубрики">{(c.rub || '—').replace(/;/g, ', ')}</Row>
        </dl>
      </header>

      <section className="flex flex-col gap-1.5">
        <Label htmlFor="note">Комментарий</Label>
        <Textarea id="note" rows={3} placeholder="Что сказали, возражения, когда удобно звонить" value={note}
          onChange={e => { setNote(e.target.value); edit({ note: e.target.value }) }} />
      </section>

      <Accordion>
        {branches.length > 1 && (
          <AccordionItem value="branches">
            <AccordionTrigger>Точки сети ({branches.length})</AccordionTrigger>
            <AccordionContent>
              <ul className="flex flex-col">
                {branches.map(b => (
                  <li key={b.id}>
                    <button type="button" onClick={() => onPick(b.id)}
                      className={cn('flex w-full items-start gap-2 border-b py-1.5 text-left last:border-0 hover:bg-muted/50', b.id === c.id && 'font-bold')}>
                      <StatusDot s={stOf(calls, b.id)} className="mt-2" />
                      <span className="flex-1 [overflow-wrap:anywhere]">{b.adr || '—'}</span>
                      <span className="text-muted-foreground">{b.ph[0] ? fmtPhone(b.ph[0]) : ''}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
        )}

      </Accordion>
    </div></ScrollArea>

      <Sheet open={editOpen} onOpenChange={setEditOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Редактировать карточку</SheetTitle>
            <SheetDescription>Исправьте неактуальные данные. Правки видят все операторы.</SheetDescription>
          </SheetHeader>
          <ScrollArea className="-mx-6 min-h-0 flex-1">
            <div className="flex flex-col gap-4 px-6">
              {fields.map(f => (
                <div key={f.k} className="flex flex-col gap-1.5">
                  <Label htmlFor={'f-' + f.k}>{f.t}</Label>
                  {f.area
                    ? <Textarea id={'f-' + f.k} rows={3} value={form[f.k] ?? ''} onChange={e => setForm({ ...form, [f.k]: e.target.value })} />
                    : <Input id={'f-' + f.k} value={form[f.k] ?? ''} onChange={e => setForm({ ...form, [f.k]: e.target.value })} />}
                </div>
              ))}
            </div>
          </ScrollArea>
          <SheetFooter>
            <Button variant="ghost" disabled={!call.ov} onClick={() => { onSave({ ov: null }); setEditOpen(false) }}>Вернуть исходные</Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setEditOpen(false)}>Отмена</Button>
              <Button onClick={saveEdit}>Сохранить</Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <Dialog open={resOpen} onOpenChange={setResOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Итог звонка</DialogTitle>
            <DialogDescription>
              {c.n}{branches.length > 1 ? `. Итог получат все точки сети (${branches.length}).` : ''}
            </DialogDescription>
          </DialogHeader>
          {(
            <div className="flex flex-col gap-3">
              <Label htmlFor="cb">Перезвонить в</Label>
              <Input id="cb" type="datetime-local" value={cbVal} onChange={e => setCbVal(e.target.value)} />
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setResOpen(false)}>Отмена</Button>
                <Button onClick={() => { flush(); onStatus('cb', cbVal || tomorrow11()); setResOpen(false) }}>Сохранить</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

const STATUSES_ALL: { k: StatusKey; t: string }[] = [{ k: 'new', t: 'Новый' }, ...STATUSES]

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="py-3 first:pt-0 last:pb-0">
      <dt className="text-sm text-muted-foreground">{k}</dt>
      <dd className="[overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}
