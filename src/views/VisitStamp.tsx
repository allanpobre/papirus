import { useEffect, useRef } from 'react'
import { lastSceneOf } from '../logic/lastScene'
import { sceneTitle } from '../model/universe'
import { recall, remember } from '../state/prefs'
import { seenKey } from '../state/visit'
import { useWorkspace } from '../state/workspace'

/** Onde a pessoa parou (o título da última cena), guardado no aparelho para a Casa mostrar no “Continuar”. */
export const stoppedKey = (id: string) => `parou:${id}`

/**
 * Guarda no aparelho quando a pessoa esteve neste universo por último e em que cena parou: ao abrir, de tempos em
 * tempos e ao sair. É o que diz, na próxima vez, se é uma chegada (o universo abre no Início).
 */
export function VisitStamp() {
  const { universe } = useWorkspace()
  const id = universe.id
  const scenesRef = useRef(universe.scenes)
  scenesRef.current = universe.scenes
  useEffect(() => {
    const stamp = () => {
      remember(seenKey(id), new Date().toISOString())
      const last = lastSceneOf(scenesRef.current, recall(`cena:${id}`))
      // Sem cena com texto (apagada ou esvaziada): a marca antiga sai, para a Casa não mostrar uma cena que já não existe.
      remember(stoppedKey(id), last && last.text.trim() ? sceneTitle(last) : null)
    }
    stamp()
    const timer = window.setInterval(stamp, 120_000)
    const onHide = () => document.visibilityState === 'hidden' && stamp()
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', stamp)
    return () => {
      stamp() // ao sair do universo: a Casa mostra onde a pessoa parou
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', stamp)
    }
  }, [id])
  return null
}
