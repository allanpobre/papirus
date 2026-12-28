import { Plus, Spline, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { endPath, endSummary, isLoose, sceneNumbers } from '../logic/looseEnds'
import { promiseLines, storyMap, type PromiseLine } from '../logic/map'
import type { Seed } from '../model/schema'
import { byId, draftSeed, entityName, inBook as storyInBook, insert, manuscriptOrder } from '../model/universe'
import { hasWriting } from '../shell/modes'
import { useWorkspace } from '../state/workspace'
import { Empty } from '../ui/bits'
import { MovedHint } from '../ui/MovedHint'
import { useMediaQuery } from '../ui/useMediaQuery'
import { AreaHead } from './AreaModes'
import { EndAnswers, LooseEndDialog } from './LooseEndParts'
import { PromiseTrack } from './StoryMapParts'

/** Com menos cenas do que isto, o caminho não diz nada (o mesmo corte da Visão). */
const ENOUGH = 3

/**
 * Pontas soltas (no arquivo, `seeds`; era Pistas e mistérios): as soltas primeiro, cada uma com o caminho pelo livro e
 * três respostas; as amarradas e as deixadas em aberto ficam dobradas embaixo.
 */
export default function SeedsView() {
  const { universe, update, nav, bookId, readOnly, hiddenViews } = useWorkspace()
  const [title, setTitle] = useState('')
  // No celular, o campo fica atrás do botão (a lista vem primeiro); sem nenhuma ponta, ele já aparece.
  const phone = useMediaQuery('(max-width: 760px)')
  const [adding, setAdding] = useState(false)
  const formOpen = !readOnly && (!phone || adding || universe.seeds.length === 0)
  const [open, setOpen] = useState<string | null>(nav.view === 'tramas' ? (nav.id ?? null) : null)
  const opened = open ? byId(universe, 'seeds', open) : undefined

  // Com um livro escolhido no alto: as pontas que passam por ele e as que ainda não estão em cena nenhuma
  // (senão uma ponta nova sumiria ao ser criada).
  const seeds = useMemo(() => {
    const books = new Map(universe.scenes.map((x) => [x.id, x.storyId]))
    return universe.seeds.filter((s) => {
      const ids = [s.setupSceneId, s.payoffSceneId, ...s.clues.map((c) => c.sceneId)].filter((id): id is string => !!id && books.has(id))
      return !bookId || !ids.length || ids.some((id) => storyInBook(bookId, books.get(id)))
    })
  }, [universe, bookId])

  const numbers = useMemo(() => sceneNumbers(universe), [universe])
  const lines = useMemo(() => {
    const byStory = new Map<string | null, Map<string, PromiseLine>>()
    const out = new Map<string, PromiseLine>()
    for (const s of universe.seeds) {
      const first = endPath(universe, s)[0]?.scene
      if (!first) continue
      if (!byStory.has(first.storyId)) {
        const map = storyMap(universe, first.storyId, 'livre')
        byStory.set(first.storyId, new Map(map.length < ENOUGH ? [] : promiseLines(universe, map).map((l) => [l.seed.id, l])))
      }
      const line = byStory.get(first.storyId)!.get(s.id)
      if (line) out.set(s.id, line)
    }
    return out
  }, [universe])

  const loose = useMemo(() => {
    const place = new Map(manuscriptOrder(universe).map((x, i) => [x.id, i]))
    const at = (s: Seed) => {
      const first = endPath(universe, s)[0]?.scene
      return first ? place.get(first.id)! : Infinity
    }
    // As paradas há mais tempo primeiro; as que ainda não têm cena, no fim.
    return seeds.filter(isLoose).sort((a, b) => Number(lines.get(b.id)?.stalled ?? false) - Number(lines.get(a.id)?.stalled ?? false) || (at(a) === at(b) ? 0 : at(a) - at(b)))
  }, [seeds, universe, lines])
  const tied = seeds.filter((s) => s.status === 'resolvida')
  const left = seeds.filter((s) => s.status === 'abandonada')

  const create = () => {
    const text = title.trim()
    if (!text) return
    // Uma pergunta junta pistas; numa campanha, toda ponta é um mistério para o grupo.
    update((u) => insert(u, 'seeds', draftSeed(text, text.endsWith('?') || !hasWriting(hiddenViews) ? 'misterio' : 'semente'))[0])
    setTitle('')
    setAdding(false)
  }

  const card = (s: Seed) => (
    <li key={s.id} className="end-card">
      <button type="button" className="end-open" onClick={() => setOpen(s.id)}>
        <strong>{s.title || 'Sem título'}</strong>
        {isLoose(s) && s.description && <span className="end-desc">{s.description}</span>}
        <span className="small muted">
          {endSummary(universe, s, numbers)}
          {isLoose(s) && s.entityIds.length > 0 && ` · ${s.entityIds.map((id) => entityName(universe, id)).join(', ')}`}
        </span>
      </button>
      {lines.has(s.id) && <PromiseTrack line={lines.get(s.id)!} />}
      {isLoose(s) && <EndAnswers seed={s} />}
    </li>
  )

  return (
    <div className="view seeds-view">
      <AreaHead current="tramas" tour="tramas" />
      <MovedHint id="pontas-soltas">“Pistas e mistérios” agora se chama “Pontas soltas”. Tudo o que você anotou está aqui.</MovedHint>
      {!readOnly && (
        <div className="area-tools end-tools">
          {!formOpen ? (
            <button type="button" className="btn btn-primary quick-create-open" aria-expanded="false" onClick={() => setAdding(true)}>
              <Plus size={16} aria-hidden="true" /> Anotar uma ponta solta
            </button>
          ) : (
            <form
              className="quick-create"
              onSubmit={(e) => {
                e.preventDefault()
                create()
              }}
            >
              <input
                className="input"
                aria-label="Anotar uma ponta solta"
                placeholder="O que ficou no ar?"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                autoFocus={phone && adding}
              />
              <button type="submit" className="btn btn-primary">
                Anotar
              </button>
              {phone && adding && universe.seeds.length > 0 && (
                <button type="button" className="btn btn-ghost" aria-label="Fechar" onClick={() => setAdding(false)}>
                  <X size={16} />
                </button>
              )}
            </form>
          )}
        </div>
      )}

      {universe.seeds.length === 0 ? (
        <Empty icon={<Spline size={32} />} title="Nada no ar por enquanto.">
          <p>Uma arma na parede, uma frase que vai voltar, uma pergunta sem resposta. Anote, e o Papirus lembra você.</p>
        </Empty>
      ) : (
        <>
          <section aria-labelledby="pontas-soltas">
            <h2 id="pontas-soltas" className="end-title">
              {loose.length === 0 ? 'Nada ficou no ar' : loose.length === 1 ? '1 ponta solta' : `${loose.length} pontas soltas`}
            </h2>
            {loose.length > 0 && <ul className="end-list">{loose.map(card)}</ul>}
          </section>
          <Folded title="Amarradas" list={tied} card={card} />
          <Folded title="Deixadas em aberto" list={left} card={card} />
        </>
      )}

      {opened && <LooseEndDialog key={opened.id} seed={opened} onClose={() => setOpen(null)} />}
    </div>
  )
}

function Folded({ title, list, card }: { title: string; list: Seed[]; card: (s: Seed) => React.ReactNode }) {
  if (!list.length) return null
  return (
    <details className="end-folded">
      <summary>
        {title}, {list.length}
      </summary>
      <ul className="end-list" aria-label={title}>
        {list.map(card)}
      </ul>
    </details>
  )
}
