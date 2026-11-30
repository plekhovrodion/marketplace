import type { CallMap, CallState, Club } from './types'

export interface City { code: string; name: string }
export interface Settings { city?: string; cols?: string[]; theme?: string; st?: string[]; sorts?: { k: string; dir: 1 | -1 }[]; sel?: Record<string, string> }
export interface Me { login: string; name: string; auth: boolean; settings?: Settings }

export class AuthError extends Error { constructor() { super('auth') } }

async function call(url: string, init?: RequestInit): Promise<Response> {
  const r = await fetch(url, init)
  if (r.status === 401 && !url.startsWith('/api/login')) throw new AuthError()
  return r
}
const ok = async (r: Response) => { if (!r.ok) throw new Error(String(r.status)); return r }
const cq = (city: string) => '?city=' + encodeURIComponent(city)

export async function getMe(): Promise<Me | null> {
  const r = await fetch('/api/me')
  if (r.status === 401) return null
  if (!r.ok) throw new Error('http')
  return r.json()
}

export async function putSettings(s: Settings): Promise<void> {
  await fetch('/api/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(s) })
}

export async function login(loginName: string, password: string): Promise<void> {
  const r = await call('/api/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ login: loginName, password }),
  })
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Не удалось войти')
}

export async function logout(): Promise<void> {
  await fetch('/api/logout', { method: 'POST' })
}

export async function loadCities(): Promise<City[]> {
  return (await ok(await call('/api/cities'))).json()
}

export async function loadAll(city: string): Promise<{ clubs: Club[]; calls: CallMap; now: number }> {
  const [rc, rs] = await Promise.all([call('/api/clubs' + cq(city)), call('/api/state' + cq(city))])
  await ok(rc); await ok(rs)
  const st = await rs.json()
  return { clubs: await rc.json(), calls: st.items, now: st.now }
}

export async function loadChanges(city: string, since: number): Promise<{ calls: CallMap; now: number }> {
  const st = await (await ok(await call('/api/state' + cq(city) + '&since=' + since))).json()
  return { calls: st.items, now: st.now }
}

export async function putCall(city: string, id: string, st: CallState): Promise<CallState> {
  const r = await ok(await call('/api/state/' + encodeURIComponent(id) + cq(city), {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(st),
  }))
  return (await r.json()).data
}
