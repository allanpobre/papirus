import { useSyncExternalStore } from 'react'

/** Uma lista por media query, reaproveitada: criar uma nova a cada redesenho pesava em cada tecla no celular. */
const lists = new Map<string, MediaQueryList>()
function listFor(query: string): MediaQueryList {
  let mql = lists.get(query)
  if (!mql) {
    mql = matchMedia(query)
    lists.set(query, mql)
  }
  return mql
}

/** Acompanha uma media query (ex.: largura da tela). */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = listFor(query)
      mql.addEventListener('change', onChange)
      return () => mql.removeEventListener('change', onChange)
    },
    () => listFor(query).matches,
    () => false,
  )
}
