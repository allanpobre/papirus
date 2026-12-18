import { BookMarked, CalendarRange, Dices, Feather, Lightbulb, Plus, Sprout, BookOpen, Search } from 'lucide-react'
import { useBackLayer } from '../ui/useBackLayer'
import { Fragment, useMemo, useState } from 'react'
import { commands, matchCommands } from './commands'
import { didYouMean, mapOfEntity, markHit, searchUniverse, type SearchKind, type SearchResult } from '../logic/search'
import { Rosto } from '../ui/Rosto'
import { fold } from '../logic/text'
import { byId, draftEntity, insert } from '../model/universe'
import { useWorkspace, type View } from '../state/workspace'

const ICON: Record<SearchKind, typeof Feather> = {
  ficha: BookMarked,
  cena: Feather,
  historia: BookOpen,
  evento: CalendarRange,
  fato: Lightbulb,
  semente: Sprout,
  sessao: Dices,
}

/** O título de cada grupo de resultados (no celular, os resultados vêm em grupos, como no desenho "w-busca"). */
const GROUP_LABEL: Record<SearchKind, string> = {
  ficha: 'Fichas',
  cena: 'No texto',
  historia: 'Histórias',
  evento: 'Linha do tempo',
  fato: 'Fatos',
  semente: 'Pistas',
  sessao: 'Sessões',
}

const KIND_LABEL: Record<SearchKind, string> = {
  ficha: 'Ficha',
  cena: 'Cena',
  historia: 'História',
  evento: 'Evento',
  fato: 'Fato',
  semente: 'Pista',
  sessao: 'Sessão',
}

/** Texto com a palavra buscada marcada (sem acento e sem maiúscula). */
function Marked({ text, query }: { text: string; query: string }) {
  const { before, hit, after } = markHit(text, query)
  if (!hit) return <>{text}</>
  return <>{before}<mark className="palette-mark">{hit}</mark>{after}</>
}

