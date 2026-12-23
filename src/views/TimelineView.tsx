import { bookScope, eventBelongs } from '../logic/bookScope'
import { CalendarRange, Dices, Feather, Plus, Trash2, SlidersHorizontal, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ageIn, ageLabel } from '../logic/age'
import { formatDate } from '../logic/calendar'
import { placesInRegion, placesWithin, regionChoices } from '../logic/placeScope'
import { formatYear } from '../model/labels'
import type { Entity, Session, TimelineEvent, Universe } from '../model/schema'
import { Rosto } from '../ui/Rosto'
import { useChosenYear } from './timeYear'
import { bookScenes, byId, draftEvent, entityName, insert, patch, remove, sceneTitle } from '../model/universe'
import { useWorkspace } from '../state/workspace'
import { CanonBadge, CanonSelect, Empty, Field, Select, YearInput } from '../ui/bits'
import { ConfirmButton } from '../ui/ConfirmButton'
import { EntityMultiPicker, EntityPicker } from '../ui/EntityPicker'
import { Modal } from '../ui/Modal'
import { useMediaQuery } from '../ui/useMediaQuery'
import { AreaHead } from './AreaModes'
import { TimeMachine } from './TimeMachine'
import { SuggestedDates } from './SuggestedDates'
import { FeastStrip } from './FeastStrip'
import { TimelineLanes } from './TimelineLanes'

