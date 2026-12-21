import { useMemo, useState } from 'react'
import { careTasks, isCareDay, type CareTask } from '../logic/care'
import { snippet } from '../logic/text'
import { kindLabel } from '../model/labels'
import { byId, draftEntity, insert, patch } from '../model/universe'
import { todayKey } from '../logic/stats'
import { recall, remember } from '../state/prefs'
import { useWorkspace } from '../state/workspace'
import { EntityPicker } from '../ui/EntityPicker'

const STEPS = 3
const caredKey = (universeId: string) => `cuidou:${universeId}`

/**
 * Cuidar do mundo, no Início (plano 11, fase 7b): até três coisas pequenas, uma por vez, tiradas dos avisos do
 * Organizar: um nome do texto sem ficha, uma ficha solta e um lugar fora do mapa. Nada é feito sem o toque da pessoa,
 * tudo desfaz (menos "Pular", que só deixa para outro dia). No dia escolhido em Ajustes, o cartão vem em destaque.
 */
export function CareCard() {
  const { universe, undoable, go, readOnly, prefs } = useWorkspace()
  const [started, setStarted] = useState(false)
  const [skipped, setSkipped] = useState<string[]>([])
  const [done, setDone] = useState(0)
  const [aliasing, setAliasing] = useState(false)
  // Já cuidou hoje: o convite só volta amanhã.
  const [caredToday] = useState(() => recall(caredKey(universe.id)) === todayKey())
  const tasks = useMemo(() => careTasks(universe, skipped), [universe, skipped])
  const today = isCareDay(prefs.cuidar)
  if (readOnly || (!started && (caredToday || !tasks.length))) return null

  const task: CareTask | undefined = done < STEPS ? tasks[0] : undefined
  const next = () => {
    remember(caredKey(universe.id), todayKey())
    setAliasing(false)
    setDone((d) => d + 1)
  }
  const skip = () => {
    if (task) setSkipped((s) => [...s, task.key])
    next()
  }

  if (!started) {
    return (
      <section className={`arrival-care${today ? ' is-today' : ' is-line'}`} aria-label="Cuidar do mundo">
        <h3 className="arrival-h">{today ? `Hoje é dia de cuidar de ${universe.name}` : 'Cuidar do mundo'}</h3>
        <p>{today ? 'Dez minutos, três coisas pequenas, uma por vez. Nada é feito sem o seu toque.' : 'Dez minutos, três coisas pequenas.'}</p>
        <button type="button" className={today ? 'arrival-season-goal' : 'arrival-look'} onClick={() => setStarted(true)}>
          Começar
        </button>
      </section>
    )
  }

  if (!task) {
    return (
      <section className="arrival-care" aria-label="Cuidar do mundo">
        <h3 className="arrival-h">Cuidar do mundo</h3>
        <p role="status">
          {done === 0 ? 'Nada para cuidar agora.' : `Pronto: ${done === 1 ? '1 coisa' : `${done} coisas`} olhada${done === 1 ? '' : 's'}. Por hoje está bom.`}
        </p>
      </section>
    )
  }

  return (
    <section className="arrival-care" aria-label="Cuidar do mundo">
      <h3 className="arrival-h">
        Cuidar do mundo <span className="muted small">· {done + 1} de {Math.min(STEPS, done + tasks.length)}</span>
      </h3>
      {task.kind === 'nome' ? (
        <>
          <p>
            <strong>“{task.name.text}”</strong> aparece nas cenas e ainda não tem ficha.
          </p>
          <p className="muted small candidate-context">{snippet(task.name.source, task.name.index, task.name.index + task.name.text.length, 60)}</p>
          {aliasing ? (
            <EntityPicker
              label={`“${task.name.text}” é outro nome de…`}
              value={null}
              allowCreate={false}
              onChange={(id) => {
                const e = id ? byId(universe, 'entities', id) : undefined
                if (!id || !e) return
                undoable(`“${task.name.text}” agora é um nome de ${e.name}`, (u) => patch(u, 'entities', id, { aliases: [...new Set([...(byId(u, 'entities', id)?.aliases ?? []), task.name.text])] }))
                next()
              }}
            />
          ) : (
            <div className="arrival-care-actions">
              <button
                type="button"
                className="arrival-season-goal"
                onClick={() => {
                  undoable(`Ficha “${task.name.text}” criada`, (u) => insert(u, 'entities', draftEntity(task.name.guess, task.name.text))[0])
                  next()
                }}
              >
                Criar a ficha ({kindLabel(task.name.guess).toLowerCase()})
              </button>
              <button type="button" className="arrival-look" onClick={() => setAliasing(true)}>
                É outro nome de…
              </button>
              <button
                type="button"
                className="arrival-look"
                onClick={() => {
                  undoable(`“${task.name.text}” ignorado. Volta em Ajustes, em “Nomes que a descoberta não sugere”.`, (u) => ({
                    ...u,
                    settings: { ...u.settings, ignoredNames: [...new Set([...u.settings.ignoredNames, task.name.text])] },
                  }))
                  next()
                }}
              >
                Ignorar
              </button>
              <button type="button" className="arrival-look" onClick={skip}>
                Pular
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <p>
            <strong>{task.entityName}</strong> {task.kind === 'solta' ? 'ainda não tem nenhuma ligação.' : 'ainda não está no mapa.'}
          </p>
          <div className="arrival-care-actions">
            <button
              type="button"
              className="arrival-season-goal"
              onClick={() => {
                go(task.view, task.entityId)
              }}
            >
              {task.kind === 'solta' ? 'Abrir a ficha' : 'Abrir o mapa'}
            </button>
            <button type="button" className="arrival-look" onClick={skip}>
              Pular
            </button>
          </div>
        </>
      )}
    </section>
  )
}
