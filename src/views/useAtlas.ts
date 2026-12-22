import { useEffect, useMemo } from 'react'
import { atlasKey, atlasOf, readAtlas } from '../logic/atlas'
import { recall, remember } from '../state/prefs'
import { useWorkspace } from '../state/workspace'

/**
 * O atlas do universo, guardando no aparelho o que já acendeu: a conta só cresce (lida de novo a cada mudança do universo).
 * O Início chama a cada visita, mesmo com o cartão dentro de "Ver tudo": é o que faz um lugar aceso nunca apagar.
 */
export function useAtlas(enabled = true) {
  const { universe, readOnly } = useWorkspace()
  const key = atlasKey(universe.id)
  const atlas = useMemo(() => (enabled ? atlasOf(universe, readAtlas(recall(key))) : null), [enabled, universe, key])
  useEffect(() => {
    if (readOnly || !atlas) return
    const next = JSON.stringify(atlas.keep)
    if (recall(key) !== next) remember(key, next)
  }, [atlas, key, readOnly])
  return atlas
}
