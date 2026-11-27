import type { StatusKey } from '@/lib/types'
import { STATUS_DOT } from '@/lib/statuses'
import { cn } from '@/lib/utils'

export function StatusDot({ s, className }: { s: StatusKey; className?: string }) {
  return <span className={cn('inline-block size-2 shrink-0 rounded-full', STATUS_DOT[s], className)} />
}