export default function TimelineView() {
  const { universe, update, nav, go, undoable, bookId } = useWorkspace()
  const suffix = universe.settings.calendarSuffix
  // Com um ano escolhido na Máquina do tempo, o que vem depois dele fica esmaecido.
  const [mYear] = useChosenYear(universe.id)
  // Quem participa, com a idade naquele ano (como no Aeon Timeline): "Kael (23 anos)".
  const withAge = (id: string, year: number) => {
    const e = byId(universe, 'entities', id)
    const age = e?.kind === 'personagem' ? ageIn(e, year) : null
    return age === null ? entityName(universe, id) : `${entityName(universe, id)} (${ageLabel(age)})`
  }
  const [filterIds, setFilterIds] = useState<string[]>([])
  // Onde aconteceu: um lugar (com o que fica dentro dele) e/ou uma região pintada no mapa. Valem juntos.
  const [placeId, setPlaceId] = useState<string | null>(null)
  const [regionKey, setRegionKey] = useState('')
  const regions = useMemo(() => regionChoices(universe), [universe])
  // Uma região apagada no mapa deixa de filtrar (e some da lista).
  const region = regions.some((r) => r.key === regionKey) ? regionKey : ''
  const placeSets = useMemo(() => [...(placeId ? [placesWithin(universe, placeId)] : []), ...(region ? [placesInRegion(universe, region)] : [])], [universe, placeId, region])
  const atPlace = (id: string | null) => placeSets.every((set) => id !== null && set.has(id))
  const [minImportance, setMinImportance] = useState(1)
  const [showScenes, setShowScenes] = useState(true)
  const [editing, setEditing] = useState<string | null>(nav.view === 'timeline' ? (nav.id ?? null) : null)
  const [newTitle, setNewTitle] = useState('')
  const [newYear, setNewYear] = useState<number | null>(null)
  // Lista (ano a ano) ou faixas (uma por personagem, grupo ou lugar).
  const [lanes, setLanes] = useState(false)

  const eras = universe.events.filter((e) => e.kind === 'era').sort((a, b) => a.year - b.year)
  // Com um livro escolhido no alto: as cenas dele e os eventos de quem aparece nele (os eventos sem
  // ninguém, como uma guerra antiga, continuam: são o pano de fundo do mundo).
  // Lugares e fichas novas (ainda em livro nenhum) valem para qualquer livro, como em Fichas e Mapas.
  const scope = useMemo(() => bookScope(universe, bookId), [universe, bookId])
  const events = useMemo(
    () =>
      universe.events
        .filter((e) => e.kind === 'evento' && e.importance >= minImportance)
        .filter((e) => eventBelongs(e, scope))
        .filter((e) => filterIds.length === 0 || filterIds.some((id) => e.entityIds.includes(id) || e.placeId === id))
        .filter((e) => atPlace(e.placeId)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [universe.events, minImportance, filterIds, scope, placeSets],
  )
  const scenes = showScenes
    ? bookScenes(universe, bookId).filter((s) => s.date && (filterIds.length === 0 || filterIds.some((id) => s.presentIds.includes(id) || s.povId === id || s.placeId === id)))
        .filter((s) => atPlace(s.placeId))
    : []

  // As sessões de jogo com ano no mundo entram junto das cenas (vale o mesmo "Mostrar cenas e sessões").
  const sessions = showScenes && filterIds.length === 0 && placeSets.length === 0 ? universe.sessions.filter((s) => s.worldYear !== null && s.status !== 'planejada') : []

  type Row =
    | { year: number; day: number | null; kind: 'evento'; ev: TimelineEvent }
    | { year: number; day: number | null; kind: 'cena'; sceneId: string }
    | { year: number; day: number | null; kind: 'sessao'; session: Session }
  const rows: Row[] = [
    ...events.map((ev) => ({ year: ev.year, day: null, kind: 'evento' as const, ev })),
    ...scenes.map((s) => ({ year: s.date!.year, day: s.date!.day, kind: 'cena' as const, sceneId: s.id })),
    ...sessions.map((s) => ({ year: s.worldYear!, day: null, kind: 'sessao' as const, session: s })),
  ].sort((a, b) => a.year - b.year || (a.day ?? -1) - (b.day ?? -1) || (a.kind === 'evento' ? -1 : 1))

  const years = [...rows.map((r) => r.year), ...eras.flatMap((e) => [e.year, e.endYear ?? e.year])]
  const minY = years.length ? Math.min(...years) : 0
  const maxY = years.length ? Math.max(...years) : 0
  const span = Math.max(1, maxY - minY)

  const eraOf = (year: number) => eras.filter((e) => year >= e.year && year <= (e.endYear ?? e.year)).map((e) => e.title)

  const create = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTitle.trim() || newYear === null) return
    let id = ''
    update((u) => {
      const [next, ev] = insert(u, 'events', draftEvent(newTitle.trim(), newYear))
      id = ev.id
      return next
    })
    setNewTitle('')
    setAdding(false)
    setEditing(id)
  }

  const groups: { year: number; rows: Row[] }[] = []
  for (const r of rows) {
    const g = groups[groups.length - 1]
    if (g && g.year === r.year) g.rows.push(r)
    else groups.push({ year: r.year, rows: [r] })
  }

  const editingEvent = editing ? byId(universe, 'events', editing) : undefined
  // No celular os filtros ficam atrás de um botão (com quantos estão ligados).
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [adding, setAdding] = useState(false)
  // Sem nenhum evento nem cena com data, não há o que filtrar.
  const nothingYet = universe.events.length === 0 && !universe.scenes.some((s) => s.date)
  // No celular o formulário de novo evento fica atrás de um "+" (a linha do tempo vem primeiro); sem nada ainda, ele já aparece.
  const phone = useMediaQuery('(max-width: 760px)')
  const formOpen = !phone || adding || nothingYet
  const activeFilters = (filterIds.length ? 1 : 0) + (placeId ? 1 : 0) + (region ? 1 : 0) + (minImportance > 1 ? 1 : 0) + (showScenes ? 0 : 1)

  return (
    <div className="view timeline-view">
      <AreaHead current="timeline" tour="timeline" />
      <SuggestedDates />
      <header className="view-head view-head-wide area-tools">
        {!formOpen && (
          <button type="button" className="btn btn-primary btn-sm quick-create-open" aria-expanded="false" onClick={() => setAdding(true)}>
            <Plus size={16} aria-hidden="true" /> Novo evento
          </button>
        )}
        {formOpen && (
        <form className="quick-create" onSubmit={create}>
          <label htmlFor="novo-evento" className="sr-only">
            Novo evento
          </label>
          <input id="novo-evento" className="input" placeholder="Novo evento…" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} autoFocus={phone && adding} />
          <YearInput label="Ano do novo evento" value={newYear} onChange={setNewYear} />
          <button type="submit" className="btn btn-primary" aria-label="Criar evento" title="Criar evento" disabled={!newTitle.trim() || newYear === null}>
            <Plus size={16} /> <span className="btn-text-wide">Evento</span>
          </button>
          {phone && adding && !nothingYet && (
            <button type="button" className="btn btn-ghost" aria-label="Fechar" onClick={() => setAdding(false)}>
              <X size={16} />
            </button>
          )}
        </form>
        )}
        {!nothingYet && <button type="button" className="btn btn-sm filters-toggle" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((v) => !v)}>
          <SlidersHorizontal size={14} aria-hidden="true" /> Filtros{activeFilters > 0 && <span className="chip-count"> {activeFilters}</span>}
        </button>}
      </header>

      {!nothingYet && <div className={`timeline-filters tool-filters${filtersOpen ? ' is-open' : ''}`}>
        <div className="timeline-filter-entities">
          <EntityMultiPicker label="Mostrar só o que envolve" value={filterIds} onChange={setFilterIds} placeholder="Filtrar por ficha…" />
        </div>
        <div className="timeline-filter-place">
          <EntityPicker label="Onde aconteceu" kinds={['lugar', 'reino']} value={placeId} onChange={setPlaceId} allowCreate={false} placeholder="Um lugar (e o que fica dentro dele)…" />
        </div>
        {regions.length > 0 && (
          <Field label="Região do mapa">
            {(id) => <Select id={id} value={region} onChange={setRegionKey} options={[{ value: '', label: 'Qualquer lugar' }, ...regions.map((r) => ({ value: r.key, label: r.label }))]} />}
          </Field>
        )}
        <Field label="Importância mínima">
          {(id) => (
            <Select
              id={id}
              value={String(minImportance)}
              onChange={(v) => setMinImportance(Number(v))}
              options={[
                { value: '1', label: 'Todos' },
                { value: '2', label: 'Médios e grandes' },
                { value: '3', label: 'Só os grandes' },
              ]}
            />
          )}
        </Field>
        <label className="check">
          <input type="checkbox" checked={showScenes} onChange={(e) => setShowScenes(e.target.checked)} /> Mostrar cenas e sessões
        </label>
      </div>}

      <TimeMachine />
      <div className="timeline-row">
        <FeastStrip />
        {events.length > 0 && (
          <div className="chips timeline-modes" role="radiogroup" aria-label="Como ver">
            <button type="button" role="radio" className="chip" aria-checked={!lanes} onClick={() => setLanes(false)}>
              Lista
            </button>
            <button type="button" role="radio" className="chip" aria-checked={lanes} onClick={() => setLanes(true)}>
              Faixas
            </button>
          </div>
        )}
      </div>
      {lanes && events.length > 0 && <TimelineLanes events={events} eras={eras} onOpen={setEditing} />}

      {!lanes && eras.length > 0 && (
        <div className="era-strip" aria-label="Eras" style={{ height: 30 * eras.length + 28 }}>
          {eras.map((era, i) => {
            // Cada era na sua faixa; o nome nunca é cortado (eras curtas crescem para o lado que cabe).
            const start = (era.year - minY) / span
            const end = ((era.endYear ?? era.year) - minY) / span
            const place = start > 0.5 ? { right: `${Math.max(0, (1 - end) * 100)}%` } : { left: `${start * 100}%` }
            return (
              <button
                key={era.id}
                type="button"
                className="era"
                style={{ ...place, top: 6 + i * 30, width: `${Math.max(4, (end - start) * 100)}%` }}
                title={`${era.title}: ${formatYear(era.year, suffix)} — ${formatYear(era.endYear, suffix)}`}
                onClick={() => setEditing(era.id)}
              >
                {era.title}
              </button>
            )
          })}
          <span className="era-axis era-axis-start">{formatYear(minY, suffix)}</span>
          <span className="era-axis era-axis-end">{formatYear(maxY, suffix)}</span>
        </div>
      )}

      {lanes && events.length > 0 ? null : groups.length === 0 ? (
        <Empty icon={<CalendarRange size={32} />} title="Nenhum evento ainda.">
          <p>Crie eventos e eras com o ano do seu calendário. Cenas com data narrativa aparecem aqui também.</p>
        </Empty>
      ) : (
        <ol className="timeline">
          {groups.map((g) => (
            <li key={g.year} className={`tl-year${mYear !== null && g.year > mYear ? ' is-after' : ''}`}>
              <div className="tl-year-label">
                <span className="tl-year-num">{formatYear(g.year, suffix)}</span>
                {eraOf(g.year).length > 0 && <span className="tl-era">{eraOf(g.year).join(' · ')}</span>}
              </div>
              <ul className="tl-items">
                {g.rows.map((r) =>
                  r.kind === 'evento' ? (
                    <li key={r.ev.id} className={`tl-item tl-imp-${r.ev.importance}`}>
                      <button type="button" className="tl-card" onClick={() => setEditing(r.ev.id)}>
                        <span className="tl-title">{r.ev.title}</span>
                        {r.ev.endYear !== null && <span className="muted small"> até {formatYear(r.ev.endYear, suffix)}</span>}
                        {r.ev.canon !== 'estabelecido' && <CanonBadge canon={r.ev.canon} />}
                        {r.ev.description && <span className="tl-desc">{r.ev.description}</span>}
                        {(r.ev.entityIds.length > 0 || r.ev.placeId) && (
                          <span className="tl-who">
                            <span className="tl-faces" aria-hidden="true">
                              {r.ev.entityIds
                                .map((id) => byId(universe, 'entities', id))
                                .filter((e): e is Entity => !!e)
                                .slice(0, 3)
                                .map((e) => (
                                  <Rosto key={e.id} ficha={e} size="p" />
                                ))}
                            </span>
                            {[...r.ev.entityIds.map((id) => withAge(id, r.ev.year)), r.ev.placeId ? `em ${entityName(universe, r.ev.placeId)}` : ''].filter(Boolean).join(', ')}
                          </span>
                        )}
                      </button>
                    </li>
                  ) : r.kind === 'sessao' ? (
                    <li key={r.session.id} className="tl-item tl-scene tl-session">
                      <button type="button" className="tl-card" onClick={() => go('rpg', r.session.id)}>
                        <Dices size={14} aria-hidden="true" />
                        <span className="tl-title">{r.session.title.trim() || `Sessão ${r.session.number}`}</span>
                        <span className="muted small"> · sessão de jogo</span>
                        {r.session.recap.trim() && <span className="tl-desc">{r.session.recap.trim().split('\n')[0]}</span>}
                      </button>
                    </li>
                  ) : (
                    <li key={r.sceneId} className="tl-item tl-scene">
                      <button type="button" className="tl-card" onClick={() => go('escrever', r.sceneId)}>
                        <Feather size={14} aria-hidden="true" />
                        <span className="tl-title">{sceneName(universe, r.sceneId)}</span>
                        {r.day !== null && <span className="muted small"> · {formatDate(universe, { year: r.year, day: r.day })}</span>}
                        <span className="muted small"> · cena</span>
                      </button>
                    </li>
                  ),
                )}
              </ul>
            </li>
          ))}
        </ol>
      )}

      {editingEvent && (
        <Modal
          about="Um evento é um momento; uma era é um intervalo (aparece como faixa). Ligue às fichas e ao lugar para aparecer nas fichas e no mapa."
          title={editingEvent.kind === 'era' ? 'Era' : 'Evento'}
          onClose={() => setEditing(null)}
          footer={
            <>
              <ConfirmButton
                question="Apagar este evento?"
                confirmLabel="Apagar"
                onConfirm={() => {
                  undoable('Evento apagado', (u) => remove(u, 'events', editingEvent.id))
                  setEditing(null)
                }}
              >
                <Trash2 size={15} /> Apagar
              </ConfirmButton>
              <button type="button" className="btn btn-primary" onClick={() => setEditing(null)}>
                Pronto
              </button>
            </>
          }
        >
          <EventForm ev={editingEvent} onChange={(c) => update((u) => patch(u, 'events', editingEvent.id, c))} />
        </Modal>
      )}
    </div>
  )
}

