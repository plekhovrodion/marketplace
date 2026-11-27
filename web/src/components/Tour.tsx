import { useLayoutEffect, useState } from 'react'
import { Button } from '@/components/ui/button'

const STEPS = [
  { sel: 'search', t: 'Поиск', d: 'Откройте кнопкой или сочетанием ⌘K (Ctrl+K). Ищите кружок по названию, адресу или телефону.' },
  { sel: 'filters', t: 'Итоги звонков', d: 'Кнопка вверху справа показывает кружки по итогу: новые, не дозвонился, перезвонить и так далее.' },
  { sel: 'table', t: 'Список', d: 'Клик по заголовку сортирует, Shift+клик добавляет вторую сортировку. Колонки настраиваются кнопкой справа вверху в таблице. Стрелки ↑↓ двигают выбор.' },
  { sel: 'phone', t: 'Звонок', d: 'Нажмите на номер, откроется звонилка. Сети с несколькими точками показаны одной строкой.' },
  { sel: 'actions', t: 'Итог звонка', d: 'После разговора нажмите «Обработан» и выберите итог. Следующий кружок сам не открывается, выберите его в списке.' },
] as const

export function Tour({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0)
  const [box, setBox] = useState<DOMRect | null>(null)
  const step = STEPS[i]
  useLayoutEffect(() => {
    const el = document.querySelector<HTMLElement>(`[data-tour="${step.sel}"]`)
    const upd = () => setBox(el ? el.getBoundingClientRect() : null)
    upd()
    window.addEventListener('resize', upd)
    return () => window.removeEventListener('resize', upd)
  }, [step.sel])

  const W = 340
  let left = 24, top = 96
  if (box) {
    left = Math.min(Math.max(12, box.left), window.innerWidth - W - 12)
    top = box.bottom + 12
    if (top + 200 > window.innerHeight) top = Math.max(12, box.top - 212)
    if (box.height > window.innerHeight * 0.6) { top = 96; left = Math.max(12, box.left - W - 12); if (left < 12) left = box.left + 24 }
  }
  return (
    <div className="fixed inset-0 z-[60]">
      <div className="absolute inset-0" onClick={onClose} />
      {box && <div className="pointer-events-none absolute rounded-lg ring-2 ring-primary" style={{ left: box.left - 4, top: box.top - 4, width: box.width + 8, height: box.height + 8 }} />}
      <div className="absolute flex flex-col gap-2 rounded-xl border bg-popover p-4 text-popover-foreground shadow-lg" style={{ width: W, left, top }}>
        <div className="text-xs text-muted-foreground">{i + 1} из {STEPS.length}</div>
        <div className="font-bold">{step.t}</div>
        <p className="text-sm">{step.d}</p>
        <div className="mt-1 flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={onClose}>Пропустить</Button>
          <div className="flex gap-2">
            {i > 0 && <Button variant="outline" size="sm" onClick={() => setI(i - 1)}>Назад</Button>}
            <Button size="sm" onClick={() => (i + 1 < STEPS.length ? setI(i + 1) : onClose())}>{i + 1 < STEPS.length ? 'Дальше' : 'Готово'}</Button>
          </div>
        </div>
      </div>
    </div>
  )
}
