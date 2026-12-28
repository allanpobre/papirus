import { BookOpen, Lightbulb, Plus, Search, X } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { factSentence } from '../logic/codex'
import { sceneOptions } from '../logic/looseEnds'
import { divergences, knowerLines, peopleToAsk, readerLine, sceneSayer, secretMatches, secretsAt, TRUTH, type SayScene, type SecretView } from '../logic/whoKnows'
import { CANON_LABEL, CANON_ORDER } from '../model/labels'
import type { Canon, Entity } from '../model/schema'
import { worldLevel } from '../model/kind'
import { bookScenes, byId, chosenBook, draftFact, entityName, inBook as storyInBook, insert } from '../model/universe'
import { useWorkspace } from '../state/workspace'
import { CanonBadge, Empty, Select } from '../ui/bits'
import { MovedHint } from '../ui/MovedHint'
import { Rosto } from '../ui/Rosto'
import { AreaHead } from './AreaModes'
import { useHereScene } from './hereScene'
import { SecretDialog } from './SecretDialog'

/** O leitor é mais um que sabe ou não sabe. */
const READER = 'leitor'
const FACES = 5

/**
 * Quem sabe o quê: cada segredo com o rosto de quem sabe e desde qual cena, até o ponto escolhido (começa na cena em que
 * se está). A busca acha um segredo ou uma pessoa; escolher uma pessoa mostra o que ela sabe e o que ainda não.
 */
