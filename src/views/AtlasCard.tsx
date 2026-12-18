import { useEffect, useMemo } from 'react'
import { atlasKey, atlasOf, readAtlas } from '../logic/atlas'
import { recall, remember } from '../state/prefs'
import { useWorkspace } from '../state/workspace'
import { Rosto } from '../ui/Rosto'

/**
 * O atlas que se acende (plano 11, fase 8), no Início de quem tem lugares: cada lugar com resumo que aparece numa cena
 * ou ligação acende, e o que já acendeu nunca apaga. Os outros ficam em névoa, como convite (tocar abre a ficha).
 */
export function AtlasCard() {
  const { universe, go, readOnly } = useWorkspace()
  const key = atlasKey(universe.id)
  // O que já acendeu fica no aparelho: a conta só cresce (lida de novo a cada mudança do universo).
  const atlas = useMemo(() => atlasOf(universe, readAtlas(recall(key))), [universe, key])
  useEffect(() => {
    if (readOnly) return
    const next = JSON.stringify(atlas.keep)
    if (recall(key) !== next) remember(key, next)
  }, [atlas, key, readOnly])
  if (!atlas.total) return null
  const shown = atlas.places.slice(0, 24)
  return (
    <details className="home-card home-atlas" aria-label="O seu atlas">
      <summary className="section-title">
        O seu atlas{' '}
        <span className="small muted">
          · {atlas.lit} de {atlas.total} {atlas.total === 1 ? 'lugar aceso' : 'lugares acesos'}
        </span>
      </summary>
      <p className="small muted">Um lugar acende quando tem resumo e aparece numa cena ou ligação, e o que acendeu nunca apaga. Os outros ficam em névoa: toque para abrir a ficha.</p>
      <ul className="atlas-places">
        {shown.map((p) => {
          const e = universe.entities.find((x) => x.id === p.id)
          return (
            <li key={p.id}>
              <button type="button" className={`atlas-place${p.lit ? ' is-lit' : ' is-fog'}`} onClick={() => go('fichas', p.id)} aria-label={`${p.name}, ${p.lit ? 'aceso' : 'em névoa'}`}>
                {e && <Rosto ficha={e} size="p" />}
                <span>{p.name}</span>
              </button>
            </li>
          )
        })}
      </ul>
      {atlas.total > shown.length && <p className="small muted">E mais {atlas.total - shown.length} em Mundo › Fichas.</p>}
    </details>
  )
}
