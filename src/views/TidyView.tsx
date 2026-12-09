import { ArrowRight, EyeOff } from 'lucide-react'
import { useMemo } from 'react'
import { grupoKey, setDismissed, tidyGroups, type TidyGroup } from '../logic/tidy'
import { worldLevel } from '../model/kind'
import { useWorkspace } from '../state/workspace'
import { ViewTop } from '../ui/ViewTop'

/**
 * Para arrumar: as partes chatas de cuidar do mundo, numa página só, em grupos (o número, o porquê e um botão).
 * Nada é obrigatório: "Está bom assim" esconde um aviso, e ele volta quando a pessoa quiser.
 */
export default function TidyView() {
  const { universe, go, undoable, update, readOnly } = useWorkspace()
  const full = worldLevel(universe) === 'completo'
  const { groups, hidden } = useMemo(() => tidyGroups(universe, { full }), [universe, full])

  const hide = (g: TidyGroup) => undoable('Aviso escondido. Ele volta em “Avisos escondidos”, aqui embaixo.', (u) => setDismissed(u, grupoKey(g.key), true))
  const show = (g: TidyGroup) => update((u) => setDismissed(u, grupoKey(g.key), false))

  return (
    <div className="view tidy-view">
      <ViewTop area="Para arrumar" tour="arrumar" />
      <p className="muted small tidy-intro">As partes chatas de cuidar do mundo, num lugar só. Nada aqui é obrigatório: o que não importa para você, esconda.</p>

      {universe.entities.length === 0 ? (
        <p className="muted tidy-empty">Quando houver fichas, o que falta nelas aparece aqui.</p>
      ) : groups.length === 0 ? (
        <p className="tidy-empty" role="status">
          Tudo em dia por aqui: nada esperando para ser arrumado.
        </p>
      ) : (
        <ul className="tidy-groups" data-tour="tidy-groups" aria-label="O que arrumar">
          {groups.map((g) => (
            <li key={g.key} className="tidy-aviso" data-group={g.key}>
              <span className="tidy-aviso-texto">
                <strong>{g.text}</strong>
                <small className="muted">{g.hint}</small>
              </span>
              <span className="tidy-aviso-acoes">
                <button type="button" className="btn btn-sm" onClick={() => go(g.view, g.id)}>
                  Revisar <ArrowRight size={14} aria-hidden="true" />
                </button>
                {!readOnly && (
                  <button type="button" className="btn btn-sm btn-ghost" aria-label={`Está bom assim, esconder: ${g.text}`} title="Está bom assim: esconder este aviso" onClick={() => hide(g)}>
                    <EyeOff size={14} aria-hidden="true" />
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}

      {hidden.length > 0 && (
        <details className="tidy-hidden" data-tour="tidy-hidden">
          <summary>Avisos escondidos ({hidden.length})</summary>
          <ul className="tidy-groups">
            {hidden.map((g) => (
              <li key={g.key} className="tidy-aviso tidy-aviso-off" data-hidden={g.key}>
                <span className="tidy-aviso-texto">
                  <strong>{g.text}</strong>
                </span>
                {!readOnly && (
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => show(g)}>
                    Mostrar de novo
                  </button>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}