/** Busca em todo o universo (Ctrl/⌘+K). Enter abre; sem resultado, oferece criar ficha. */
export function SearchPalette({ onClose }: { onClose: () => void }) {
  const ws = useWorkspace()
  useBackLayer(onClose)
  const { universe, go, update, peek } = ws
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const actions = useMemo(() => matchCommands(commands(ws), query).slice(0, 6), [ws, query])
  const found = useMemo(() => searchUniverse(universe, query, 20), [universe, query])
  // Nada exato? "Você quis dizer…": fichas a uma ou duas letras do que se digitou ("doroti" → Dorothy).
  const near = useMemo(() => (found.some((r) => r.kind === 'ficha') ? [] : didYouMean(universe, query)), [found, universe, query])
  // Os do mesmo tipo juntos, na ordem em que o primeiro de cada tipo apareceu (para os grupos do celular).
  const results = useMemo(() => {
    const all = [...near, ...found]
    const order = [...new Set(all.map((r) => r.kind))]
    return order.flatMap((k) => all.filter((r) => r.kind === k))
  }, [near, found])
  // Criar ficha só quando não é uma ação ("nova cena") nem uma ficha que já existe. Com um quase-nome, ele vem
  // antes ("Você quis dizer Dorothy?") e o "Criar ficha" fica por último.
  const canCreate = query.trim().length > 0 && !ws.readOnly && actions.length === 0 && !found.some((r) => r.kind === 'ficha' && fold(r.title) === fold(query.trim()))
  const total = actions.length + results.length + (canCreate ? 1 : 0)
  // Índices: primeiro as ações, depois os resultados, por fim "Criar ficha".
  const resultAt = (i: number) => results[i - actions.length]

  const open = (r: SearchResult) => {
    onClose()
    const target: Record<SearchKind, View> = {
      ficha: 'fichas',
      cena: 'escrever',
      historia: 'escrever',
      evento: 'timeline',
      fato: 'conhecimento',
      semente: 'tramas',
      sessao: 'rpg',
    }
    if (r.kind === 'historia') {
      const first = universe.scenes.filter((s) => s.storyId === r.id).sort((a, b) => a.order - b.order)[0]
      go('escrever', first?.id ?? null)
      return
    }
    if (r.kind === 'fato') {
      const f = byId(universe, 'facts', r.id)
      if (f?.subjectId) return go('fichas', f.subjectId)
    }
    go(target[r.kind], r.id)
  }

  const create = () => {
    const name = query.trim()
    let id = ''
    update((u) => {
      const [next, e] = insert(u, 'entities', draftEntity('personagem', name))
      id = e.id
      return next
    })
    onClose()
    go('fichas', id)
  }

  return (
    <div className="overlay overlay-top" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Buscar">
        <div className="palette-input">
          <Search size={18} aria-hidden="true" />
          <input
            autoFocus
            aria-label="Buscar no universo"
            role="combobox"
            aria-expanded={total > 0}
            aria-controls="palette-results"
            aria-activedescendant={total ? `palette-${active}` : undefined}
            placeholder="Buscar ou fazer: fichas, cenas, “nova cena”, “tema”…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActive(0)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose()
              else if (e.key === 'ArrowDown') {
                e.preventDefault()
                setActive((a) => Math.min(a + 1, total - 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setActive((a) => Math.max(a - 1, 0))
              } else if (e.key === 'Enter' && total) {
                e.preventDefault()
                if (active < actions.length) {
                  onClose()
                  actions[active].run(ws)
                } else if (active < actions.length + results.length) {
                  const r = resultAt(active)
                  const map = r.kind === 'ficha' ? mapOfEntity(universe, r.id) : null
                  if ((e.ctrlKey || e.metaKey) && r.kind === 'ficha') {
                    onClose()
                    go('relacoes', r.id)
                  } else if (e.altKey && map) {
                    onClose()
                    go('atlas', map.id)
                  } else if (e.shiftKey && r.kind === 'ficha') {
                    onClose()
                    peek(r.id)
                  } else open(r)
                } else create()
              }
            }}
          />
        </div>
        <ul id="palette-results" role="listbox" className="palette-results">
          {actions.length > 0 && query && (
            <li role="presentation" className="palette-group">
              Ir para
            </li>
          )}
          {actions.map((c, i) => {
            const Icon = c.icon
            return (
              <li
                key={c.id}
                id={`palette-${i}`}
                role="option"
                aria-selected={i === active}
                className={`palette-action${i === active ? ' active' : ''}`}
                onMouseMove={(e) => (e.movementX || e.movementY) && active !== i && setActive(i)}
                onMouseDown={(e) => {
                  e.preventDefault()
                  onClose()
                  c.run(ws)
                }}
              >
                <Icon size={16} aria-hidden="true" />
                <span className="palette-title">{c.title}</span>
                <span className="palette-kind">Ação</span>
              </li>
            )
          })}
          {results.map((r, j) => {
            const i = j + actions.length
            const Icon = ICON[r.kind]
            const ficha = r.kind === 'ficha' ? byId(universe, 'entities', r.id) : undefined
            const firstOfKind = j === 0 || results[j - 1].kind !== r.kind
            return (
              <Fragment key={`${r.kind}-${r.id}`}>
              {firstOfKind && (
                <li role="presentation" className="palette-group">
                  {GROUP_LABEL[r.kind]}
                </li>
              )}
              <li
                id={`palette-${i}`}
                role="option"
                aria-selected={i === active}
                className={i === active ? 'active' : undefined}
                onMouseMove={(e) => (e.movementX || e.movementY) && active !== i && setActive(i)}
                onMouseDown={(e) => {
                  e.preventDefault()
                  open(r)
                }}
              >
                {ficha ? <Rosto ficha={ficha} size="p" /> : <Icon size={16} aria-hidden="true" />}
                <span className="palette-title">{near.includes(r) ? <>Você quis dizer <strong>{r.title}</strong>?</> : <Marked text={r.title} query={query} />}</span>
                <span className="palette-detail"><Marked text={r.detail} query={query} /></span>
                <span className="palette-kind">{KIND_LABEL[r.kind]}</span>
                {i === active && ficha && (
                  <span className="palette-shortcuts" aria-hidden="true">
                    <span
                      className="palette-chip"
                      onMouseDown={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        onClose()
                        go('relacoes', ficha.id)
                      }}
                    >
                      Ligações<span className="palette-key"> · Ctrl+Enter</span>
                    </span>
                    {mapOfEntity(universe, ficha.id) && (
                      <span
                        className="palette-chip"
                        onMouseDown={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          onClose()
                          go('atlas', mapOfEntity(universe, ficha.id)!.id)
                        }}
                      >
                        No mapa<span className="palette-key"> · Alt+Enter</span>
                      </span>
                    )}
                  </span>
                )}
              </li>
              </Fragment>
            )
          })}
          {canCreate && (
            <li
              id={`palette-${total - 1}`}
              role="option"
              aria-selected={active === total - 1}
              className={active === total - 1 ? 'active' : undefined}
              onMouseMove={(e) => (e.movementX || e.movementY) && active !== total - 1 && setActive(total - 1)}
              onMouseDown={(e) => {
                e.preventDefault()
                create()
              }}
            >
              <Plus size={16} aria-hidden="true" />
              <span className="palette-title">Criar ficha “{query.trim()}”</span>
            </li>
          )}
          {!query && <li className="palette-hint">Digite para buscar no universo ou achar uma ação (“nova cena”, “tema”, “lixeira”…). Enter abre; Shift+Enter espia uma ficha; Ctrl+Enter abre as Ligações dela; Alt+Enter, o mapa.</li>}
        </ul>
      </div>
    </div>
  )
}
