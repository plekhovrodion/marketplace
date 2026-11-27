import { useState } from 'react'
import { login } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function Login({ onDone }: { onDone: () => void }) {
  const [l, setL] = useState('')
  const [p, setP] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setErr('')
    try { await login(l.trim(), p); onDone() } catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
  }
  return (
    <div className="grid h-full place-items-center p-6">
      <form onSubmit={submit} className="flex w-full max-w-sm flex-col gap-5 rounded-2xl bg-card p-8">
        <h1 className="text-xl font-bold">Вход</h1>
        <div className="flex flex-col gap-2">
          <Label htmlFor="login">Логин</Label>
          <Input id="login" autoFocus autoComplete="username" value={l} onChange={e => setL(e.target.value)} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="pw">Пароль</Label>
          <Input id="pw" type="password" autoComplete="current-password" value={p} onChange={e => setP(e.target.value)} />
        </div>
        {err && <p className="text-sm text-destructive">{err}</p>}
        <Button type="submit" size="lg" disabled={busy || !l || !p}>Войти</Button>
      </form>
    </div>
  )
}
