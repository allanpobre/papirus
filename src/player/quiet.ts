import { useEffect, useState } from 'react'

/** Depois de quanto tempo sem toque o celular fica quieto. */
const QUIET_AFTER = 90_000

/** Só faz sentido onde a página pode segurar a tela acesa: senão o próprio celular apaga antes. */
export const canStayLit = () => 'wakeLock' in navigator

/** Segura a tela acesa durante a sessão, para a vez e as cartas aparecerem sem ninguém destravar o celular. */
export function useStayLit(on: boolean) {
  useEffect(() => {
    if (!on || !canStayLit()) return
    let lock: WakeLockSentinel | null = null
    let gone = false
    const hold = () => {
      if (document.visibilityState !== 'visible') return
      navigator.wakeLock
        .request('screen')
        .then((l) => {
          if (gone) void l.release()
          else lock = l
        })
        // Pouca bateria, ou o navegador não deixou: o celular apaga como sempre.
        .catch(() => undefined)
    }
    hold()
    document.addEventListener('visibilitychange', hold)
    return () => {
      gone = true
      document.removeEventListener('visibilitychange', hold)
      void lock?.release().catch(() => undefined)
    }
  }, [on])
}

/** O celular quieto: sem toque por um tempo e sem nada para a pessoa fazer, a tela escurece. `free` = nada pede atenção agora. */
export function useQuiet(free: boolean): boolean {
  const [quiet, setQuiet] = useState(false)
  useEffect(() => {
    if (!free) return
    let timer = setTimeout(() => setQuiet(true), QUIET_AFTER)
    const touch = () => {
      clearTimeout(timer)
      setQuiet(false)
      timer = setTimeout(() => setQuiet(true), QUIET_AFTER)
    }
    const signs = ['pointerdown', 'keydown', 'wheel'] as const
    for (const s of signs) addEventListener(s, touch, { passive: true })
    return () => {
      clearTimeout(timer)
      for (const s of signs) removeEventListener(s, touch)
      setQuiet(false)
    }
  }, [free])
  return quiet && free
}
