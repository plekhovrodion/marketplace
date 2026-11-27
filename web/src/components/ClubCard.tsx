import { useEffect, useRef, useState } from 'react'
import { PhoneIcon, XIcon } from 'lucide-react'
import type { CallMap, CallState, Club, StatusKey } from '@/lib/types'
import { tomorrow11 } from '@/lib/format'
import { STATUSES, STATUS_LABEL } from '@/lib/statuses'
import { cats, stOf } from '@/lib/logic'
import { fmtDT, fmtDur, fmtPhone, shortUrl, urlOf } from '@/lib/format'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { CopyButton } from './CopyButton'
import { StatusDot } from './StatusDot'
import { cn } from '@/lib/utils'

const REL_HELP = {
  A: 'A: в названии или рубрике видно, что это для детей',
  B: 'B: подходящая рубрика, но «для детей» не подтверждено названием',
}

interface Props {
  club: Club
  call: CallState
  onStartCall: (phone: string) => void
  onStatus: (k: Exclude<StatusKey, 'new'>, cb?: string) => void
  branches: Club[]
  calls: CallMap
  onPick: (id: string) => void
  onSave: (patch: Partial<CallState>) => void
  onClose?: () => void
}

export function ClubCard({ club: c, call, onStartCall, onStatus, onSave, onClose, branches, calls, onPick }: Props) {
  const [resOpen, setResOpen] = useState(false)
  const [pickCb, setPickCb] = useState(false)
  const [cbVal, setCbVal] = useState('')
  const s: StatusKey = call.st || 'new'
  // текстовые поля правим локально и сохраняем с задержкой, чтобы не писать на каждую букву
  const [note, setNote] = useState(call.note || '')
  const [contact, setContact] = useState(call.contact || '')
  const [mail, setMail] = useState(call.mail || '')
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

  const history = (call.calls || []).slice().reverse()
  const site = urlOf(c.site), vk = urlOf(c.vk), tg = urlOf(c.tg)
  const tpl = `Здравствуйте! Это Учи.ру. Запускаем маркетплейс детских кружков в Москве: родители находят занятия рядом с домом и оставляют заявку напрямую вам. Чтобы «${c.n}» появился в каталоге, нужно заполнить профиль по ссылке: {ссылка}. Это около 10 минут. Если будут вопросы, ответьте на это сообщение.`

  return (
    <div className="flex h-full flex-col">
    <div className="flex flex-1 flex-col gap-7 overflow-auto p-6">
      {onClose && <Button variant="ghost" size="sm" className="self-start" onClick={onClose}><XIcon /> Закрыть</Button>}

      <header className="flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-xl leading-tight font-bold [overflow-wrap:anywhere]">{c.n}</h2>
          <Badge variant="outline" className="mt-1 shrink-0 gap-1.5">
            <StatusDot s={s} />{STATUS_LABEL[s]}{s === 'cb' && call.cb ? ` · ${fmtDT(call.cb)}` : ''}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          {cats(c).join(', ')}
          {c.rt != null && ` · ★ ${c.rt.toFixed(1)} (${c.rv})`}
          {c.ch > 1 && ` · сеть, ${c.ch} точек`}
          {' · '}
          <Tooltip>
            <TooltipTrigger render={<span className="cursor-help underline decoration-dotted underline-offset-2" />}>{c.rel}</TooltipTrigger>
            <TooltipContent>{REL_HELP[c.rel]}</TooltipContent>
          </Tooltip>
        </p>
        {c.adr && <p className="text-sm">{c.adr}</p>}
        <dl className="mt-4 flex flex-col gap-3 rounded-xl border p-4 text-sm">
          <Row k="Режим работы">{c.hrs || '—'}</Row>
          <Row k="Сайт">{site ? <a href={site} target="_blank" rel="noopener noreferrer">{shortUrl(site)}</a> : '—'}</Row>
          {vk && <Row k="ВКонтакте"><a href={vk} target="_blank" rel="noopener noreferrer">{shortUrl(vk)}</a></Row>}
          {tg && <Row k="Telegram"><a href={tg} target="_blank" rel="noopener noreferrer">{shortUrl(tg)}</a></Row>}
          {c.wa && <Row k="WhatsApp"><a href={'https://wa.me/' + c.wa.replace(/\D/g, '')} target="_blank" rel="noopener noreferrer">+{c.wa}</a></Row>}
          <Row k="Email из базы">
            {c.em.length ? c.em.map(e => <div key={e} className="flex items-center gap-1"><span className="[overflow-wrap:anywhere]">{e}</span><CopyButton text={e} label="Копировать email" /></div>) : '—'}
          </Row>
          {c.lat != null && c.lon != null && (
            <Row k="Карта"><a href={`https://yandex.ru/maps/?pt=${c.lon},${c.lat}&z=16&l=map`} target="_blank" rel="noopener noreferrer">Открыть в Яндекс Картах</a></Row>
          )}
          <Row k="Рубрики">{(c.rub || '—').replace(/;/g, ', ')}</Row>
        </dl>
      </header>

      <section data-tour="phone" className="flex flex-col gap-3">
        {c.ph.length === 0 && <p className="text-sm text-muted-foreground">Телефона нет, пишите на email или в мессенджер.</p>}
        {c.ph.map(p => (
          <div key={p} className="flex items-center gap-1">
            <a
              href={'tel:' + p}
              onClick={() => onStartCall(p)}
              className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'h-12 flex-1 justify-start gap-2 px-4 text-base font-bold')}
            >
              <PhoneIcon /> {fmtPhone(p)}
            </a>
            <CopyButton text={p} label="Копировать номер" />
          </div>
        ))}
      </section>


      <section className="flex flex-col gap-1.5">
        <Label htmlFor="note">Комментарий</Label>
        <Textarea id="note" rows={3} placeholder="Что сказали, возражения, когда удобно звонить" value={note}
          onChange={e => { setNote(e.target.value); edit({ note: e.target.value }) }} />
      </section>

      <Accordion>
        <AccordionItem value="contact">
          <AccordionTrigger>Контактное лицо и email для ссылки</AccordionTrigger>
          <AccordionContent className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="contact">С кем говорили</Label>
              <Input id="contact" value={contact} onChange={e => { setContact(e.target.value); edit({ contact: e.target.value }) }} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="mail">Email, куда слать ссылку</Label>
              <Input id="mail" type="email" value={mail} onChange={e => { setMail(e.target.value); edit({ mail: e.target.value }) }} />
            </div>
          </AccordionContent>
        </AccordionItem>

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

        <AccordionItem value="history">
          <AccordionTrigger>История звонков{history.length ? ` (${history.length})` : ''}</AccordionTrigger>
          <AccordionContent>
            {history.length === 0 ? <p className="text-muted-foreground">Пока звонков не было.</p> : (
              <ul className="flex flex-col gap-1">
                {history.map((h, i) => (
                  <li key={i} className="flex justify-between gap-2 border-b py-1 last:border-0">
                    <span>{fmtDT(h.t)} · {STATUS_LABEL[h.st] ?? h.st}</span>
                    <span className="text-muted-foreground">{[h.dur != null ? fmtDur(h.dur) : '', h.by].filter(Boolean).join(' · ')}</span>
                  </li>
                ))}
              </ul>
            )}
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="script">
          <AccordionTrigger>Скрипт разговора</AccordionTrigger>
          <AccordionContent className="flex flex-col gap-3">
            <p><b>1. Открытие.</b> «Здравствуйте! Меня зовут …, я из Учи.ру. Мы делаем маркетплейс детских кружков для родителей. Подскажите, вы ведёте занятия для детей?»</p>
            <p><b>2. Проверить.</b> Кружок работает? Какие направления и возраст? Есть ли пробное занятие?</p>
            <p><b>3. Предложение.</b> «Показываем ваш кружок родителям, которые ищут занятия рядом, и передаём вам их заявки. Платите только за подтверждённые заявки. Заполнить профиль можно по ссылке за 10 минут».</p>
            <p><b>4. Закрепить.</b> «Куда отправить ссылку: на email или в мессенджер?» Записать контакт и имя.</p>
            <div className="relative rounded-lg border bg-muted/40 p-3 pr-11 [overflow-wrap:anywhere]">
              {tpl}
              <span className="absolute top-1 right-1"><CopyButton text={tpl} label="Копировать сообщение" /></span>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
      <section data-tour="actions" className="border-t p-4">
        <Button size="lg" className="w-full gap-2" onClick={() => { setPickCb(false); setCbVal(call.cb || tomorrow11()); setResOpen(true) }}>
          Обработан
        </Button>
      </section>

      <Dialog open={resOpen} onOpenChange={setResOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Итог звонка</DialogTitle>
            <DialogDescription>
              {c.n}{branches.length > 1 ? `. Итог получат все точки сети (${branches.length}).` : ''}
            </DialogDescription>
          </DialogHeader>
          {!pickCb ? (
            <div className="flex flex-col gap-2">
              {STATUSES.map(x => (
                <Button key={x.k} variant={s === x.k ? 'secondary' : 'outline'} className="h-12 justify-start gap-2"
                  onClick={() => {
                    if (x.k === 'cb') { setPickCb(true); return }
                    flush(); onStatus(x.k); setResOpen(false)
                  }}>
                  <StatusDot s={x.k} />{x.t}
                </Button>
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <Label htmlFor="cb">Перезвонить в</Label>
              <Input id="cb" type="datetime-local" value={cbVal} onChange={e => setCbVal(e.target.value)} />
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setPickCb(false)}>Назад</Button>
                <Button onClick={() => { flush(); onStatus('cb', cbVal || tomorrow11()); setResOpen(false) }}>Сохранить</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{k}</dt>
      <dd className="[overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}
