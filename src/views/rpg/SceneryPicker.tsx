import { useState } from 'react'
import { Picture } from '../../images/Picture'
import { SCENERIES, type Session } from '../../model/schema'
import { autoScenery, beatScenery, SCENERY_LABEL, sceneryPlaces } from '../../rpg/scenery'
import { editBeat } from '../../rpg/stage'
import { useWorkspace } from '../../state/workspace'
import { Cenario } from '../../ui/Cenario'
import { Modal } from '../../ui/Modal'

const SHOWN = 12

/** O que vai atrás da cena: um cenário pintado do app ou um lugar do mundo que tenha imagem. */
export function SceneryPicker({ session, beatId, onClose }: { session: Session; beatId: string; onClose: () => void }) {
  const { universe, update } = useWorkspace()
  const [all, setAll] = useState(false)
  const beat = session.beats.find((b) => b.id === beatId)
  if (!beat) return null
  const now = beatScenery(universe, beat)
  const auto = autoScenery(beat.title, beat.mood)
  const places = sceneryPlaces(universe)
  // O lugar escolhido vem primeiro: senão, numa lista comprida, ele ficaria escondido.
  const listed = all ? places : [...places].sort((a, b) => Number(b.id === beat.placeId) - Number(a.id === beat.placeId)).slice(0, SHOWN)
  const pick = (change: Parameters<typeof editBeat>[3]) => {
    update((u) => editBeat(u, session.id, beat.id, change))
    onClose()
  }
  return (
    <Modal title={`Cenário de “${beat.title}”`} about="O que aparece atrás da cena, aqui e no celular dos jogadores." className="is-mesa-folha" onClose={onClose}>
      <div data-autofocus tabIndex={-1} className="mesa-folha-corpo cen-pick">
        <ul className="cen-grid" aria-label="Cenários prontos">
          {SCENERIES.map((id) => (
            <li key={id}>
              {/* Escolher o que o app já escolheria deixa no automático: se o nome da cena mudar, o cenário acompanha. */}
              <button type="button" className="cen-card" aria-pressed={!now.image && now.scenery === id} onClick={() => pick({ scenery: id === auto ? undefined : id, placeId: undefined })}>
                <Cenario scenery={id} />
                <span>{SCENERY_LABEL[id]}</span>
              </button>
            </li>
          ))}
        </ul>
        <h3 className="section-label">Lugares do seu mundo</h3>
        {places.length === 0 ? (
          <p className="muted small">Nenhum lugar com imagem ainda. Ponha uma imagem na ficha de um lugar, e ele aparece aqui.</p>
        ) : (
          <ul className="cen-grid" aria-label="Lugares do seu mundo">
            {listed.map((p) => (
              <li key={p.id}>
                <button type="button" className="cen-card" aria-pressed={Boolean(now.image) && beat.placeId === p.id} onClick={() => pick({ placeId: p.id })}>
                  <span className="cenario" aria-hidden="true">
                    <Picture value={p.image} className="cenario-img" />
                  </span>
                  <span>{p.name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {places.length > listed.length && (
          <button type="button" className="btn btn-sm" onClick={() => setAll(true)}>
            Ver os {places.length} lugares
          </button>
        )}
      </div>
    </Modal>
  )
}
