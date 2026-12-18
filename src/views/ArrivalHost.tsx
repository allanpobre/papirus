import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { shouldArrive } from '../logic/arrival'
import { lastSceneOf } from '../logic/lastScene'
import { isLocalOnly } from '../model/sample'
import { sceneTitle } from '../model/universe'
import { recall, remember } from '../state/prefs'
import { useWorkspace } from '../state/workspace'

// A tela só é baixada quando alguém chega (primeira abertura do dia, ou depois de horas fora).
const ArrivalScreen = lazy(() => import('./ArrivalScreen').then((m) => ({ default: m.ArrivalScreen })))

const seenKey = (id: string) => `visto:${id}`
const sessionKey = (id: string) => `papirus:chegada:${id}`
/** Onde a pessoa parou (o título da última cena), guardado no aparelho para a Biblioteca mostrar no “Continuar”. */
export const stoppedKey = (id: string) => `parou:${id}`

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
  // Quando a pessoa esteve aqui antes desta abertura (o registro é trocado logo em seguida): é o que diz se há um recomeço.
  const [lastSeen] = useState(() => recall(seenKey(id)))
  const [open, setOpen] = useState(() => {
    const wanted = prefs.chegada !== false && !readOnly && !isLocalOnly(universe) && !askedThisSession(id) && shouldArrive(lastSeen)
    if (wanted) markAsked(id)
    return wanted
  })

  // Quando a pessoa esteve aqui por último (e em que cena parou): ao abrir, de tempos em tempos e ao sair da aba.
  const scenesRef = useRef(universe.scenes)
  scenesRef.current = universe.scenes
  useEffect(() => {
    const stamp = () => {
      remember(seenKey(id), new Date().toISOString())
      const last = lastSceneOf(scenesRef.current, recall(`cena:${id}`))
      // Sem cena com texto (apagada ou esvaziada): a marca antiga sai, para a Biblioteca não mostrar uma cena que já não existe.
      remember(stoppedKey(id), last && last.text.trim() ? sceneTitle(last) : null)
    }
    stamp()
    const timer = window.setInterval(stamp, 120_000)
    const onHide = () => document.visibilityState === 'hidden' && stamp()
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', stamp)
    return () => {
      stamp() // ao sair do universo: a Biblioteca mostra onde a pessoa parou
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', stamp)
    }
  }, [id])

  return open ? (
    <Suspense fallback={null}>
      <ArrivalScreen lastSeen={lastSeen} onClose={() => setOpen(false)} />
    </Suspense>
  ) : null
}
