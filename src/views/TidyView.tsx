import { ArrowRight, EyeOff, PackageCheck, Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ARRIVAL_KEY, completeQueue, grupoKey, setDismissed, tidyGroups, type TidyGroup } from '../logic/tidy'
import { worldLevel } from '../model/kind'
import { recall, remember } from '../state/prefs'
import { useWorkspace } from '../state/workspace'
import { shortName } from '../logic/dayClose'
import { MovedHint } from '../ui/MovedHint'
import { useMediaQuery } from '../ui/useMediaQuery'
import { ViewTop } from '../ui/ViewTop'
import { openCare } from './careEvents'

/** O que chegou ao trazer o mundo (guardado no aparelho por `ForeignImport`): o resumo e os nomes das fichas criadas. */
function readArrival(universeId: string): { text: string; names: string[] } | null {
  try {
    const raw = recall(`${ARRIVAL_KEY}${universeId}`)
    const data = raw ? (JSON.parse(raw) as { text?: unknown; names?: unknown }) : null
    if (!data || typeof data.text !== 'string' || !data.text) return null
    const names = Array.isArray(data.names) ? data.names.filter((n): n is string => typeof n === 'string') : []
    return { text: data.text, names }
  } catch {
    return null
  }
}

/** Os avisos que levam ao Completar: aí vale dizer por qual ficha a fila começa. */
const COMPLETE_GROUPS = new Set(['nome', 'rascunho'])

/**
 * Para arrumar: as partes chatas de cuidar do mundo, numa página só. No alto, o que chegou (se acabou de trazer um
 * mundo) e o próximo passo, que é o aviso que mais vale a pena; embaixo, os outros, em linhas. Nada é obrigatório:
 * "Esconder" tira um aviso da vista, e ele volta quando a pessoa quiser.
 */
export default function TidyView() {
  const { universe, go, undoable, update, readOnly } = useWorkspace()
  const full = worldLevel(universe) === 'completo'
  const phone = useMediaQuery('(max-width: 760px)')
  const { groups, hidden } = useMemo(() => tidyGroups(universe, { full }), [universe, full])
  const [saved, setSaved] = useState(() => readArrival(universe.id))
  // Se a pessoa desfez o trazer, as fichas criadas não existem mais: o cartão não conta o que não chegou.
  const arrival = useMemo(() => {
    if (!saved) return null
    if (saved.names.length === 0) return saved
    const have = new Set(universe.entities.map((e) => e.name))
    return saved.names.some((n) => have.has(n)) ? saved : null
  }, [saved, universe.entities])
  const [next, ...rest] = groups
  // Por qual ficha a fila do Completar começa (só quando o próximo passo é ela): a mais citada.
  const start = useMemo(() => {
    if (!next || !COMPLETE_GROUPS.has(next.key)) return null
    const first = completeQueue(universe)[0]
    return first && first.weight > 0 ? first.entity.name : null
  }, [next, universe])

  const hide = (g: TidyGroup) => undoable('Aviso escondido. Ele volta em “Avisos escondidos”, aqui embaixo.', (u) => setDismissed(u, grupoKey(g.key), true))
  const show = (g: TidyGroup) => update((u) => setDismissed(u, grupoKey(g.key), false))
  const dismissArrival = () => {
    remember(`${ARRIVAL_KEY}${universe.id}`, null)
    setSaved(null)
  }
  const hideButton = (g: TidyGroup) =>
    !readOnly && (
      <button type="button" className="btn btn-sm btn-ghost" aria-label={`Esconder o aviso: ${g.text}`} title="Está bom assim: esconder este aviso" onClick={() => hide(g)}>
        <EyeOff size={14} aria-hidden="true" /> Esconder
      </button>
    )

  return (
    <div className="view tidy-view">
      <ViewTop area="Para arrumar" tour="arrumar" />
      {phone && <MovedHint id="inicio-secoes">“Arrumar” agora se chama “Início” na barra: é o começo do Organizar.</MovedHint>}
      <p className="muted small tidy-intro">Nada aqui é obrigatório: o que não importa para você, esconda.</p>

      {arrival && (
        <section className="tidy-arrival" role="status" aria-label="Chegou do arquivo" data-tour="tidy-arrival">
          <PackageCheck size={18} aria-hidden="true" />
          <div>
            <strong>Chegou do arquivo</strong>
            <p className="small">{arrival.text.replace(/^Mundo trazido: /, '')}</p>
          </div>
          <button type="button" className="btn btn-sm btn-ghost" onClick={dismissArrival}>
            Entendi
          </button>
        </section>
      )}

      {universe.entities.length === 0 ? (
        <p className="muted tidy-empty">Quando houver fichas, o que falta nelas aparece aqui.</p>
      ) : groups.length === 0 ? (
        <p className="tidy-empty" role="status">
          Tudo em dia por aqui: nada esperando para ser arrumado.
        </p>
      ) : (
        <>
          <section className="tidy-next" aria-labelledby="tidy-next-title" data-group={next.key} data-tour="tidy-next">
            <p className="tidy-eyebrow">Próximo passo</p>
            <h2 id="tidy-next-title">{next.text}</h2>
            <p className="muted">
              {next.hint}
              {start ? ` A primeira é ${start}.` : ''}
            </p>
            <div className="tidy-next-actions">
              <button type="button" className="btn btn-primary" onClick={() => go(next.view, next.id)}>
                Começar <ArrowRight size={16} aria-hidden="true" />
              </button>
              {hideButton(next)}
            </div>
          </section>

          {!readOnly && (
            <button type="button" className="tidy-care" data-tour="tidy-care" onClick={openCare}>
              <Sparkles size={18} aria-hidden="true" />
              <span>
                <strong>Dez minutos por {shortName(universe)}</strong>
                <small className="muted">Três coisas pequenas, uma por vez.</small>
              </span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          )}

          {rest.length > 0 && (
            <ul className="tidy-groups" data-tour="tidy-groups" aria-label="Também dá para arrumar">
              {rest.map((g) => (
                <li key={g.key} className="tidy-aviso" data-group={g.key}>
                  <span className="tidy-aviso-texto">
                    <strong>{g.text}</strong>
                    <small className="muted">{g.hint}</small>
                  </span>
                  <span className="tidy-aviso-acoes">
                    <button type="button" className="btn btn-sm" onClick={() => go(g.view, g.id)}>
                      Revisar <ArrowRight size={14} aria-hidden="true" />
                    </button>
                    {hideButton(g)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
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
