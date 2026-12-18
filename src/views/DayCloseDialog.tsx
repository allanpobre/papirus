import { useMemo, useState } from 'react'
import { addToShelf, dayClose, readShelf, SHELF_EVENT, shelfKey } from '../logic/dayClose'
import { nextNoteOf, setNextNote } from '../logic/homeToday'
import { recall, remember } from '../state/prefs'
import { useWorkspace } from '../state/workspace'
import { Modal } from '../ui/Modal'
import { Estante } from '../ui/Estante'
import { Rosto } from '../ui/Rosto'
import { Picture } from '../images/Picture'

export function DayCloseDialog({ onClose }: { onClose: () => void }) {
  const { universe, update, toast, readOnly } = useWorkspace()
  const day = useMemo(() => dayClose(universe), [universe])
  const [quoteAt, setQuoteAt] = useState(0)
  const quote = day.quotes[quoteAt % Math.max(1, day.quotes.length)] ?? ''
  const existing = nextNoteOf(universe)?.text ?? ''
  const [note, setNote] = useState('')
  const [shelf] = useState(() => readShelf(recall(shelfKey(universe.id))))
  const shown = useMemo(
    () => (day.empty ? shelf : addToShelf(shelf, { day: day.day, words: day.words, colorId: day.colorId, quote })),
    [shelf, day, quote],
  )
  const faces = day.faceIds
    .map((id) => universe.entities.find((e) => e.id === id))
    .filter((e): e is NonNullable<typeof e> => !!e && e.canon !== 'secreto')
  // Onde foi hoje: o lugar da cena mais recente (nunca um segredo), com a imagem dele quando tem.
  const place = universe.entities.find((e) => e.id === day.colorId && e.kind === 'lugar' && e.canon !== 'secreto')
  const [head, ...rest] = day.lines

  const finish = () => {
    if (!readOnly) {
      if (note.trim() && note.trim() !== existing) update((u) => setNextNote(u, note, day.sceneId))
      if (!day.empty) {
        remember(shelfKey(universe.id), JSON.stringify(addToShelf(shelf, { day: day.day, words: day.words, colorId: day.colorId, quote })))
        window.dispatchEvent(new Event(SHELF_EVENT))
        toast('Mais um livro na estante. Por hoje está ótimo.')
      }
    }
    onClose()
  }

  return (
    <Modal
      title="Fechar o dia"
      className="is-dayclose"
      onClose={onClose}
      footer={
        <button type="button" className="btn btn-primary" data-autofocus onClick={finish}>
          Por hoje está ótimo
        </button>
      }
    >
      <div className="dayclose">
        {day.empty ? (
          <p>Hoje ainda não teve nada por aqui, e tudo bem. Por hoje está ótimo mesmo assim.</p>
        ) : (
          <>
            <section aria-label="O que você fez hoje">
              <h3 className="dayclose-h">O que você fez hoje</h3>
              {head && <p className="dayclose-head">{head}.</p>}
              {rest.length > 0 && (
                <ul className="dayclose-lines">
                  {rest.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              )}
              {faces.length > 0 && (
                <div className="dayclose-faces" role="img" aria-label={`Quem apareceu: ${faces.map((e) => e.name || 'Sem nome').join(', ')}`}>
                  {faces.map((e) => (
                    <span key={e.id} className="dayclose-face">
                      <Rosto ficha={e} size="m" />
                      <span aria-hidden="true">{(e.name || 'Sem nome').split(/\s+/)[0]}</span>
                    </span>
                  ))}
                </div>
              )}
            </section>
            {place && (
              <section className="dayclose-place" aria-label="Onde foi hoje">
                {place.image && (
                  <div className="dayclose-place-pic" aria-hidden="true">
                    <Picture value={place.image} alt="" />
                  </div>
                )}
                <div>
                  <h3 className="dayclose-h">Onde foi hoje</h3>
                  <p className="dayclose-place-name">{place.name}</p>
                </div>
              </section>
            )}
            {quote && (
              <section className="dayclose-card" aria-label="A frase do dia">
                <h3 className="dayclose-h">A frase do dia</h3>
                <blockquote className="dayclose-quote">{quote}</blockquote>
                {day.quotes.length > 1 && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setQuoteAt((n) => n + 1)}>
                    Outra frase
                  </button>
                )}
              </section>
            )}
            {!readOnly && (
              <section className="dayclose-paper" aria-label="Bilhete para amanhã">
                <h3 className="dayclose-h">Bilhete para amanhã</h3>
                <label className="sr-only" htmlFor="dayclose-note">
                  O que acontece depois?
                </label>
                <textarea
                  id="dayclose-note"
                  className="input textarea"
                  rows={2}
                  maxLength={280}
                  value={note}
                  placeholder={existing ? `Já tem um bilhete: “${existing}”. Escreva outro para trocar.` : 'O que acontece depois? Uma linha para começar amanhã sem travar.'}
                  onChange={(e) => setNote(e.target.value)}
                />
                <p className="muted small">Se ainda não sabe, deixe em branco: o bilhete de antes fica como está.</p>
              </section>
            )}
          </>
        )}
        <Estante books={shown} today={day.day} />
      </div>
    </Modal>
  )
}
