import { useMemo, useState } from 'react'
import { isDismissed, setDismissed } from '../logic/tidy'
import { parKey, similarPairs, textNames } from '../logic/tidyNames'
import { KIND_LABEL, kindLabel } from '../model/labels'
import { ENTITY_KINDS, type Entity } from '../model/schema'
import { byId, draftEntity, insert, patch } from '../model/universe'
import { recall, remember } from '../state/prefs'
import { useWorkspace } from '../state/workspace'
import { Select } from '../ui/bits'
import { MovedHint } from '../ui/MovedHint'
import { ViewTop } from '../ui/ViewTop'
import { MergeDialog } from './MergeDialog'
import { NameFocus } from './NameFocus'
import { CandidateRow } from './write/CandidateRow'

const PAGE = 30
/** Como a pessoa prefere olhar os nomes: um por vez (padrão) ou a lista, para resolver vários de uma vez. */
const VIEW_KEY = 'nomes-vista'

/**
 * Nomes: o que as cenas citam e não tem ficha (criar a ficha, dizer que é outro nome de alguém, ignorar) e as fichas
 * com nomes quase iguais ("Waterbloom" e "Waterloom"). Só aponta: nada é criado nem juntado sem o toque da pessoa,
 * e tudo desfaz.
 */
export default function NamesView() {
  const { universe, undoable, go, readOnly } = useWorkspace()
  const names = useMemo(() => textNames(universe), [universe])
  const common = names.filter((n) => n.common)
  const commonCount = common.length
  const commonEx = common.slice(0, 2).map((n) => `“${n.text}”`).join(' e ')
  const [showCommon, setShowCommon] = useState(false)
  const allPairs = useMemo(() => similarPairs(universe, { dismissed: false }), [universe])
  const pairs = allPairs.filter((p) => !isDismissed(universe, parKey(p.a.id, p.b.id)))
  const dismissed = allPairs.filter((p) => isDismissed(universe, parKey(p.a.id, p.b.id)))
  // "Deixar em aberto" só tira o nome da lista nesta visita; "Ignorar" é para sempre (Ajustes traz de volta).
  const [later, setLater] = useState<Set<string>>(new Set())
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [bulkKind, setBulkKind] = useState('auto')
  const [limit, setLimit] = useState(PAGE)
  const [asList, setAsList] = useState(() => recall(VIEW_KEY) === 'lista')
  // Quantos havia ao abrir: "3 de 12" anda conforme a pessoa responde (e volta com o Desfazer).
  const [startCount, setStartCount] = useState<number | null>(null)
  const [merging, setMerging] = useState<[Entity, Entity] | null>(null)
  const list = names.filter((n) => !later.has(n.text) && (showCommon || !n.common))
  const shown = list.slice(0, limit)
  if (startCount === null || startCount < list.length) setStartCount(list.length)
  const total = Math.max(startCount ?? 0, list.length)
  const waiting = names.filter((n) => later.has(n.text) && (showCommon || !n.common)).length
  const pickView = (next: boolean) => {
    setAsList(next)
    remember(VIEW_KEY, next ? 'lista' : null)
  }

  // Criar, ignorar e "é outro nome de…" tiram o nome da lista pelo próprio universo (e o Desfazer o traz de volta);
  // só "Deixar em aberto" precisa lembrar nesta visita.
  const unselect = (texts: string[]) => setSelected((s) => new Set([...s].filter((t) => !texts.includes(t))))
  const gone = (texts: string[]) => {
    setLater((l) => new Set([...l, ...texts]))
    unselect(texts)
  }
  // Esconder de novo as palavras comuns também desmarca as que estavam marcadas: o lote só vale para o que se vê.
  const toggleCommon = () => {
    if (showCommon) unselect(common.map((n) => n.text))
    setShowCommon(!showCommon)
  }
  // `kind` 'auto' = o tipo sugerido pelo texto para cada nome.
  const create = (texts: string[], kind: string) => {
    const kindFor = (t: string) => (kind === 'auto' ? (names.find((n) => n.text === t)?.guess ?? 'personagem') : kind)
    undoable(texts.length === 1 ? `Ficha “${texts[0]}” criada` : `${texts.length} fichas criadas (em rascunho, no Completar)`, (u) => texts.reduce((acc, t) => insert(acc, 'entities', draftEntity(kindFor(t), t))[0], u))
    unselect(texts)
  }
  const ignore = (texts: string[]) => {
    undoable(texts.length === 1 ? `“${texts[0]}” ignorado. Volta em Ajustes, em “Nomes que a descoberta não sugere”.` : `${texts.length} nomes ignorados. Voltam em Ajustes, em “Nomes que a descoberta não sugere”.`, (u) => ({
      ...u,
      settings: { ...u.settings, ignoredNames: [...new Set([...u.settings.ignoredNames, ...texts])] },
    }))
    unselect(texts)
  }
  const alias = (text: string, entityId: string) => {
    const e = byId(universe, 'entities', entityId)
    if (!e) return
    undoable(`“${text}” agora é um nome de ${e.name}`, (u) => patch(u, 'entities', entityId, { aliases: [...new Set([...(byId(u, 'entities', entityId)?.aliases ?? []), text])] }))
    unselect([text])
  }
  const different = (a: string, b: string, on: boolean) =>
    undoable(on ? 'Par dispensado. Ele volta em “Pares que são diferentes”, aqui embaixo.' : 'O par voltou para a lista.', (u) => setDismissed(u, parKey(a, b), on))

  const empty = list.length === 0 && pairs.length === 0 && commonCount === 0

  return (
    <div className="view names-view">
      <ViewTop area="Nomes" tour="nomes" />
      {empty && (
        <p className="tidy-empty" role="status">
          Nada por aqui: os nomes do texto têm ficha, e nenhuma ficha tem nome parecido com outra.
        </p>
      )}

      {(list.length > 0 || commonCount > 0) && (
        <section className="names-section" aria-labelledby="nomes-texto" data-tour="nomes-texto">
          <div className="names-head">
            <h2 id="nomes-texto" className="section-title">
              Nomes sem ficha <span className="muted small">{asList || !list.length ? `(${list.length})` : `· ${total - list.length + 1} de ${total}`}</span>
            </h2>
            {list.length > 0 && (
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => pickView(!asList)}>
                {asList ? 'Um por vez' : 'Ver em lista'}
              </button>
            )}
          </div>
          {!asList && list.length > 0 && (
            <MovedHint id="nomes-em-lista" action={{ label: 'Ver em lista', run: () => pickView(true) }}>
              Agora é um nome por vez. Para marcar e resolver vários, use a lista.
            </MovedHint>
          )}
          {!asList && list[0] && (
            <NameFocus
              key={list[0].text}
              name={list[0]}
              onCreate={(kind) => create([list[0].text], kind)}
              onAlias={(id) => alias(list[0].text, id)}
              onIgnore={() => ignore([list[0].text])}
              onLater={() => gone([list[0].text])}
            />
          )}
          {list.length === 0 && waiting > 0 && (
            <p className="names-later" role="status">
              Por hoje, acabou. {waiting === 1 ? '1 nome ficou' : `${waiting} nomes ficaram`} para depois.{' '}
              <button type="button" className="btn btn-sm" onClick={() => setLater(new Set())}>
                Ver agora
              </button>
            </p>
          )}
          {asList && <p className="muted small">Nomes com maiúscula no meio da frase (ou que abrem duas frases), dos mais citados para os menos. Pode errar: use “Ignorar” para o que não é nome.</p>}
          {asList && !readOnly && (
            <div className="review-toolbar">
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setSelected(new Set(shown.map((n) => n.text)))}>
                Marcar os {shown.length} da lista
              </button>
              {selected.size > 0 && (
                <div className="review-bulk">
                  <span className="small">{selected.size} marcados</span>
                  <Select label="Tipo para as novas fichas" value={bulkKind} onChange={setBulkKind} options={[{ value: 'auto', label: 'Sugerido pelo texto' }, ...ENTITY_KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))]} />
                  <button type="button" className="btn btn-sm btn-primary" onClick={() => create([...selected], bulkKind)}>
                    Criar fichas
                  </button>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => ignore([...selected])}>
                    Ignorar
                  </button>
                </div>
              )}
            </div>
          )}
          {asList && <ul className="candidates">
            {shown.map((c) => (
              <CandidateRow
                key={c.text}
                c={c}
                checked={selected.has(c.text)}
                onCheck={(v) =>
                  setSelected((s) => {
                    const next = new Set(s)
                    if (v) next.add(c.text)
                    else next.delete(c.text)
                    return next
                  })
                }
                onCreate={(kind) => create([c.text], kind)}
                onAlias={(id) => alias(c.text, id)}
                onIgnore={() => ignore([c.text])}
                onLater={() => gone([c.text])}
              />
            ))}
          </ul>}
          {asList && list.length > shown.length && (
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setLimit(limit + PAGE)}>
              Mostrar mais {Math.min(PAGE, list.length - shown.length)}
            </button>
          )}
          {commonCount > 0 && (
            <p className="muted small names-common" data-testid="nomes-comuns">
              {showCommon ? 'Mostrando também' : 'Deixei de fora'} {commonCount === 1 ? 'uma palavra' : `${commonCount} palavras`} que o texto escreve com minúscula quase tanto quanto com maiúscula ({commonEx}): quase sempre é começo de frase, não nome.{' '}
              <button type="button" className="btn btn-sm btn-ghost" onClick={toggleCommon}>
                {showCommon ? 'Esconder de novo' : 'Mostrar mesmo assim'}
              </button>
            </p>
          )}
        </section>
      )}

      {pairs.length > 0 && (
        <section className="names-section" aria-labelledby="nomes-parecidos" data-tour="nomes-parecidos">
          <h2 id="nomes-parecidos" className="section-title">
            Nomes parecidos <span className="muted small">({pairs.length})</span>
          </h2>
          <p className="muted small names-pairs-hint">Pode ser um erro de digitação, ou duas fichas que são mesmo diferentes: só você sabe. Se for a mesma, use “Juntar”: você escolhe qual fica e o que está ligado à outra passa para ela.</p>
          <ul className="name-pairs">
            {pairs.map(({ a, b }) => (
              <li key={`${a.id}|${b.id}`} className="name-pair" data-pair={`${a.name}|${b.name}`}>
                <span className="name-pair-names">
                  <strong>{a.name}</strong> e <strong>{b.name}</strong> <span className="muted small">({kindLabel(a.kind).toLocaleLowerCase('pt-BR')})</span>
                </span>
                <span className="tidy-aviso-acoes">
                  <button type="button" className="btn btn-sm" onClick={() => go('fichas', a.id)}>
                    Abrir {a.name}
                  </button>
                  <button type="button" className="btn btn-sm" onClick={() => go('fichas', b.id)}>
                    Abrir {b.name}
                  </button>
                  {!readOnly && (
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => setMerging([a, b])}>
                      Juntar…
                    </button>
                  )}
                  {!readOnly && (
                    <button type="button" className="btn btn-sm btn-ghost" onClick={() => different(a.id, b.id, true)}>
                      São diferentes
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {merging && <MergeDialog a={merging[0]} b={merging[1]} onClose={() => setMerging(null)} />}

      {dismissed.length > 0 && (
        <details className="tidy-hidden" data-tour="nomes-diferentes">
          <summary>Pares que são diferentes ({dismissed.length})</summary>
          <ul className="name-pairs">
            {dismissed.map(({ a, b }) => (
              <li key={`${a.id}|${b.id}`} className="name-pair name-pair-off">
                <span className="name-pair-names">
                  {a.name} e {b.name}
                </span>
                {!readOnly && (
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => different(a.id, b.id, false)}>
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
