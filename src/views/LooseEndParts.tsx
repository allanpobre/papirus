import { Plus, Trash2, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { bookTitle, crossesBooks, endPath, endSummary, isLoose, looseStatus, sceneNumbers, sceneOptions, scenesAhead, type EndStep } from '../logic/looseEnds'
import { SEED_STATUS_LABEL } from '../model/labels'
import { SEED_STATUSES, type Seed, type SeedStatus } from '../model/schema'
import { byId, entityName, newId, patch, remove, sceneTitle } from '../model/universe'
import { useWorkspace } from '../state/workspace'
import { Field, Select } from '../ui/bits'
import { ConfirmButton } from '../ui/ConfirmButton'
import { EntityMultiPicker } from '../ui/EntityPicker'
import { Modal } from '../ui/Modal'

const nameOf = (s: Seed) => s.title || 'Sem título'
/** "Pista" é só a de um mistério; nas outras, é mais um lugar onde ela aparece. */
const clueWord = (s: Seed) => (s.kind === 'misterio' ? 'Pista' : 'Aparição')

/** As três respostas de uma ponta solta (já amarrei, vai voltar em…, deixar em aberto); nas outras, soltar de novo. */
export function EndAnswers({ seed: s }: { seed: Seed }) {
  const { universe, update, toast, readOnly } = useWorkspace()
  const [asking, setAsking] = useState<'amarrei' | 'volta' | null>(null)
  const [scene, setScene] = useState('')
  const all = useMemo(() => sceneOptions(universe), [universe])
  const ahead = useMemo(() => sceneOptions(universe, scenesAhead(universe, s)), [universe, s])
  if (readOnly) return null
  // A lista muda enquanto a pergunta está aberta (uma pista nova): vale o que se vê, nunca uma cena que já saiu dela.
  const picked = asking !== 'volta' || ahead.some((o) => o.value === scene) ? scene : (ahead[0]?.value ?? '')

  const answer = (changes: Partial<Seed>, text: string) => {
    const before = { status: s.status, payoffSceneId: s.payoffSceneId, doneAt: s.doneAt }
    update((u) => patch(u, 'seeds', s.id, changes))
    setAsking(null)
    toast(text, { action: { label: 'Desfazer', run: () => update((u) => patch(u, 'seeds', s.id, before)) } })
  }
  const ask = (what: 'amarrei' | 'volta') => {
    const list = what === 'amarrei' ? all : ahead
    setScene(list.some((o) => o.value === s.payoffSceneId) ? s.payoffSceneId! : what === 'volta' ? (list[0]?.value ?? '') : '')
    setAsking(asking === what ? null : what)
  }
  const tie = (payoffSceneId: string | null) => answer({ status: 'resolvida', payoffSceneId }, `“${nameOf(s)}” está amarrada.`)

  if (!isLoose(s))
    return (
      <div className="end-answers">
        <button type="button" className="btn btn-sm" onClick={() => answer({ status: looseStatus(s) }, `“${nameOf(s)}” está solta de novo.`)}>
          Soltar de novo
        </button>
      </div>
    )
  return (
    <>
      <div className="end-answers" role="group" aria-label={`O que fazer com “${nameOf(s)}”`}>
        <button type="button" className="btn btn-sm" aria-expanded={all.length ? asking === 'amarrei' : undefined} onClick={() => (all.length ? ask('amarrei') : tie(null))}>
          Já amarrei
        </button>
        {all.length > 0 && (
          <button type="button" className="btn btn-sm" aria-expanded={asking === 'volta'} onClick={() => ask('volta')}>
            Vai voltar em…
          </button>
        )}
        <button type="button" className="btn btn-sm" onClick={() => answer({ status: 'abandonada' }, `“${nameOf(s)}” fica em aberto, de propósito.`)}>
          Deixar em aberto
        </button>
      </div>
      {asking === 'volta' && !ahead.length && <p className="small muted end-ask">Ainda não há cena depois dela neste livro. Quando criar a cena, marque aqui.</p>}
      {asking && (asking === 'amarrei' || ahead.length > 0) && (
        <div className="end-ask">
          <Select
            label={asking === 'amarrei' ? 'Em que cena ela foi amarrada?' : 'Em que cena ela volta?'}
            value={picked}
            onChange={setScene}
            options={asking === 'amarrei' ? [{ value: '', label: 'Em que cena? (se quiser dizer)' }, ...all] : ahead}
          />
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => (asking === 'amarrei' ? tie(picked || null) : answer({ payoffSceneId: picked }, `“${nameOf(s)}” volta em “${sceneTitle(byId(universe, 'scenes', picked)!)}”.`))}
          >
            {asking === 'amarrei' ? 'Amarrar' : 'Marcar'}
          </button>
        </div>
      )}
    </>
  )
}

