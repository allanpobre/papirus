import { lazy, Suspense, useEffect, useState } from 'react'
import { shouldArrive } from '../logic/arrival'
import { isLocalOnly } from '../model/sample'
import { recall, remember } from '../state/prefs'
import { useWorkspace } from '../state/workspace'

// A tela só é baixada quando alguém chega (primeira abertura do dia, ou depois de horas fora).
const ArrivalScreen = lazy(() => import('./ArrivalScreen').then((m) => ({ default: m.ArrivalScreen })))

const seenKey = (id: string) => `visto:${id}`
const sessionKey = (id: string) => `papirus:chegada:${id}`

const askedThisSession = (id: string) => {
  try {
    return sessionStorage.getItem(sessionKey(id)) === '1'
  } catch {
    return false
  }
}
const markAsked = (id: string) => {
  try {
    sessionStorage.setItem(sessionKey(id), '1')
  } catch {
    // Sem armazenamento da sessão: a Chegada pode voltar ao recarregar, e só.
  }
}

/**
 * Decide, ao abrir um universo, se a Chegada aparece (uma vez por sessão: primeira abertura do dia ou 4 horas fora)
 * e guarda no aparelho quando a pessoa esteve aqui por último. Exemplos e universos só de leitura não têm Chegada.
 * Montado com `key` do universo: trocar de universo decide de novo.
 */
export function ArrivalHost() {
  const { universe, prefs, readOnly } = useWorkspace()
  const id = universe.id
  const [open, setOpen] = useState(() => {
    const wanted = prefs.chegada !== false && !readOnly && !isLocalOnly(universe) && !askedThisSession(id) && shouldArrive(recall(seenKey(id)))
    if (wanted) markAsked(id)
    return wanted
  })

  // Quando a pessoa esteve aqui por último: ao abrir, de tempos em tempos e ao sair da aba.
  useEffect(() => {
    const stamp = () => remember(seenKey(id), new Date().toISOString())
    stamp()
    const timer = window.setInterval(stamp, 120_000)
    const onHide = () => document.visibilityState === 'hidden' && stamp()
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', stamp)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', stamp)
    }
  }, [id])

  return open ? (
    <Suspense fallback={null}>
      <ArrivalScreen onClose={() => setOpen(false)} />
    </Suspense>
  ) : null
}
