import { Trash2, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { factSentence } from '../logic/codex'
import { sceneOptions } from '../logic/looseEnds'
import { TRUTH } from '../logic/whoKnows'
import { KNOWLEDGE_LABEL } from '../model/labels'
import { KNOWLEDGE_STATES, type Fact, type KnowledgeState } from '../model/schema'
import { byId, draftKnowledge, entityName, insert, patch, remove, removeFact, sceneTitle } from '../model/universe'
import { useWorkspace } from '../state/workspace'
import { Field, Select } from '../ui/bits'
import { ConfirmButton } from '../ui/ConfirmButton'
import { EntityPicker } from '../ui/EntityPicker'
import { FactDialog } from '../ui/FactDialog'
import { Modal } from '../ui/Modal'
import { Rosto } from '../ui/Rosto'

/** Um segredo aberto: quem sabe e desde quando, e onde o leitor descobre. O resto do fato fica atrás de "Mudar". */
export function SecretDialog({ fact, onPerson, onClose }: { fact: Fact; onPerson: (id: string) => void; onClose: () => void }) {
  const { universe, update, undoable, go, readOnly, toast } = useWorkspace()
  const [editing, setEditing] = useState(false)
  const scenes = useMemo(() => sceneOptions(universe), [universe])
  const place = useMemo(() => new Map(scenes.map((s, i) => [s.value, i])), [scenes])
  const at = (id: string | null) => (id ? (place.get(id) ?? -1) : -1)
  const entries = universe.knowledge.filter((k) => k.factId === fact.id && byId(universe, 'entities', k.holderId)).sort((a, b) => at(a.sinceSceneId) - at(b.sinceSceneId))
  const source = byId(universe, 'scenes', fact.sourceSceneId)
  /** Quem descobre costuma descobrir na cena do segredo. Quem já está na lista muda depois disso: a marca nova vai para a cena seguinte. */
  const add = (id: string) => {
    const before = entries.filter((k) => k.holderId === id).map((k) => at(k.sinceSceneId))
    const i = Math.max(at(source?.id ?? null), ...before.map((n) => n + 1))
    if (before.length && i >= scenes.length) return toast(`${entityName(universe, id)} já está na lista.`)
    update((u) => insert(u, 'knowledge', { ...draftKnowledge(id, fact.id), sinceSceneId: scenes[i]?.value ?? null })[0])
  }
  if (editing) return <FactDialog initial={fact} factId={fact.id} title="Mudar o segredo" onClose={() => setEditing(false)} />
  return (
    <Modal
      about="Quem sabe disto, desde qual cena, e onde o leitor descobre. O que ninguém marcou, o Papirus não adivinha."
      title={factSentence(universe, fact) || 'Sem texto'}
      onClose={onClose}
      size="lg"
      footer={
        <>
          {!readOnly && (
            <ConfirmButton
              question="Apagar este segredo?"
              confirmLabel="Apagar"
              onConfirm={() => {
                undoable('Segredo apagado', (u) => removeFact(u, fact.id))
                onClose()
              }}
            >
              <Trash2 size={15} /> Apagar
            </ConfirmButton>
          )}
          {!readOnly && (
            <button type="button" className="btn" onClick={() => setEditing(true)}>
              Mudar
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Pronto
          </button>
        </>
      }
    >
      <div className="secret-read">
        {(TRUTH[fact.canon] || fact.speakerId) && (
          <p className="small muted">
            {TRUTH[fact.canon]} {fact.speakerId && `Quem diz é ${entityName(universe, fact.speakerId)}.`}
          </p>
        )}
        {fact.quote && <p className="fact-quote">“{fact.quote}”</p>}
        {fact.note && <p className="small">{fact.note}</p>}
        <section aria-label="Quem sabe">
          <h3 className="section-label">Quem sabe</h3>
          {entries.length === 0 && <p className="small muted">Você ainda não marcou ninguém.</p>}
          <ul className="secret-who">
            {entries.map((k) => {
              const e = byId(universe, 'entities', k.holderId)!
              return (
                <li key={k.id}>
                  <button type="button" className="secret-name" onClick={() => onPerson(e.id)}>
                    <Rosto ficha={e} size="m" />
                    <span>
                      <span className="sr-only">Ver tudo o que sabe: </span>
                      {e.name || 'Sem nome'}
                    </span>
                  </button>
                  {readOnly ? (
                    <span className="small muted">
                      {KNOWLEDGE_LABEL[k.state]}, {k.sinceSceneId && place.has(k.sinceSceneId) ? `desde a cena ${scenes[at(k.sinceSceneId)].label}` : 'desde sempre'}
                    </span>
                  ) : (
                    <>
                      <Select<KnowledgeState> label={`Como ${e.name} sabe`} value={k.state} onChange={(v) => update((u) => patch(u, 'knowledge', k.id, { state: v }))} options={KNOWLEDGE_STATES.map((s) => ({ value: s, label: KNOWLEDGE_LABEL[s] }))} />
                      <Select
                        label={`Desde quando ${e.name} sabe`}
                        value={k.sinceSceneId && place.has(k.sinceSceneId) ? k.sinceSceneId : ''}
                        onChange={(v) => update((u) => patch(u, 'knowledge', k.id, { sinceSceneId: v || null }))}
                        options={[{ value: '', label: 'Desde sempre' }, ...scenes.map((s) => ({ value: s.value, label: `Desde a cena ${s.label}` }))]}
                      />
                      <button type="button" className="btn-icon" aria-label={`Tirar ${e.name}`} onClick={() => undoable('Tirado de quem sabe', (u) => remove(u, 'knowledge', k.id))}>
                        <X size={16} />
                      </button>
                    </>
                  )}
                </li>
              )
            })}
          </ul>
          {!readOnly && (
            <EntityPicker
              key={entries.length}
              label="Mais alguém sabe?"
              placeholder="O nome de quem sabe…"
              value={null}
              allowCreate={false}
              onChange={(id) => id && add(id)}
            />
          )}
        </section>
        {/* Com um trecho guardado, a cena é a do trecho: só se abre. */}
        {source && (fact.quote || readOnly) ? (
          <p>
            O leitor descobre em{' '}
            <button type="button" className="link-btn" onClick={() => go('escrever', source.id)}>
              {sceneTitle(source)}
            </button>
            .
          </p>
        ) : (
          !readOnly &&
          scenes.length > 0 && (
            <Field label="O leitor descobre em">
              {(id) => <Select id={id} value={source?.id ?? ''} onChange={(v) => update((u) => patch(u, 'facts', fact.id, { sourceSceneId: v || null }))} options={[{ value: '', label: 'Nenhuma cena ainda' }, ...scenes]} />}
            </Field>
          )
        )}
      </div>
    </Modal>
  )
}