const STEP_TEXT: Record<Exclude<EndStep['kind'], 'pista'>, string> = { comeca: 'Começa aqui', volta: 'Vai voltar aqui', amarra: 'Amarrada aqui' }

/** O caminho da ponta, cena por cena. Tocar numa cena abre o texto dela. */
function EndPath({ seed }: { seed: Seed }) {
  const { universe, go } = useWorkspace()
  const numbers = useMemo(() => sceneNumbers(universe), [universe])
  const steps = useMemo(() => endPath(universe, seed), [universe, seed])
  const manyBooks = crossesBooks(steps)
  if (!steps.length) return <p className="small muted">Ela ainda não está em cena nenhuma. Diga onde começa em “Mudar”.</p>
  return (
    <ol className="end-path" aria-label="O caminho dela pelo livro">
      {steps.map((x) => (
        <li key={x.key} className={`is-${x.kind}`}>
          <span className="end-path-n" aria-hidden="true">
            {x.scene ? numbers.get(x.scene.id) : '–'}
          </span>
          <span>
            <span className="end-path-text">{x.kind === 'pista' ? x.text || clueWord(seed) : STEP_TEXT[x.kind]}</span>
            {x.scene ? (
              <button type="button" className="link-btn small" onClick={() => go('escrever', x.scene!.id)}>
                <span className="sr-only">Cena {numbers.get(x.scene.id)}: </span>
                {sceneTitle(x.scene)}
                {manyBooks && `, ${bookTitle(universe, x.scene)}`}
              </button>
            ) : (
              <span className="small muted">Sem cena ainda</span>
            )}
          </span>
        </li>
      ))}
    </ol>
  )
}

/** Mais um lugar por onde ela passou: uma frase e a cena. */
function AddClue({ seed: s }: { seed: Seed }) {
  const { universe, update } = useWorkspace()
  const [text, setText] = useState('')
  const [sceneId, setSceneId] = useState('')
  const scenes = useMemo(() => sceneOptions(universe), [universe])
  const word = clueWord(s)
  return (
    <form
      className="end-add"
      onSubmit={(e) => {
        e.preventDefault()
        if (!text.trim()) return
        // A primeira pista muda o estado: a ponta deixou de estar parada no lugar onde nasceu.
        update((u) => patch(u, 'seeds', s.id, { clues: [...s.clues, { id: newId(), text: text.trim(), sceneId: sceneId || null }], ...(s.status === 'aberta' ? { status: 'parcial' as const } : {}) }))
        setText('')
        setSceneId('')
      }}
    >
      <input className="input input-sm" aria-label={`Nova ${word.toLowerCase()}`} placeholder={s.kind === 'misterio' ? 'Mais uma pista…' : 'Onde ela aparece de novo…'} value={text} onChange={(e) => setText(e.target.value)} />
      {scenes.length > 0 && <Select label={`Cena da nova ${word.toLowerCase()}`} value={sceneId} onChange={setSceneId} options={[{ value: '', label: 'Em que cena?' }, ...scenes]} />}
      <button type="submit" className="btn btn-sm">
        <Plus size={14} aria-hidden="true" /> Guardar
      </button>
    </form>
  )
}