export default function KnowledgeView() {
  const { universe, update, bookId, readOnly, nav, go } = useWorkspace()
  const here = useHereScene()
  const [query, setQuery] = useState('')
  const [canonPicked, setCanon] = useState<'todos' | Canon>('todos')
  const [picked, setPoint] = useState<string | null>(null)
  const [who, setWho] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  // Quem chega por um link ou pela busca geral (mesmo com a tela já aberta) cai no segredo ou na pessoa.
  const [came, setCame] = useState<typeof nav | null>(null)
  if (nav !== came) {
    setCame(nav)
    const id = nav.view === 'conhecimento' ? nav.id : undefined
    if (id && byId(universe, 'facts', id)) setOpen(id)
    else if (id && byId(universe, 'entities', id)) setWho(id)
  }
  const [adding, setAdding] = useState(false)
  const [text, setText] = useState('')

  // O ponto: as cenas do livro escolhido no alto; "" é o fim dele (ou de tudo).
  const points = useMemo(() => bookScenes(universe, bookId), [universe, bookId])
  // Quem ainda não escreveu está "na primeira cena", e ali ninguém sabe de nada: melhor ver tudo.
  const chosen = picked ?? (here && here.id !== points[0]?.id ? here.id : '')
  const point = points.some((s) => s.id === chosen) ? chosen : ''
  const pointScene = byId(universe, 'scenes', point) ?? points.at(-1)
  const book = chosenBook(universe, bookId)

  const views = useMemo(() => secretsAt(universe, point || null, bookId), [universe, point, bookId])
  const say = useMemo(() => sceneSayer(universe, pointScene?.storyId), [universe, pointScene?.storyId])
  const kinds = useMemo(() => CANON_ORDER.filter((c) => universe.facts.some((f) => f.canon === c)), [universe.facts])
  // O último boato foi apagado: o filtro volta a mostrar tudo, em vez de esconder o resto.
  const canon = canonPicked !== 'todos' && kinds.includes(canonPicked) ? canonPicked : 'todos'
  const people = useMemo(() => peopleToAsk(universe, query), [universe, query])
  const person = who && who !== READER ? byId(universe, 'entities', who) : undefined
  const asking = who === READER || !!person

  // O que está num livro que não é o escolhido fica dobrado embaixo; o que não vem de cena nenhuma continua à vista.
  const matching = views.filter((v) => (canon === 'todos' || v.fact.canon === canon) && (asking || secretMatches(universe, v, query)))
  const mine = matching.filter((v) => !bookId || !v.scene || storyInBook(bookId, v.scene.storyId))
  const others = matching.filter((v) => !mine.includes(v))

  const ask = (id: string) => {
    setWho(id)
    setQuery('')
    setOpen(null)
  }
  const create = () => {
    const value = text.trim()
    if (!value) return
    const [, made] = insert(universe, 'facts', draftFact({ value, canon: 'secreto' }))
    update((u) => ({ ...u, facts: [...u.facts, made] }))
    setText('')
    setAdding(false)
    // Um filtro ligado esconderia o que acabou de nascer.
    setQuery('')
    setCanon('todos')
    setWho(null)
    setOpen(made.id)
  }
  // Os que têm rosto primeiro, em cartões; os que ninguém marcou, numa lista curta.
  const cards = (list: SecretView[]) => {
    const marked = list.filter((v) => v.now.length + v.later.length > 0)
    const blank = list.filter((v) => !marked.includes(v))
    return (
      <>
        {marked.length > 0 && (
          <ul className="secret-cards">
            {marked.map((v) => (
              <SecretCard key={v.fact.id} view={v} say={say} onOpen={() => setOpen(v.fact.id)} />
            ))}
          </ul>
        )}
        {blank.length > 0 && (
          <section className="secret-blank">
            <h2 className="end-title">Sem ninguém marcado, {blank.length}</h2>
            <ul className="secret-rows">
              {blank.map((v) => (
                <li key={v.fact.id}>
                  <SecretTitle view={v} onOpen={() => setOpen(v.fact.id)}>
                    {readerLine(v, say)}
                  </SecretTitle>
                </li>
              ))}
            </ul>
          </section>
        )}
      </>
    )
  }
  const opened = open ? byId(universe, 'facts', open) : undefined
  const split = useMemo(() => divergences(universe), [universe])

  return (
    <div className="view knowledge-view">
      <AreaHead current="conhecimento" tour="conhecimento" />
      <MovedHint id="quem-sabe">Mudou: em vez das abas, procure um segredo ou toque no rosto de alguém. “O leitor” está entre eles.</MovedHint>
      <div className="secret-tools">
        <label className="secret-search">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            className="input"
            aria-label="Procurar um segredo ou uma pessoa"
            placeholder="Um segredo ou uma pessoa…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setWho(null)
            }}
          />
        </label>
        {!readOnly && (
          <button type="button" className="btn btn-primary secret-new" aria-label="Anotar um segredo" aria-expanded={adding} onClick={() => setAdding(!adding)}>
            <Plus size={18} aria-hidden="true" /> <span>Anotar um segredo</span>
          </button>
        )}
      </div>
      {(adding || (!readOnly && universe.facts.length === 0)) && (
        <form
          className="quick-create secret-form"
          onSubmit={(e) => {
            e.preventDefault()
            create()
          }}
        >
          <input className="input" aria-label="O segredo, numa frase" placeholder="A rainha não é filha do rei" value={text} onChange={(e) => setText(e.target.value)} autoFocus={adding} />
          <button type="submit" className="btn btn-primary" disabled={!text.trim()}>
            Anotar
          </button>
        </form>
      )}

      {universe.facts.length === 0 ? (
        <Empty icon={<Lightbulb size={32} />} title="Nenhum segredo anotado.">
          <p>
            Anote o que só alguns sabem, e o Papirus mostra quem já descobriu em cada cena.
            {/* No Simples, a seleção do texto não tem “Fato”: não mandar procurar. */}
            {worldLevel(universe) !== 'simples' && ' No Escrever, também dá para selecionar um trecho e escolher “Fato”.'}
          </p>
        </Empty>
      ) : (
        <>
          {!asking && (
            <ul className="secret-people" aria-label="Ver o que alguém sabe">
              {(!query.trim() || 'leitor'.startsWith(query.trim().toLowerCase())) && points.length > 0 && (
                <li>
                  <button type="button" onClick={() => ask(READER)}>
                    <ReaderFace /> O leitor
                  </button>
                </li>
              )}
              {people.map((e) => (
                <li key={e.id}>
                  <button type="button" onClick={() => ask(e.id)}>
                    <Rosto ficha={e} size="p" /> {e.name || 'Sem nome'}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="secret-where">
            {points.length > 0 && (
              <Select
                label="Até onde da história"
                value={point}
                onChange={setPoint}
                options={[
                  ...sceneOptions(universe, points).map((o) => ({ value: o.value, label: `Até a cena ${o.label}${o.value === here?.id ? ' (você está aqui)' : ''}` })),
                  { value: '', label: bookId ? 'Ao final deste livro' : 'Ao final de tudo' },
                ]}
              />
            )}
            {kinds.length > 1 && <Select label="É verdade?" value={canon} onChange={setCanon} options={[{ value: 'todos', label: 'Verdade ou não' }, ...kinds.map((c) => ({ value: c, label: CANON_LABEL[c] }))]} />}
          </div>
          {asking ? (
            <PersonPanel person={person} views={matching} say={say} onOpen={setOpen} onClose={() => setWho(null)} onSheet={() => go('fichas', person!.id)} />
          ) : (
            <>
              {mine.length > 0 && cards(mine)}
              {mine.length === 0 && (
                <p className="empty-inline" role="status">
                  {query.trim() ? 'Nenhum segredo com essas palavras.' : canon !== 'todos' ? 'Nenhum deste tipo aqui.' : `Nada anotado em “${book?.title ?? ''}” ainda.`}
                </p>
              )}
              {others.length > 0 && (
                <details className="end-folded" open={!!query.trim() || undefined}>
                  <summary>De outros livros, {others.length}</summary>
                  {cards(others)}
                </details>
              )}
              {split.length > 0 && !query.trim() && canon === 'todos' && (
                <section className="secret-split" aria-labelledby="divergem">
                  <h2 id="divergem" className="end-title">
                    Versões que divergem
                  </h2>
                  <div className="divergences">
                    {split.map((fs) => (
                      <section key={fs[0].id} className="divergence">
                        <h3 className="section-title">
                          {entityName(universe, fs[0].subjectId)} {fs[0].predicate}…
                        </h3>
                        <ul className="plain-list">
                          {fs.map((f) => (
                            <li key={f.id}>
                              <button type="button" className="link-btn" onClick={() => setOpen(f.id)}>
                                {f.objectId ? entityName(universe, f.objectId) : f.value}
                              </button>
                              , segundo {f.speakerId ? entityName(universe, f.speakerId) : 'o narrador'} <CanonBadge canon={f.canon} />
                            </li>
                          ))}
                        </ul>
                      </section>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </>
      )}
      {opened && <SecretDialog key={opened.id} fact={opened} onPerson={ask} onClose={() => setOpen(null)} />}
    </div>
  )
}

const ReaderFace = ({ size = 'p' }: { size?: 'p' | 'g' }) => (
  <span className={`rosto rosto-${size} rosto-leitor`} aria-hidden="true">
    <BookOpen size={size === 'g' ? 28 : 14} />
  </span>
)

/** Os rostos de quem está metido nisso: os que já sabem em cor cheia, os que ainda vão saber, apagados. */
function Faces({ view }: { view: SecretView }) {
  const seen = new Set<string>()
  const all = [...view.now.map((k) => ({ ...k, soon: false })), ...view.later.map((k) => ({ ...k, soon: true }))].filter((k) => !seen.has(k.entity.id) && seen.add(k.entity.id))
  if (!all.length) return null
  return (
    <span className="secret-faces" aria-hidden="true">
      {all.slice(0, FACES).map((k) => (
        <Rosto key={k.entity.id} ficha={k.entity} size="m" className={k.soon ? 'is-soon' : ''} />
      ))}
      {all.length > FACES && <span className="secret-more">+{all.length - FACES}</span>}
    </span>
  )
}

/** A frase do segredo, que abre a janela dele; embaixo, se é boato ou segredo, quem diz e mais o que a tela tiver a dizer. */
function SecretTitle({ view: { fact }, onOpen, children }: { view: SecretView; onOpen: () => void; children?: ReactNode }) {
  const { universe } = useWorkspace()
  const speaker = entityName(universe, fact.speakerId)
  return (
    <button type="button" className="end-open" onClick={onOpen}>
      <strong>{factSentence(universe, fact) || 'Sem texto'}</strong>
      {(TRUTH[fact.canon] || speaker || children) && (
        <span className="small muted">
          {TRUTH[fact.canon]} {speaker && `Quem diz é ${speaker}.`} {children}
        </span>
      )}
    </button>
  )
}

function SecretCard({ view, say, onOpen }: { view: SecretView; say: SayScene; onOpen: () => void }) {
  return (
    <li className="secret-card">
      <SecretTitle view={view} onOpen={onOpen} />
      <div className="secret-know">
        <Faces view={view} />
        <p>{knowerLines(view, say).join(' ')}</p>
      </div>
      <p className="small muted">{readerLine(view, say, true)}</p>
    </li>
  )
}

/** O que uma pessoa (ou o leitor) sabe até o ponto escolhido; o resto fica dobrado, com a hora em que descobre. */
function PersonPanel({ person, views, say, onOpen, onClose, onSheet }: { person?: Entity; views: SecretView[]; say: SayScene; onOpen: (factId: string) => void; onClose: () => void; onSheet: () => void }) {
  const name = person ? person.name || 'Sem nome' : 'O leitor'
  const now = (v: SecretView) => v.now.find((k) => k.entity.id === person?.id)
  const later = (v: SecretView) => v.later.find((k) => k.entity.id === person?.id)
  const knows = views.filter((v) => (person ? now(v) && now(v)!.state !== 'esqueceu' : v.readerKnows))
  const missing = views.filter((v) => !knows.includes(v))
  // Suspeitar ou acreditar não é saber: cada coisa com a sua conta.
  const count = (state: string) => (person ? knows.filter((v) => now(v)!.state === state).length : state === 'sabe' ? knows.length : 0)
  const parts = ([['sabe', 'sabe de'], ['suspeita', 'suspeita de'], ['acredita', 'acredita em']] as const).flatMap(([state, verb]) => (count(state) ? [`${verb} ${count(state)}`] : []))
  const sum = parts.length ? `${parts.join(', ').replace(/^./, (c) => c.toUpperCase())} até aqui` : ''
  // A frase é sobre uma pessoa só: o nome já está no alto.
  const only = (v: SecretView): SecretView => ({ ...v, now: v.now.filter((k) => k.entity.id === person?.id), later: v.later.filter((k) => k.entity.id === person?.id) })
  const row = (v: SecretView): ReactNode => {
    const about = person ? (now(v) || later(v) ? knowerLines(only(v), say).join(' ') : '') : v.scene ? readerLine(v, say) : 'Nenhuma cena conta ainda.'
    return (
      <li key={v.fact.id}>
        <SecretTitle view={v} onOpen={() => onOpen(v.fact.id)}>
          {about}
        </SecretTitle>
      </li>
    )
  }
  return (
    <section className="secret-person" aria-label={`O que ${person ? name : 'o leitor'} sabe`}>
      <header>
        {person ? <Rosto ficha={person} size="g" /> : <ReaderFace size="g" />}
        <div>
          <h2>{name}</h2>
          <p className="small muted">
            {sum || 'Nada marcado até aqui'}
            {person && (
              <>
                {' · '}
                <button type="button" className="link-btn" onClick={onSheet}>
                  Abrir a ficha
                </button>
              </>
            )}
          </p>
        </div>
        <button type="button" className="btn-icon" aria-label="Voltar a todos os segredos" onClick={onClose}>
          <X size={20} />
        </button>
      </header>
      {knows.length > 0 && <ul className="secret-rows">{knows.map(row)}</ul>}
      {missing.length > 0 && (
        <details className="end-folded" open={knows.length === 0 || undefined}>
          <summary>
            {person ? 'Não sabe, ou você não marcou' : 'Ainda não descobriu'}, {missing.length}
          </summary>
          <ul className="secret-rows">{missing.map(row)}</ul>
        </details>
      )}
    </section>
  )
}
