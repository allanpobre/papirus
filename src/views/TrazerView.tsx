import { useWorkspace } from '../state/workspace'
import { ViewTop } from '../ui/ViewTop'
import { ForeignImport } from './ForeignImport'

/**
 * Trazer: um mundo de outro app (Obsidian, Kanka, World Anvil, .zip) ou em JSON, numa página inteira. Antes de trazer,
 * a lista das fichas por tipo (novas, completas, só com o nome, parecidas com outra), com uma caixa em cada uma.
 * Chega de lá do cartão do mundo (`go('trazer', 'json')` abre já na parte do JSON).
 */
export default function TrazerView() {
  const { nav } = useWorkspace()
  return (
    <div className="view trazer-view">
      <ViewTop area="Trazer" tour="trazer" />
      <div className="trazer-body" data-tour="trazer-corpo">
        <ForeignImport page focoJson={nav.id === 'json'} />
      </div>
    </div>
  )
}