/** Tudo o que dá para mudar: só aparece quando a pessoa pede. */
function EndForm({ seed: s }: { seed: Seed }) {
  const { universe, update } = useWorkspace()
  const set = (c: Partial<Seed>) => update((u) => patch(u, 'seeds', s.id, c))
  const scenes = useMemo(() => [{ value: '', label: '—' }, ...sceneOptions(universe)], [universe])
  const word = clueWord(s)
  return (
    <>
      <div className="form-grid end-form">
        <Field label="Título" wide>
          {(id) => <input id={id} className="input" value={s.title} onChange={(e) => set({ title: e.target.value })} />}
        </Field>
        <Field label="Descrição" wide>
          {(id) => <textarea id={id} className="input textarea" rows={3} value={s.description} onChange={(e) => set({ description: e.target.value })} />}
        </Field>
        <Field label="Começa em">{(id) => <Select id={id} value={s.setupSceneId ?? ''} onChange={(v) => set({ setupSceneId: v || null })} options={scenes} />}</Field>
        <Field label={isLoose(s) ? 'Volta em' : 'Amarrada em'}>{(id) => <Select id={id} value={s.payoffSceneId ?? ''} onChange={(v) => set({ payoffSceneId: v || null })} options={scenes} />}</Field>
        <Field label="Estado">
          {(id) => <Select<SeedStatus> id={id} value={s.status} onChange={(v) => set({ status: v })} options={SEED_STATUSES.map((x) => ({ value: x, label: SEED_STATUS_LABEL[x] }))} />}
        </Field>
        <Field label="Tipo">
          {(id) => (
            <Select
              id={id}
              value={s.kind}
              onChange={(v) => set({ kind: v })}
              options={[
                { value: 'semente', label: 'Algo que vai voltar' },
                { value: 'misterio', label: 'Uma pergunta, com pistas' },
              ]}
            />
          )}
        </Field>
        <div className="field-wide">
          <EntityMultiPicker label="Envolve" value={s.entityIds} onChange={(ids) => set({ entityIds: ids })} />
        </div>
      </div>
      {s.clues.length > 0 && (
        <>
          <h3 className="section-title">{s.kind === 'misterio' ? 'Pistas' : 'Onde mais ela aparece'}</h3>
          <ul className="clues">
            {s.clues.map((c) => (
              <li key={c.id} className="clue">
                <input className="input input-sm" aria-label={word} value={c.text} onChange={(e) => set({ clues: s.clues.map((x) => (x.id === c.id ? { ...x, text: e.target.value } : x)) })} />
                <Select label={`Cena da ${word.toLowerCase()}`} value={c.sceneId ?? ''} onChange={(v) => set({ clues: s.clues.map((x) => (x.id === c.id ? { ...x, sceneId: v || null } : x)) })} options={scenes} />
                <button type="button" className="btn-icon btn-sm" aria-label={`Remover ${word.toLowerCase()}`} onClick={() => set({ clues: s.clues.filter((x) => x.id !== c.id) })}>
                  <X size={14} />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

/** A janela de uma ponta: o caminho dela pelo livro e as respostas. Os campos ficam atrás de "Mudar". */
export function LooseEndDialog({ seed: s, onClose }: { seed: Seed; onClose: () => void }) {
  const { universe, undoable, readOnly } = useWorkspace()
  const [editing, setEditing] = useState(false)
  // Um título comprido (uma pergunta inteira) tomava meia janela no celular: ele desce para o texto.
  const long = nameOf(s).length > 60
  return (
    <Modal
      about="Algo da história que ainda não se resolveu. A lista mostra as cenas por onde ela passa: toque numa para abrir. Embaixo, diga o que fazer com ela."
      title={long ? 'Ponta solta' : nameOf(s)}
      onClose={onClose}
      size="lg"
      footer={
        <>
          {!readOnly && (
            <ConfirmButton
              question="Apagar esta ponta?"
              confirmLabel="Apagar"
              onConfirm={() => {
                undoable('Ponta apagada', (u) => remove(u, 'seeds', s.id))
                onClose()
              }}
            >
              <Trash2 size={15} /> Apagar
            </ConfirmButton>
          )}
          {!readOnly && (
            <button type="button" className="btn" aria-pressed={editing} onClick={() => setEditing(!editing)}>
              {editing ? 'Ver o caminho' : 'Mudar'}
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Pronto
          </button>
        </>
      }
    >
      {editing ? (
        <EndForm seed={s} />
      ) : (
        <div className="end-read">
          {long && <p className="end-title">{nameOf(s)}</p>}
          <p className={`small seed-status seed-${s.status}`}>{endSummary(universe, s)}</p>
          {s.description && <p>{s.description}</p>}
          {s.entityIds.length > 0 && <p className="small muted">Envolve {s.entityIds.map((id) => entityName(universe, id)).join(', ')}.</p>}
          <EndPath seed={s} />
          {!readOnly && <AddClue seed={s} />}
          <EndAnswers key={s.status} seed={s} />
        </div>
      )}
    </Modal>
  )
}
