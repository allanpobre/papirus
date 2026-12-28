import { Save, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { fold } from '../../logic/text'
import type { Session } from '../../model/schema'
import { patch } from '../../model/universe'
import { applySaved, removeBoard, saveBoard } from '../../rpg/board'
import { currentBeat } from '../../rpg/stage'
import { useWorkspace } from '../../state/workspace'
import { ConfirmButton } from '../../ui/ConfirmButton'
import { Fold } from '../../ui/Fold'

/** Os tabuleiros guardados: guardar o de agora, usar outro, e o lugar do mundo de cada um. */
export function SavedBoards({ session }: { session: Session }) {
  const { universe, update, toast } = useWorkspace()
  const [name, setName] = useState(currentBeat(session)?.title ?? session.title)
  const places = universe.entities.filter((e) => e.kind === 'lugar' || e.kind === 'reino').sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  const same = universe.boards.find((b) => fold(b.name) === fold(name.trim()))
  return (
    <Fold id="tabuleiros" title={universe.boards.length ? `Guardados (${universe.boards.length})` : 'Guardar para usar de novo'} defaultOpen={false}>
      <div className="mt-corpo">
        <form
          className="inline-fields"
          onSubmit={(e) => {
            e.preventDefault()
            if (!name.trim()) return
            update((u) => saveBoard(u, session.id, name))
            toast(same ? `“${same.name}” atualizado.` : `“${name.trim()}” guardado.`)
          }}
        >
          <input className="input input-sm" aria-label="Nome do tabuleiro" placeholder="Nome do tabuleiro" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
          <button type="submit" className="btn btn-sm" disabled={!name.trim()}>
            <Save size={15} aria-hidden="true" /> {same ? 'Atualizar' : 'Guardar'}
          </button>
        </form>
        {universe.boards.length > 0 && (
          <ul className="mt-guardados" aria-label="Tabuleiros guardados">
            {universe.boards.map((b) => (
              <li key={b.id}>
                <strong>{b.name}</strong>
                <ConfirmButton className="btn btn-sm" question="Trocar o tabuleiro de agora por este?" confirmLabel="Trocar" onConfirm={() => update((u) => applySaved(u, session.id, b.id))}>
                  Usar
                </ConfirmButton>
                <ConfirmButton className="btn-icon btn-sm" title={`Apagar ${b.name}`} question="Apagar este guardado?" confirmLabel="Apagar" onConfirm={() => update((u) => removeBoard(u, b.id))}>
                  <Trash2 size={15} />
                </ConfirmButton>
                {places.length > 0 && (
                  <label className="mt-campo">
                    <span>Lugar do mundo</span>
                    <select className="input select input-sm" aria-label={`Lugar de ${b.name}`} value={b.placeId ?? ''} onChange={(e) => update((u) => patch(u, 'boards', b.id, { placeId: e.target.value || null }))}>
                      <option value="">Nenhum</option>
                      {places.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </li>
            ))}
          </ul>
        )}
        {universe.boards.length > 0 && places.length > 0 && <p className="muted small">Com um lugar marcado, a luta numa cena com o nome dele já começa neste tabuleiro.</p>}
      </div>
    </Fold>
  )
}