/** O nome da cena com data, como aparece no resto do app. */
function sceneName(universe: Universe, id: string) {
  const scene = byId(universe, 'scenes', id)
  return scene ? sceneTitle(scene) : 'Sem título'
}

function EventForm({ ev, onChange }: { ev: TimelineEvent; onChange: (c: Partial<TimelineEvent>) => void }) {
  return (
    <div className="form-grid">
      <Field label="Título" wide>
        {(id) => <input id={id} className="input" value={ev.title} onChange={(e) => onChange({ title: e.target.value })} />}
      </Field>
      <Field label="Tipo">
        {(id) => (
          <Select
            id={id}
            value={ev.kind}
            onChange={(v) => onChange({ kind: v })}
            options={[
              { value: 'evento', label: 'Evento' },
              { value: 'era', label: 'Era (faixa de tempo)' },
            ]}
          />
        )}
      </Field>
      <Field label="Importância">
        {(id) => (
          <Select
            id={id}
            value={String(ev.importance)}
            onChange={(v) => onChange({ importance: Number(v) })}
            options={[
              { value: '1', label: 'Pequena' },
              { value: '2', label: 'Média' },
              { value: '3', label: 'Grande' },
            ]}
          />
        )}
      </Field>
      <div className="field">
        <span className="field-label">Período</span>
        <div className="inline-fields">
          <YearInput label="Ano" value={ev.year} onChange={(v) => v !== null && onChange({ year: v })} />
          <span className="muted">até</span>
          <YearInput label="Ano final" placeholder="(opcional)" value={ev.endYear} onChange={(v) => onChange({ endYear: v })} />
        </div>
      </div>
      <Field label="Canon">{(id) => <CanonSelect id={id} value={ev.canon} onChange={(v) => onChange({ canon: v })} />}</Field>
      <EntityPicker label="Local" kinds={['lugar', 'reino']} value={ev.placeId} onChange={(v) => onChange({ placeId: v })} />
      <div className="field-wide">
        <EntityMultiPicker label="Participantes" value={ev.entityIds} onChange={(ids) => onChange({ entityIds: ids })} />
      </div>
      {ev.kind === 'evento' && <CausesField ev={ev} onChange={onChange} />}
      <Field label="Descrição" wide>
        {(id) => <textarea id={id} className="input textarea" rows={4} value={ev.description} onChange={(e) => onChange({ description: e.target.value })} />}
      </Field>
    </div>
  )
}

