import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDownIcon, LogOutIcon, MoonIcon, SunIcon, SlidersHorizontalIcon, SearchIcon } from 'lucide-react'
import type { CallState, Club, Filters, SortKey, StatusKey } from '@/lib/types'
import { AuthError, getMe, loadAll, loadCities, logout, putSettings, type City, type Me } from '@/lib/api'
import { useCalls } from '@/lib/useCalls'
import { COLUMNS, computeView, freshFilters, gkey } from '@/lib/logic'
import { STATUSES, STATUS_LABEL } from '@/lib/statuses'
import { fmtDur, fmtPhone, tomorrow11 } from '@/lib/format'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Skeleton } from '@/components/ui/skeleton'
import { useDefaultLayout } from 'react-resizable-panels'
import { ClubTable } from '@/components/ClubTable'
import { ClubCard } from '@/components/ClubCard'
import { StatsView } from '@/components/StatsView'
import { getTheme, setTheme, type Theme } from '@/lib/theme'
import { SearchPalette } from '@/components/SearchPalette'
import { Login } from '@/components/Login'

// вкладка «Итоги» скрыта до готовности; включить: true
const SHOW_STATS = false

function AppSkeleton() {
  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between px-6 py-4">
        <Skeleton className="h-8 w-28" />
        <div className="flex gap-2"><Skeleton className="h-9 w-20" /><Skeleton className="size-9" /><Skeleton className="size-9" /></div>
      </header>
      <div className="flex min-h-0 flex-1 gap-3 px-6 pb-6">
        <div className="flex flex-[62] flex-col gap-3 rounded-2xl bg-card p-4">
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="h-4 w-24" /><Skeleton className="h-4 flex-1" /><Skeleton className="h-4 w-16" />
            </div>
          ))}
        </div>
        <div className="flex flex-[38] flex-col gap-4 rounded-2xl bg-card p-6">
          <Skeleton className="h-7 w-3/4" /><Skeleton className="h-4 w-1/3" /><Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-11 w-full" /><Skeleton className="h-16 w-full" /><Skeleton className="h-16 w-full" />
        </div>
      </div>
    </div>
  )
}

const ls = {
  get: (k: string) => { try { return localStorage.getItem(k) } catch { return null } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* нет доступа */ } },
}

