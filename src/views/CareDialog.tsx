import { Check, Minus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { caredKey, careTasks, linkedCount, stillToDo, type CareTask } from '../logic/care'
import { shortName } from '../logic/dayClose'
import { todayKey } from '../logic/stats'
import { likelyOwner } from '../logic/tidyNames'
import { kindLabel } from '../model/labels'
import { byId, draftEntity, draftRelation, insert, patch } from '../model/universe'
import { remember } from '../state/prefs'
import { useWorkspace } from '../state/workspace'
import { EntityPicker } from '../ui/EntityPicker'
import { Modal } from '../ui/Modal'
import { Rosto } from '../ui/Rosto'
import { NameQuote } from './NameFocus'

const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
const HEAD: Record<CareTask['kind'], string> = { nome: 'Um nome sem ficha', solta: 'Uma ficha solta', mapa: 'Um lugar fora do mapa' }
const LINKS: Record<string, string[]> = {
  personagem: ['aliado de', 'serve a', 'rival de', 'vive em'],
  lugar: ['perto de', 'faz parte de', 'governado por'],
}
const LINKS_ANY = ['ligado a', 'faz parte de', 'aliado de', 'criado por']

const taskText = (t: CareTask) => (t.kind === 'nome' ? `Quem é “${t.name.text}”?` : t.kind === 'solta' ? `Ligue ${t.entityName} a alguém` : `Marque ${t.entityName} no mapa`)

/**
 * "Dez minutos por Oz" (plano 11, desenho "Cuidar do mundo"): três coisas pequenas, uma por vez, tiradas dos avisos do
 * Organizar, e a constelação das fichas que já têm ligação. A lista é uma foto de quando se abre: nada some no meio.
 * Nada é feito sem o toque da pessoa, e tudo desfaz.
 */
export function CareDialog({ onClose }: { onClose: () => void }) {
  const { universe, undoable, go } = useWorkspace()
  const [tasks] = useState(() => careTasks(universe))
  const [weekday] = useState(() => WEEKDAYS[new Date().getDay()])
  const [before] = useState(() => linkedCount(universe))
  const [touched, setTouched] = useState<Record<string, 'feito' | 'pulado'>>({})
  // Desfeito no aviso (Desfazer), a coisa volta a esperar: não fica marcada como feita.
  const results: typeof touched = Object.fromEntries(Object.entries(touched).filter(([key, how]) => how === 'pulado' || !stillToDo(universe, tasks.find((t) => t.key === key)!)))
  const current = tasks.find((t) => !results[t.key])
  const now = linkedCount(universe)
  const name = shortName(universe)
  const finish = (t: CareTask, how: 'feito' | 'pulado') => {
    setTouched((r) => ({ ...r, [t.key]: how }))
  }
  // Olhou alguma coisa: o convite do Início só volta amanhã. Só abriu e fechou (ou desfez tudo): continua lá.
  const close = () => {
    if (Object.keys(results).length > 0) remember(caredKey(universe.id), todayKey())
    onClose()
  }
  const done = Object.values(results).filter((r) => r === 'feito').length
  const openMap = (t: CareTask) => {
    remember(caredKey(universe.id), todayKey())
    onClose()
    if (t.kind !== 'nome') go('atlas')
  }

  return (
    <Modal title={`${weekday} · cuidar do mundo`} className="is-care" onClose={close}>
      <div className="care">
        <header>
          <h3 className="care-title">{current ? `Dez minutos por ${name}` : 'Por hoje está bom.'}</h3>
          <p className="muted">
            {current
              ? `${tasks.length === 1 ? 'Uma coisa pequena' : `${tasks.length === 2 ? 'Duas' : 'Três'} coisas pequenas`}. O resto espera no Para arrumar, sem pressa.`
              : tasks.length === 0
                ? 'Nada para cuidar agora.'
                : done === 0
                  ? 'Você olhou e deixou para depois. Tudo continua no Para arrumar.'
                  : `${done === 1 ? 'Uma coisa cuidada' : `${done === 2 ? 'Duas' : 'Três'} coisas cuidadas`}. O que ficou espera no Para arrumar.`}
          </p>
        </header>
        <ol className="care-list">
          {tasks.map((t) => (
            <li key={t.key} className="care-task" data-state={results[t.key] ?? (t === current ? 'agora' : 'espera')}>
              {t === current ? (
                <TaskNow task={t} onFinish={(how) => finish(t, how)} onMap={() => openMap(t)} undoable={undoable} />
              ) : (
                <>
                  <span className="care-mark" aria-hidden="true">
                    {results[t.key] === 'feito' ? <Check size={15} /> : results[t.key] === 'pulado' ? <Minus size={15} /> : null}
                  </span>
                  <span className="care-task-text">
                    <small>
                      {HEAD[t.kind]}
                      {results[t.key] === 'pulado' && ' · deixada para depois'}
                    </small>
                    <span>{taskText(t)}</span>
                    {results[t.key] === 'feito' && <span className="sr-only"> (feito)</span>}
                  </span>
                </>
              )}
            </li>
          ))}
        </ol>
        {universe.entities.length > 1 && <Constellation name={name} linked={now} before={before} total={universe.entities.length} />}
        {!current && (
          <div className="care-actions">
            <button
              type="button"
              className="btn"
              onClick={() => {
                close()
                go('arrumar')
              }}
            >
              Ver o Para arrumar
            </button>
            <button type="button" className="btn btn-primary" onClick={close}>
              Pronto
            </button>
          </div>
        )}
      </div>
    </Modal>
  )
}

/** A coisa da vez, aberta: cada tipo se resolve ali mesmo (menos o mapa, que é um toque no mapa). */
function TaskNow({ task, onFinish, onMap, undoable }: { task: CareTask; onFinish: (how: 'feito' | 'pulado') => void; onMap: () => void; undoable: ReturnType<typeof useWorkspace>['undoable'] }) {
  const { universe } = useWorkspace()
  const [aliasing, setAliasing] = useState(false)
  const [target, setTarget] = useState<string | null>(null)
  const entity = task.kind === 'nome' ? undefined : byId(universe, 'entities', task.entityId)
  const types = LINKS[entity?.kind ?? ''] ?? LINKS_ANY
  const [type, setType] = useState(types[0])
  const skip = (
    <button type="button" className="btn" onClick={() => onFinish('pulado')}>
      Pular esta
    </button>
  )
  const head = (
    <div className="care-now-head">
      {entity && <Rosto ficha={entity} size="g" />}
      <div>
        <small className="care-now-label">Agora · {HEAD[task.kind].toLowerCase()}</small>
        <h4>{taskText(task)}</h4>
        {entity?.summary && <p className="muted small care-now-sum">{entity.summary}</p>}
      </div>
    </div>
  )

  if (task.kind === 'nome') {
    const text = task.name.text
    const owner = likelyOwner(universe, text)
    const isName = (id: string) => {
      const e = byId(universe, 'entities', id)
      if (!e) return
      undoable(`“${text}” agora é um nome de ${e.name}`, (u) => patch(u, 'entities', id, { aliases: [...new Set([...(byId(u, 'entities', id)?.aliases ?? []), text])] }))
      onFinish('feito')
    }
    const create = () => {
      undoable(`Ficha “${text}” criada`, (u) => insert(u, 'entities', draftEntity(task.name.guess, text))[0])
      onFinish('feito')
    }
    return (
      <div className="care-now">
        {head}
        <NameQuote name={task.name} radius={70} />
        {aliasing ? (
          <EntityPicker
            label={`“${text}” é outro nome de…`}
            value={null}
            allowCreate={false}
            autoFocus
            onChange={(id) => id && isName(id)}
          />
        ) : (
          <div className="care-quiet">
            {owner && (
              <button type="button" className="link-btn" onClick={create}>
                Criar outra ficha
              </button>
            )}
            <button type="button" className="link-btn" onClick={() => setAliasing(true)}>
              É outro nome de…
            </button>
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                undoable(`“${text}” ignorado. Volta em Ajustes, em “Nomes que a descoberta não sugere”.`, (u) => ({ ...u, settings: { ...u.settings, ignoredNames: [...new Set([...u.settings.ignoredNames, text])] } }))
                onFinish('feito')
              }}
            >
              Não é nome
            </button>
          </div>
        )}
        <div className="care-actions">
          {skip}
          <button type="button" className="btn btn-primary" onClick={() => (owner ? isName(owner.id) : create())}>
            {owner ? `É ${owner.name}` : `Criar a ficha (${kindLabel(task.name.guess).toLocaleLowerCase('pt-BR')})`}
          </button>
        </div>
      </div>
    )
  }

  if (task.kind === 'mapa')
    return (
      <div className="care-now">
        {head}
        <div className="care-actions">
          {skip}
          <button type="button" className="btn btn-primary" onClick={onMap}>
            Abrir o mapa
          </button>
        </div>
      </div>
    )

  const other = target ? byId(universe, 'entities', target) : undefined
  return (
    <div className="care-now">
      {head}
      <div className="care-link">
        <label className="field-label" htmlFor="care-tipo">
          {task.entityName} é…
        </label>
        <input id="care-tipo" className="input" list="care-tipos" value={type} onChange={(e) => setType(e.target.value)} />
        <datalist id="care-tipos">
          {types.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
        <EntityPicker label="de quem (ou de onde)" value={target} allowCreate={false} exclude={[task.entityId]} onChange={setTarget} />
      </div>
      <div className="care-actions">
        {skip}
        <button
          type="button"
          className="btn btn-primary"
          disabled={!other || !type.trim() || !entity}
          onClick={() => {
            if (!other) return
            undoable(`${task.entityName}: ${type.trim()} ${other.name}`, (u) => insert(u, 'relations', draftRelation(task.entityId, other.id, type.trim()))[0])
            onFinish('feito')
          }}
        >
          Ligar{other ? ` a ${other.name}` : ''}
        </button>
      </div>
    </div>
  )
}

