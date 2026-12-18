import { lazy, Suspense, useEffect, useState } from 'react'
import { onDayClose } from './dayCloseEvents'

// A janela só é baixada na primeira vez que alguém fecha o dia.
const DayCloseDialog = lazy(() => import('./DayCloseDialog').then((m) => ({ default: m.DayCloseDialog })))

/** Fica na área de trabalho e abre "Fechar o dia" quando alguém pede (o Início, o Ctrl+K). */
export function DayCloseHost() {
  const [open, setOpen] = useState(false)
  useEffect(() => onDayClose(() => setOpen(true)), [])
  return open ? (
    <Suspense fallback={null}>
      <DayCloseDialog onClose={() => setOpen(false)} />
    </Suspense>
  ) : null
}
