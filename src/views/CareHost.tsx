import { lazy, Suspense, useEffect, useState } from 'react'
import { closedCare, onOpenCare } from './careEvents'

// A janela só é baixada na primeira vez que alguém vai cuidar do mundo.
const CareDialog = lazy(() => import('./CareDialog').then((m) => ({ default: m.CareDialog })))

/** Fica na área de trabalho e abre "Dez minutos por …" quando alguém pede. */
export function CareHost() {
  const [open, setOpen] = useState(false)
  useEffect(() => onOpenCare(() => setOpen(true)), [])
  return open ? (
    <Suspense fallback={null}>
      <CareDialog
        onClose={() => {
          setOpen(false)
          closedCare()
        }}
      />
    </Suspense>
  ) : null
}