/** Onde ficam as estrelas (x, y num quadro de 330 × 92), na ordem em que acendem. */
const STARS: [number, number][] = [[30, 50], [80, 22], [110, 76], [140, 44], [200, 18], [170, 70], [230, 74], [262, 40], [300, 70], [318, 26]]
const THREADS: [number, number][] = [[0, 1], [1, 2], [1, 3], [2, 3], [3, 4], [2, 5], [5, 6], [4, 6], [4, 7], [6, 7], [7, 8], [8, 9]]

/** A constelação: cada estrela é uma parte das fichas; acende conforme elas ganham ligação. */
function Constellation({ name, linked, before, total }: { name: string; linked: number; before: number; total: number }) {
  // Sempre sobra uma por acender enquanto faltar ligação: a última só acende com todas ligadas.
  const lit = useMemo(() => (linked >= total ? STARS.length : Math.min(STARS.length - 1, Math.round((linked / total) * STARS.length))), [linked, total])
  const gained = linked - before
  return (
    <figure className="care-sky">
      <figcaption>
        <span className="care-sky-title">{name}: o que já está ligado</span>
      </figcaption>
      <svg viewBox="0 0 330 92" aria-hidden="true">
        {THREADS.map(([a, b]) => (
          <line key={`${a}-${b}`} x1={STARS[a][0]} y1={STARS[a][1]} x2={STARS[b][0]} y2={STARS[b][1]} className={a < lit && b < lit ? 'is-lit' : undefined} />
        ))}
        {STARS.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i < lit ? 4.5 : 5} className={i < lit ? 'is-lit' : undefined} />
        ))}
      </svg>
      <p>
        {linked} de {total} fichas com ligação
        {gained > 0 && <strong> · {gained === 1 ? 'uma a mais agora' : `${gained} a mais agora`}</strong>}
      </p>
    </figure>
  )
}
