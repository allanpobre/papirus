import { Minus, Plus } from 'lucide-react'
import type { Session } from '../../model/schema'
import { byId } from '../../model/universe'
import { sortedMonsters } from '../../rpg/bestiary'
import { editBeat } from '../../rpg/stage'
import { addStarterMonsters, missingStarters } from '../../rpg/starterBestiary'
import { useWorkspace } from '../../state/workspace'
import { Modal } from '../../ui/Modal'

/** "3 Lobo, 1 Ogro": quem está marcado para lutar nesta cena. */
export const foesLabel = (names: (id: string) => string | undefined, foes: Session['beats'][number]['foes']) =>
  (foes ?? [])
    .flatMap((f) => (names(f.monsterId) ? [`${f.count} ${names(f.monsterId)}`] : []))
    .join(', ')

/** Quem entra na luta desta cena: ao tocar em "Luta!", eles já aparecem. */
export function SceneFoes({ session, beatId, onClose }: { session: Session; beatId: string; onClose: () => void }) {
  const { universe, update } = useWorkspace()
  const beat = session.beats.find((b) => b.id === beatId)
  if (!beat) return null
  const monsters = sortedMonsters(universe)
  const countOf = (id: string) => beat.foes?.find((f) => f.monsterId === id)?.count ?? 0
  const set = (id: string, count: number) =>
    update((u) => {
      const foes = (byId(u, 'sessions', session.id)?.beats.find((b) => b.id === beatId)?.foes ?? []).filter((f) => f.monsterId !== id)
      return editBeat(u, session.id, beatId, { foes: count > 0 ? [...foes, { monsterId: id, count }] : foes })
    })
  return (
    <Modal title={`Inimigos de “${beat.title}”`} about="Quando você tocar em “Luta!” nesta cena, eles já entram. Só você vê esta lista." className="is-mesa-folha" onClose={onClose}>
      <div data-autofocus tabIndex={-1} className="mesa-folha-corpo mt-corpo">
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
