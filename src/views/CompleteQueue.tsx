import { ArrowLeft, Check, CheckCheck, EyeOff, FileText, Lock, MoreHorizontal, SkipForward, Undo2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { appearancesOf, snippetParts } from '../logic/appearances'
import { factSentence } from '../logic/codex'
import { definersFor } from '../logic/definers'
import { relationSentence } from '../logic/relations'
import { completeQueue, fichaKey, isDismissed, markEditorial, setDismissed, tierOf, type QueueItem, type Tier } from '../logic/tidy'
import { kindLabel } from '../model/labels'
import { PLACE_KINDS } from '../model/lists'
import { ENTITY_KINDS, type Editorial, type Entity } from '../model/schema'
import { patch, sceneTitle } from '../model/universe'
import { recall, remember } from '../state/prefs'
import { useWorkspace } from '../state/workspace'
import { Field, Select } from '../ui/bits'
import { EntityPicker } from '../ui/EntityPicker'
import { MenuItem } from '../ui/MenuItem'
import { MoreMenu } from '../ui/MoreMenu'
import { ViewTop } from '../ui/ViewTop'
import { WhoIsEditor } from './WhoIs'

/**
 * Completar: as fichas em Rascunho, uma por vez, das mais citadas para as menos, em modo foco: o nome e o campo da
 * frase vêm no alto; embaixo, o que o mundo já sabe da ficha (três linhas, com "Ver tudo") e "Mais detalhes" (tipo,
 * onde fica, quem é), fechado. Os botões ficam numa barra fixa embaixo, ao alcance do polegar: Pular e Pronta;
 * "Quase pronta" e "Está bom assim" ficam no "Mais". A fila avança sozinha, conta por etapa ("Só com o nome: 3 de 23")
 * e se lembra de onde parou: a que foi marcada ou dispensada sai, a pulada vai para o fim. A ficha que acabou de ser
 * marcada fica na tela até a pessoa tocar num botão.
 */

type Act = 'pronta' | 'quase' | 'pular' | 'bom'

/** O que desfazer do último passo: a ficha volta ao que era e a fila volta para ela. */
interface Step {
  id: string
  editorial: Editorial
  dismissed: boolean
  skipped: boolean
  index: number
}

const TIER_TEXT: Record<Tier, string> = { nome: 'Só com o nome', resumo: 'Sem resumo ainda', rascunho: 'Em rascunho' }

/** Um lugar da fila (a foto de quando se abre): a ficha, o grau dela então e se já estava pulada. */
interface Slot {
  id: string
  tier: Tier
  skipped: boolean
}

/** A etapa de um lugar da fila: o grau dele, ou "puladas antes" (elas ficam no fim, de qualquer grau). */
type Run = Tier | 'puladas'
const runOf = (s: Slot): Run => (s.skipped ? 'puladas' : s.tier)
const RUN_TEXT: Record<Run, string> = { ...TIER_TEXT, puladas: 'Puladas antes' }

/** Da fila inteira (com as cenas contadas) para os lugares, com o filtro do tipo e das que aparecem nas cenas. */
function toSlots(items: QueueItem[], kind: string, onlyScenes: boolean, skipped: string[]): Slot[] {
  return items
    .filter((i) => (kind === 'todos' || i.entity.kind === kind) && (!onlyScenes || i.scenes > 0))
    .map((i) => ({ id: i.entity.id, tier: i.tier, skipped: skipped.includes(i.entity.id) }))
}

/** As puladas ficam no aparelho (por universo): é assim que a fila retoma de onde parou. */
function readSkipped(key: string): string[] {
  try {
    const raw: unknown = JSON.parse(recall(key) ?? '[]')
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

export default function CompleteQueue() {
  const { universe, update, go, nav, readOnly } = useWorkspace()
  const skipKey = `completar:${universe.id}`
  const [skipped, setSkipped] = useState<string[]>(() => readSkipped(skipKey))
  const [kind, setKind] = useState('todos')
  const [onlyScenes, setOnlyScenes] = useState(false)
  // A fila inteira de quando se abre (a conta das cenas é pesada: só se refaz ao recomeçar ou filtrar).
  const [first] = useState(() => completeQueue(universe, { skipped }))
  const anyScenes = first.some((i) => i.scenes > 0)
  const slotsFor = (k: string, only: boolean, skip: string[]) => toSlots(completeQueue(universe, { skipped: skip }), k, only, skip)
  // A fila é uma foto de quando se abre: nada some no meio do trabalho (nem a ficha recém-marcada).
  // Aberta numa ficha (go('completar', id)), a fila começa por ela.
  const [order, setOrder] = useState<Slot[]>(() => {
    const slots = toSlots(first, 'todos', false, skipped)
    const mine = nav.id ? slots.find((x) => x.id === nav.id) : undefined
    return mine ? [mine, ...slots.filter((x) => x !== mine)] : slots
  })
  const [index, setIndex] = useState(0)
  const [steps, setSteps] = useState<Step[]>([])

  const saveSkipped = (ids: string[]) => {
    setSkipped(ids)
    remember(skipKey, ids.length ? JSON.stringify(ids) : null)
  }
  const restart = (k = kind, only = onlyScenes) => {
    setOrder(slotsFor(k, only, skipped))
    setIndex(0)
    setSteps([])
  }
  const pickKind = (k: string) => {
    setKind(k)
    restart(k)
  }
  const pickOnlyScenes = (only: boolean) => {
    setOnlyScenes(only)
    restart(kind, only)
  }

  // Os tipos que ainda têm ficha na fila, para filtrar.
  const kinds = useMemo(() => {
    const off = new Set(universe.settings.tidyDismissed ?? [])
    const by = new Map<string, number>()
    for (const e of universe.entities) if (e.editorial === 'rascunho' && !off.has(fichaKey(e.id))) by.set(e.kind, (by.get(e.kind) ?? 0) + 1)
    return [...by].sort((a, b) => b[1] - a[1])
  }, [universe.entities, universe.settings.tidyDismissed])

  // Uma ficha apagada no meio do caminho (neste aparelho ou em outro): a fila passa direto por ela.
  let at = index
  while (at < order.length && !universe.entities.some((e) => e.id === order[at].id)) at++
  const slot = order[at] as Slot | undefined
  const entity = slot ? universe.entities.find((e) => e.id === slot.id) : undefined
  // A etapa em que a ficha está ("Só com o nome": 3 de 23): o trecho seguido da fila com o mesmo grau.
  let runStart = at
  let runEnd = at
  if (slot) {
    while (runStart > 0 && runOf(order[runStart - 1]) === runOf(slot)) runStart--
    while (runEnd < order.length - 1 && runOf(order[runEnd + 1]) === runOf(slot)) runEnd++
  }

  const act = (what: Act) => {
    if (!entity) return
    setSteps((s) => [...s, { id: entity.id, editorial: entity.editorial, dismissed: isDismissed(universe, fichaKey(entity.id)), skipped: skipped.includes(entity.id), index: at }])
    const rest = skipped.filter((x) => x !== entity.id)
    if (what === 'pular') saveSkipped([...rest, entity.id])
    else {
      if (what === 'bom') update((u) => setDismissed(u, fichaKey(entity.id), true))
      else update((u) => markEditorial(u, entity.id, what === 'pronta' ? 'definido' : 'provisorio'))
      if (rest.length !== skipped.length) saveSkipped(rest)
    }
    setIndex(at + 1)
  }
  const undo = () => {
    const last = steps.at(-1)
    if (!last) return
    update((u) => setDismissed(markEditorial(u, last.id, last.editorial), fichaKey(last.id), last.dismissed))
    const rest = skipped.filter((x) => x !== last.id)
    saveSkipped(last.skipped ? [...rest, last.id] : rest)
    setSteps((s) => s.slice(0, -1))
    setIndex(last.index)
  }

  const done = at >= order.length
  // Ao fim da rodada: quantas ainda esperam (as puladas ficam por último).
  const remaining = useMemo(() => (done ? slotsFor(kind, onlyScenes, skipped).length : 0), [done, order]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="view complete-view">
      <ViewTop area="Completar" tour="completar" />
      <div className="complete-bar" data-tour="completar-fila">
        <div className="complete-bar-top">
          <span className="complete-count" role="status">
            {order.length === 0 ? 'Nenhuma ficha em rascunho' : done || !slot ? `Fila toda: ${order.length} de ${order.length}` : `${RUN_TEXT[runOf(slot)]}: ${at - runStart + 1} de ${runEnd - runStart + 1}`}
          </span>
          <button type="button" className="btn btn-sm btn-ghost complete-undo" onClick={undo} disabled={steps.length === 0 || readOnly}>
            <Undo2 size={14} aria-hidden="true" /> Desfazer
          </button>
        </div>
        {order.length > 0 && (
          <div className="complete-bar-progress">
            <progress className="complete-progress" max={order.length} value={Math.min(at, order.length)} aria-label="Quanto da fila já passou" />
            {!done && (
              <span className="complete-total muted small" title="Onde esta ficha está na fila toda">
                fila: {at + 1} de {order.length}
              </span>
            )}
          </div>
        )}
        {(kinds.length > 1 || kind !== 'todos' || anyScenes || onlyScenes) && (
          <details className="complete-filters">
            <summary>Filtrar{kind !== 'todos' || onlyScenes ? ` (${Number(kind !== 'todos') + Number(onlyScenes)})` : ''}</summary>
            <div className="complete-filters-body">
              {(kinds.length > 1 || kind !== 'todos') && (
                <Select
                  label="Só fichas de um tipo"
                  value={kind}
                  onChange={pickKind}
                  options={[
                    { value: 'todos', label: `Todos os tipos (${kinds.reduce((n, [, c]) => n + c, 0)})` },
                    ...kinds.map(([k, c]) => ({ value: k, label: `${kindLabel(k)} (${c})` })),
                    // O tipo escolhido que já zerou continua na lista (com 0): o seletor não mente sobre o filtro.
                    ...(kind !== 'todos' && !kinds.some(([k]) => k === kind) ? [{ value: kind, label: `${kindLabel(kind)} (0)` }] : []),
                  ]}
                />
              )}
              {(anyScenes || onlyScenes) && (
                <label className="complete-only">
                  <input type="checkbox" checked={onlyScenes} onChange={(e) => pickOnlyScenes(e.target.checked)} /> Só as que aparecem nas cenas
                </label>
              )}
            </div>
          </details>
        )}
      </div>

      {entity && !done ? (
        <Card key={entity.id} entity={entity} readOnly={readOnly} onAct={act} onOpen={() => go('fichas', entity.id)} />
      ) : (
        <section className="complete-end" role="status">
          {order.length === 0 && (kind !== 'todos' || onlyScenes) ? (
            <>
              <h2>Nenhuma ficha com este filtro</h2>
              <p className="muted small">Há fichas em rascunho, mas nenhuma {onlyScenes ? 'que apareça nas cenas ' : ''}{kind !== 'todos' ? `do tipo ${kindLabel(kind)}` : ''}. Tire o filtro para vê-las.</p>
            </>
          ) : order.length === 0 ? (
            <>
              <h2>Nenhuma ficha em rascunho</h2>
              <p className="muted small">Ficha nova nasce em Rascunho. Ao marcar “Quase pronta” ou “Pronta”, ela sai desta fila. Para trazer uma de volta, mude o “Quão pronta” dela, na ficha.</p>
            </>
          ) : (
            <>
              <h2>Fim da fila</h2>
              <p className="muted small">
                {remaining > 0
                  ? `Você passou por ${order.length} ${order.length === 1 ? 'ficha' : 'fichas'}. Ainda ${remaining === 1 ? 'espera 1' : `esperam ${remaining}`} (as que você pulou ficam por último).`
                  : 'Você passou por todas. Nenhuma ficha em rascunho agora.'}
              </p>
            </>
          )}
          <div className="complete-end-actions">
            {remaining > 0 && (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => restart()}>
                Recomeçar a fila
              </button>
            )}
            {kind !== 'todos' && (
              <button type="button" className="btn btn-sm" onClick={() => pickKind('todos')}>
                Ver todos os tipos
              </button>
            )}
            {onlyScenes && (
              <button type="button" className="btn btn-sm" onClick={() => pickOnlyScenes(false)}>
                Tirar “só as que aparecem nas cenas”
              </button>
            )}
            <button type="button" className="btn btn-sm" onClick={() => go('arrumar')}>
              <ArrowLeft size={14} aria-hidden="true" /> Voltar ao Para arrumar
            </button>
          </div>
        </section>
      )}
    </div>
  )
}

/** Quantas linhas de "O que já se sabe" aparecem antes do "Ver tudo". */
const KNOWN_LINES = 3

/**
 * Um cartão em modo foco: o nome e a frase no alto, o que já se sabe (três linhas), "Mais detalhes" fechado e, numa
 * barra fixa embaixo, Pular e Pronta ("Quase pronta" e "Está bom assim" no "Mais"). O texto digitado só entra na
 * ficha ao sair do campo ou tocar num botão.
 */
function Card({ entity, readOnly, onAct, onOpen }: { entity: Entity; readOnly: boolean; onAct: (a: Act) => void; onOpen: () => void }) {
  const { universe, update } = useWorkspace()
  const [summary, setSummary] = useState(entity.summary)
  const [seeAll, setSeeAll] = useState(false)
  const saved = useRef(entity.summary)
  const commit = () => {
    const clean = summary.trim()
    if (clean === saved.current) return
    saved.current = clean
    update((u) => patch(u, 'entities', entity.id, { summary: clean }))
  }
  // Saiu da tela com texto no campo (abrir a ficha, trocar de área): o que foi escrito não se perde.
  const latest = useRef(commit)
  useEffect(() => {
    latest.current = commit
  })
  useEffect(() => () => latest.current(), [])
  const act = (a: Act) => {
    commit()
    onAct(a)
  }

  const apps = useMemo(() => appearancesOf(universe, entity), [universe, entity])
  const first = apps.find((a) => a.found.length > 0 && a.scene.text)
  const snippet = first ? snippetParts(first.scene.text, first.found, 0) : []
  const links = universe.relations.filter((r) => r.fromId === entity.id || r.toId === entity.id)
  const facts = universe.facts.filter((f) => f.subjectId === entity.id)
  const parent = entity.parentId ? universe.entities.find((e) => e.id === entity.parentId) : undefined
  const kinds = [...new Set([...ENTITY_KINDS, ...universe.entities.map((e) => e.kind)])]
  const place = PLACE_KINDS.includes(entity.kind) || Boolean(entity.parentId)
  const whoIs = definersFor(universe, entity.kind).length > 0
  const tier = tierOf(entity)

  // O que já se sabe, linha a linha: onde fica, cenas, um trecho, fatos (os segredos levam um cadeado) e ligações.
  const known: ReactNode[] = []
  if (parent) known.push(<li key="fica">Fica em <strong>{parent.name}</strong></li>)
  known.push(
    <li key="cenas">
      {apps.length > 0 ? (
        <>
          <strong>{apps.length}</strong> {apps.length === 1 ? 'cena' : 'cenas'}: {apps.slice(0, 3).map((a) => sceneTitle(a.scene)).join(' · ')}
          {apps.length > 3 ? ` e mais ${apps.length - 3}` : ''}
        </>
      ) : (
        <span className="muted">Não aparece em nenhuma cena ainda.</span>
      )}
    </li>,
  )
  if (snippet.length > 0) {
    known.push(
      <li key="trecho">
        <blockquote className="complete-snippet">{snippet.map((p, i) => (p.mark ? <mark key={i}>{p.text}</mark> : <span key={i}>{p.text}</span>))}</blockquote>
      </li>,
    )
  }
  for (const f of facts.slice(0, 3)) {
    known.push(
      <li key={f.id}>
        {factSentence(universe, f)}
        {f.canon === 'secreto' && (
          <span className="complete-secret tiny muted">
            <Lock size={12} aria-hidden="true" /> Segredo
          </span>
        )}
      </li>,
    )
  }
  for (const r of links.slice(0, 4)) known.push(<li key={r.id}>{relationSentence(universe, r)}</li>)
  if (links.length > 4) known.push(<li key="mais" className="muted">e mais {links.length - 4} {links.length - 4 === 1 ? 'ligação' : 'ligações'}</li>)
  if (links.length === 0) known.push(<li key="sem" className="muted">Nenhuma ligação ainda.</li>)

  return (
    <>
      <article className="complete-card" data-tour="completar-ficha" data-kind={entity.kind}>
        <header className="complete-head">
          <h2>{entity.name || 'Sem nome'}</h2>
          <span className="complete-tier">{TIER_TEXT[tier]}</span>
        </header>

        <Field label="Uma frase sobre esta ficha" hint="É o que aparece nas listas e na wiki. Uma frase basta.">
          {(fid) => (
            <textarea
              id={fid}
              className="input"
              rows={3}
              value={summary}
              readOnly={readOnly}
              placeholder="Quem é, o que é, por que importa…"
              onChange={(e) => setSummary(e.target.value)}
              onBlur={commit}
            />
          )}
        </Field>

        <section className="complete-known" aria-label="O que já se sabe">
          <h3 className="tiny muted">O que já se sabe</h3>
          <ul>{seeAll ? known : known.slice(0, KNOWN_LINES)}</ul>
          {known.length > KNOWN_LINES && (
            <button type="button" className="link-btn small" aria-expanded={seeAll} onClick={() => setSeeAll(!seeAll)}>
              {seeAll ? 'Ver menos' : `Ver tudo (mais ${known.length - KNOWN_LINES})`}
            </button>
          )}
        </section>

        <details className="complete-more">
          <summary>
            Mais detalhes <span className="muted">({['tipo', place && 'onde fica', whoIs && 'quem é'].filter(Boolean).join(', ')})</span>
          </summary>
          <div className="complete-fields">
            <Field label="Tipo">
              {(fid) => (
                <Select
                  id={fid}
                  value={entity.kind}
                  onChange={(k) => update((u) => patch(u, 'entities', entity.id, { kind: k }))}
                  options={kinds.map((k) => ({ value: k, label: kindLabel(k) }))}
                />
              )}
            </Field>
            {place && (
              <EntityPicker
                label="Fica dentro de"
                kinds={PLACE_KINDS}
                value={entity.parentId}
                exclude={[entity.id]}
                onChange={(v) => update((u) => patch(u, 'entities', entity.id, { parentId: v }))}
                placeholder="Reino, lugar…"
              />
            )}
            {whoIs && <WhoIsEditor entity={entity} />}
          </div>
        </details>

        <button type="button" className="link-btn complete-open" onClick={onOpen}>
          <FileText size={14} aria-hidden="true" /> Abrir a ficha inteira
        </button>
      </article>

      {!readOnly && (
        <div className="complete-dock" data-tour="completar-botoes">
          <button type="button" className="btn btn-ghost" onClick={() => act('pular')} title="Deixa para depois: a ficha vai para o fim da fila">
            <SkipForward size={16} aria-hidden="true" /> Pular
          </button>
          <button type="button" className="btn btn-primary complete-pronta" onClick={() => act('pronta')}>
            <CheckCheck size={16} aria-hidden="true" /> Pronta
          </button>
          <MoreMenu
            label="Mais opções"
            buttonClass="btn"
            popClass="menu-rich complete-dock-pop"
            button={
              <>
                <MoreHorizontal size={16} aria-hidden="true" /> Mais
              </>
            }
          >
            {(close) => (
              <>
                <MenuItem
                  icon={Check}
                  title="Quase pronta"
                  hint="Falta pouco: marca e passa para a próxima."
                  onClick={() => {
                    close()
                    act('quase')
                  }}
                />
                <MenuItem
                  icon={EyeOff}
                  title="Está bom assim"
                  hint="Não perguntar mais por esta ficha. Ela continua em rascunho; só sai da fila."
                  onClick={() => {
                    close()
                    act('bom')
                  }}
                />
              </>
            )}
          </MoreMenu>
        </div>
      )}
    </>
  )
}