export default function App() {
  const [clubs, setClubs] = useState<Club[]>([])
  const [err, setErr] = useState(false)
  const [city, setCity] = useState(() => ls.get('city') || 'moscow')
  const [cities, setCities] = useState<City[]>([])
  const [me, setMe] = useState<Me | null | undefined>(undefined) // undefined: проверяем, null: нужен вход
  const { calls, init, reset, save, saveError } = useCalls(city, () => setMe(null))
  const [F, setF] = useState<Filters>(freshFilters)
  const [sorts, setSorts] = useState<SortKey[]>([])
  const [colKeys, setColKeys] = useState<string[]>(() => {
    try { const v = JSON.parse(ls.get('cols2') || 'null'); if (Array.isArray(v) && v.length) return v } catch { /* */ }
    return COLUMNS.filter(c => c.def).map(c => c.k)
  })
  const group = true
  const [sel, setSel] = useState<string | null>(null)
  const [scrollTick, setScrollTick] = useState(0)
  const [tab, setTab] = useState('call')
  const [palette, setPalette] = useState(false)
  const [theme, setThemeState] = useState<Theme>(getTheme)
  const op = me?.name ?? ''
  const [session, setSession] = useState<{ id: string; phone: string; t0: number } | null>(null)
  const [now, setNow] = useState(Date.now())

  useEffect(() => { getMe().then(setMe).catch(() => setErr(true)) }, [])
  // настройки аккаунта: применяем один раз после входа, затем сохраняем изменения на сервере
  const hydrated = useRef(false)
  const [selMap, setSelMap] = useState<Record<string, string>>({}) // последний открытый кружок по городам
  const selMapRef = useRef(selMap); selMapRef.current = selMap
  useEffect(() => { if (sel) setSelMap(m => (m[city] === sel ? m : { ...m, [city]: sel })) }, [sel]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!me) { hydrated.current = false; return }
    if (hydrated.current) return
    hydrated.current = true
    const st = me.settings
    if (me.auth && st) {
      if (st.city) { setCity(st.city); ls.set('city', st.city) }
      if (st.cols?.length) { setColKeys(st.cols); ls.set('cols2', JSON.stringify(st.cols)) }
      if (st.theme === 'light' || st.theme === 'dark') { setTheme(st.theme); setThemeState(st.theme) }
      if (st.st) setF(f => ({ ...f, st: st.st as StatusKey[] }))
      if (st.sorts) setSorts(st.sorts)
      if (st.sel) { selMapRef.current = st.sel; setSelMap(st.sel) }
    }
  }, [me])
  useEffect(() => {
    if (!me?.auth || !hydrated.current) return
    const t = setTimeout(() => putSettings({ city, cols: colKeys, theme, st: F.st, sorts, sel: selMap }).catch(() => { /* не критично */ }), 600)
    return () => clearTimeout(t)
  }, [me, city, colKeys, theme, F.st, sorts, selMap])
  useEffect(() => { if (me) loadCities().then(setCities).catch(() => { /* список городов необязателен */ }) }, [me])
  useEffect(() => {
    if (!me) return
    let live = true
    setClubs([]); reset(); setSel(null); setErr(false)
    loadAll(city)
      .then(d => { if (!live) return; setClubs(d.clubs); init(city, d.calls, d.now)
        const last = selMapRef.current[city]
        if (last && d.clubs.some(c => c.id === last)) { setSel(last); setScrollTick(x => x + 1) }
      })
      .catch(e => { if (!live) return; if (e instanceof AuthError) setMe(null); else setErr(true) })
    return () => { live = false }
  }, [city, me, init, reset])
  useEffect(() => { if (!session) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [session])

  const byId = useMemo(() => new Map(clubs.map(c => [c.id, c])), [clubs])
  const gk = useMemo(() => new Map(clubs.map(c => [c.id, gkey(c)])), [clubs])
  const members = useMemo(() => {
    const m = new Map<string, Club[]>()
    for (const c of clubs) { const k = gk.get(c.id)!; (m.get(k) ?? m.set(k, []).get(k)!).push(c) }
    for (const [k, v] of m) if (v.length < 2) m.delete(k)
    return m
  }, [clubs, gk])
  const ids0 = useMemo(() => computeView(clubs, calls, F, sorts), [clubs, calls, F, sorts])
  const ids = useMemo(() => {
    if (!group) return ids0
    const seen = new Set<string>(), out: string[] = []
    for (const id of ids0) {
      const k = gk.get(id)!
      if (members.has(k)) { if (seen.has(k)) continue; seen.add(k) }
      out.push(id)
    }
    return out
  }, [ids0, group, members, gk])
  const groupSize = useMemo(() => {
    const m = new Map<string, number>()
    if (group) for (const id of ids) { const n = members.get(gk.get(id)!)?.length; if (n) m.set(id, n) }
    return m
  }, [ids, group, members, gk])
  // порядок строк не меняем «на лету»: после итога кружок остаётся на месте, пока не поменяются фильтры
  const frozen = useRef<string[]>([])
  const frozenKey = useRef('')
  const key = JSON.stringify([F, sorts, clubs.length, tab, group])
  if (frozenKey.current !== key) { frozenKey.current = key; frozen.current = ids }
  const rows = frozen.current

  const cols = useMemo(() => COLUMNS.filter(c => colKeys.includes(c.k)), [colKeys])

  const curSt = F.st[0] ?? 'all'
  const club = sel ? byId.get(sel) ?? null : null

  const onSort = (k: string, multi: boolean) => {
    const col = COLUMNS.find(c => c.k === k)!
    setSorts(prev => {
      const i = prev.findIndex(s => s.k === k)
      const base = multi ? prev : prev.filter(s => s.k === k)
      if (i < 0) return [...base, { k, dir: col.d }]
      if (prev[i].dir === col.d) return base.map(s => (s.k === k ? { ...s, dir: (-col.d) as 1 | -1 } : s))
      return base.filter(s => s.k !== k)
    })
  }

  const startCall = useCallback((phone: string) => {
    if (club) setSession({ id: club.id, phone, t0: Date.now() })
  }, [club])

  const setStatus = useCallback((k: StatusKey, cbVal?: string) => {
    if (!club) return
    const t = Date.now()
    const dur = session && session.id === club.id ? Math.round((t - session.t0) / 1000) : undefined
    const targets = group ? (members.get(gk.get(club.id)!) ?? [club]) : [club]
    for (const m of targets) {
      const prev = calls[m.id] || {}
      const patch: Partial<CallState> = {
        st: k, by: op, at: t, tries: (prev.tries || 0) + 1,
        calls: [...(prev.calls || []), { t, st: k, by: op, ...(m.id === club.id && dur != null ? { dur } : {}) }],
        cb: k === 'cb' ? cbVal || prev.cb || tomorrow11() : '',
      }
      save(m.id, patch)
    }
    if (session?.id === club.id) setSession(null)
  }, [club, calls, op, session, save, group, members, gk])

  // горячие клавиши
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (el.closest('input,textarea,select,[contenteditable],[role=dialog]') || e.metaKey || e.ctrlKey || e.altKey) return
      if (tab !== 'call') return
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const i = sel ? rows.indexOf(sel) : -1
        const n = rows[Math.min(rows.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1)))]
        if (n) { setSel(n); setScrollTick(x => x + 1) }
      }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [rows, sel, tab])

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setTab('call'); setPalette(p => !p) }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  const layout = useDefaultLayout({ id: 'main-split', storage: localStorage })

  if (me === undefined && !err) return <AppSkeleton />
  if (me === null) return <Login onDone={() => getMe().then(setMe).catch(() => setErr(true))} />
  if (err) return <div className="grid h-full place-items-center p-8 text-center"><p>Не удалось загрузить данные. Проверьте, что сервер запущен (start.command), и обновите страницу.</p></div>
  if (!clubs.length) return <AppSkeleton />

  const secs = session ? Math.round((now - session.t0) / 1000) : 0

  return (
    <TooltipProvider>
      <div className="flex h-full min-h-0 flex-col">
        <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 px-6 py-4">
          <div className="flex items-center">
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="ghost" className="-ml-3 text-base font-bold" />}>
                {cities.find(c => c.code === city)?.name ?? 'Москва'} <ChevronDownIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="min-w-56">
                <DropdownMenuRadioGroup value={city} onValueChange={v => { if (v && v !== city) { setCity(v); ls.set('city', v); setF(freshFilters()); setTab('call') } }}>
                  {cities.map(c => <DropdownMenuRadioItem key={c.code} value={c.code}>{c.name}</DropdownMenuRadioItem>)}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          {SHOW_STATS ? <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              <TabsTrigger value="call">Обзвон</TabsTrigger>
              <TabsTrigger value="stats">Итоги</TabsTrigger>
            </TabsList>
          </Tabs> : <span />}
          <div className="flex items-center justify-end gap-2">
          {session && <Badge variant="outline">Звонок · {fmtPhone(session.phone)} · {fmtDur(secs)}</Badge>}
          {saveError && <Badge variant="destructive">Не сохранено, повторяю…</Badge>}
          {tab === 'call' && (
            <>
              {F.q && (
                <Badge variant="secondary" className="cursor-pointer gap-1" onClick={() => setF({ ...F, q: '' })} title="Сбросить поиск">«{F.q}» ✕</Badge>
              )}
              <div data-tour="filters">
                <DropdownMenu>
                  <DropdownMenuTrigger render={<Button variant="secondary" />}>
                    <SlidersHorizontalIcon /> {curSt === 'all' ? 'Все' : curSt === 'new' ? 'Новые' : STATUS_LABEL[curSt as StatusKey]}
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="min-w-52">
                    <DropdownMenuRadioGroup value={curSt} onValueChange={v => setF({ ...F, st: v === 'all' ? [] : [v] })}>
                      <DropdownMenuRadioItem value="all">Все</DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="new">Новые</DropdownMenuRadioItem>
                      {STATUSES.map(x => <DropdownMenuRadioItem key={x.k} value={x.k}>{x.t}</DropdownMenuRadioItem>)}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <Button variant="secondary" size="icon" title="Поиск (⌘K)" aria-label="Поиск" data-tour="search" onClick={() => setPalette(true)}><SearchIcon /></Button>
            </>
          )}
          <Button variant="ghost" size="icon" title="Сменить тему" aria-label="Сменить тему"
            onClick={() => { const t: Theme = document.documentElement.classList.contains('dark') ? 'light' : 'dark'; setTheme(t); setThemeState(t) }}>
            {theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches) ? <SunIcon /> : <MoonIcon />}
          </Button>
          {me?.auth && (
            <Button variant="ghost" title={`Выйти (${me.name})`} aria-label="Выйти" onClick={() => { logout().then(() => { setMe(null); setClubs([]) }) }}>
              {me.name} <LogOutIcon />
            </Button>
          )}
          </div>
        </header>

        {tab === 'stats' ? <StatsView clubs={clubs} calls={calls} /> : (
          <>
            <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1 px-6 pb-6" defaultLayout={layout.defaultLayout} onLayoutChanged={layout.onLayoutChanged}>
              <ResizablePanel id="table" defaultSize={62} minSize={30} className="min-h-0 overflow-hidden rounded-2xl bg-card">
                <ClubTable colKeys={colKeys} onCols={next => { setColKeys(next); ls.set('cols2', JSON.stringify(next)) }} ids={rows} byId={byId} calls={calls} cols={cols} sorts={sorts} onSort={onSort}
                  selected={sel} onSelect={setSel} scrollTick={scrollTick} groupSize={groupSize} />
              </ResizablePanel>
              <ResizableHandle withHandle className="mx-1.5 w-0 bg-transparent after:w-3" />
              <ResizablePanel id="card" defaultSize={38} minSize={24} className="min-h-0 overflow-hidden rounded-2xl bg-card">
                {club ? (
                  <ClubCard key={club.id} club={club} call={calls[club.id] || {}} onStartCall={startCall}
                    onStatus={setStatus} onSave={p => save(club.id, p)}
                    branches={group ? members.get(gk.get(club.id)!) ?? [] : []} calls={calls} onPick={setSel} />
                ) : (
                  <div className="grid h-full place-items-center p-8 text-center text-muted-foreground">Выберите кружок в списке</div>
                )}
              </ResizablePanel>
            </ResizablePanelGroup>
          </>
        )}
      </div>

      <SearchPalette open={palette} onOpenChange={setPalette} clubs={clubs} byId={byId} calls={calls}
        onPick={id => { setSel(id); setScrollTick(x => x + 1) }} onQuery={q => setF({ ...F, q, st: [] })} />
    </TooltipProvider>
  )
}
