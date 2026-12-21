import { lazy, Suspense, useEffect, useState } from 'react'
import { onDayClose, type DayCloseStart } from './dayCloseEvents'

// A janela só é baixada na primeira vez que alguém fecha o dia.
const DayCloseDialog = lazy(() => import('./DayCloseDialog').then((m) => ({ default: m.DayCloseDialog })))

/** Fica na área de trabalho e abre "Fechar o dia" quando alguém pede (o Início, o Ctrl+K). */
export function DayCloseHost() {
  const [open, setOpen] = useState<DayCloseStart | null>(null)
  useEffect(() => onDayClose(setOpen), [])
  return open ? (
    <Suspense fallback={null}>
      <DayCloseDialog start={open} onClose={() => setOpen(null)} />
    </Suspense>
  ) : null
}
