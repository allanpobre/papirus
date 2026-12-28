import { Grid3x3, Minus, Plus } from 'lucide-react'
import { useState } from 'react'
import type { Session } from '../../model/schema'
import { byId } from '../../model/universe'
import { sortedMonsters } from '../../rpg/bestiary'
import { boardForBeat, chooseBoard } from '../../rpg/board'
import { savedFor } from '../../rpg/savedBoards'
import { editBeat } from '../../rpg/stage'
import { addStarterMonsters, missingStarters } from '../../rpg/starterBestiary'
import { useWorkspace } from '../../state/workspace'
import { Modal } from '../../ui/Modal'
import { BoardEditor } from './BoardEditor'
import { useRpg } from './rpgContext'

/** "3 Lobo, 1 Ogro": quem está marcado para lutar nesta cena. */
export const foesLabel = (names: (id: string) => string | undefined, foes: Session['beats'][number]['foes']) =>
  (foes ?? [])
    .flatMap((f) => (names(f.monsterId) ? [`${f.count} ${names(f.monsterId)}`] : []))
    .join(', ')

/** Quem entra na luta desta cena: ao tocar em "Luta!", eles já aparecem. */
export function SceneFoes({ session, beatId, onClose }: { session: Session; beatId: string; onClose: () => void }) {
  const { universe, update } = useWorkspace()
  const { group } = useRpg()
  const [building, setBuilding] = useState<string | null>(null)
  const beat = session.beats.find((b) => b.id === beatId)
  if (!beat) return null
  const monsters = sortedMonsters(universe)
  const countOf = (id: string) => beat.foes?.find((f) => f.monsterId === id)?.count ?? 0
  const set = (id: string, count: number) =>
    update((u) => {
      const foes = (byId(u, 'sessions', session.id)?.beats.find((b) => b.id === beatId)?.foes ?? []).filter((f) => f.monsterId !== id)
      return editBeat(u, session.id, beatId, { foes: count > 0 ? [...foes, { monsterId: id, count }] : foes })
    })
  const auto = savedFor(universe, { ...beat, boardId: undefined })
  const mount = () => {
    const now = savedFor(universe, beat)
    if (now) return setBuilding(now.id)
    let made: string | null = null
    update((u) => {
      const [next, id] = boardForBeat(u, session.id, beatId)
      made = id
      return next
    })
    setBuilding(made)
  }
  if (building) return <BoardEditor session={session} savedId={building} onClose={() => setBuilding(null)} />
  return (
    <Modal title={`A luta de “${beat.title}”`} about="O tabuleiro e os inimigos desta cena. Quando você tocar em “Luta!”, tudo já está pronto. Só você vê." className="is-mesa-folha" onClose={onClose}>
      <div data-autofocus tabIndex={-1} className="mesa-folha-corpo mt-corpo">
        {group.fightView !== 'rostos' && (
          <>
            <h3 className="section-title">Tabuleiro</h3>
            <select className="input select" aria-label="Tabuleiro desta cena" value={byId(universe, 'boards', beat.boardId)?.id ?? ''} onChange={(e) => update((u) => chooseBoard(u, session.id, beatId, e.target.value || undefined))}>
              <option value="">{auto ? `Do lugar: ${auto.name}` : 'O que combina com a cena'}</option>
              {universe.boards.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <button type="button" className="btn btn-sm mt-zerar" onClick={mount}>
              <Grid3x3 size={15} aria-hidden="true" /> {beat.boardId || auto ? 'Montar este tabuleiro' : 'Montar um para esta cena'}
            </button>
          </>
        )}
        <h3 className="section-title">Inimigos</h3>
        {beat.fought && <p className="muted small">A luta desta cena já aconteceu: numa nova, ponha quem entra na hora.</p>}
        {monsters.map((m) => (
          <div key={m.id} className="mt-conta" role="group" aria-label={m.name}>
            <span>{m.name}</span>
            <button type="button" className="btn-icon" aria-label={`Menos ${m.name}`} disabled={!countOf(m.id)} onClick={() => set(m.id, countOf(m.id) - 1)}>
              <Minus size={16} />
            </button>
            <output className="tabular">{countOf(m.id)}</output>
            <button type="button" className="btn-icon" aria-label={`Mais ${m.name}`} disabled={countOf(m.id) >= 20} onClick={() => set(m.id, countOf(m.id) + 1)}>
              <Plus size={16} />
            </button>
          </div>
        ))}
        {missingStarters(universe).length > 0 && (
          <button type="button" className="btn btn-sm mt-zerar" onClick={() => update((u) => addStarterMonsters(u)[0])}>
            <Plus size={15} aria-hidden="true" /> Trazer inimigos comuns
          </button>
        )}
      </div>
    </Modal>
  )
}