/** "Causado por": os eventos que levaram a este (setas na Linha do tempo em faixas). */
function CausesField({ ev, onChange }: { ev: TimelineEvent; onChange: (c: Partial<TimelineEvent>) => void }) {
  const { universe } = useWorkspace()
  const causes = ev.causes ?? []
  const others = universe.events.filter((e) => e.kind === 'evento' && e.id !== ev.id && !causes.includes(e.id)).sort((a, b) => a.year - b.year)
  return (
    <div className="field field-wide">
      <span className="field-label">Causado por</span>
      {causes.length > 0 && (
        <div className="chips">
          {causes.map((id) => (
            <button key={id} type="button" className="chip" aria-label={`Tirar ${byId(universe, 'events', id)?.title ?? 'evento'}`} onClick={() => onChange({ causes: causes.filter((c) => c !== id) })}>
              {byId(universe, 'events', id)?.title ?? '?'} ×
            </button>
          ))}
        </div>
      )}
      {others.length > 0 && (
        <select className="input" aria-label="Causado por" value="" onChange={(e) => e.target.value && onChange({ causes: [...causes, e.target.value] })}>
          <option value="">Escolher um evento que levou a este…</option>
          {others.map((o) => (
            <option key={o.id} value={o.id}>
              {o.title} ({formatYear(o.year, universe.settings.calendarSuffix)})
            </option>
          ))}
        </select>
      )}
    </div>
  )
}
