import { useState } from 'react'
import { CheckIcon, CopyIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function CopyButton({ text, label = 'Копировать' }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false)
  const copy = () => {
    const done = () => { setOk(true); setTimeout(() => setOk(false), 1100) }
    try { navigator.clipboard.writeText(text).then(done, () => {}) } catch { /* буфер недоступен */ }
  }
  return (
    <Button type="button" variant="ghost" size="icon" title={label} aria-label={label} onClick={copy}>
      {ok ? <CheckIcon /> : <CopyIcon />}
    </Button>
  )
}
