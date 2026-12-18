import { useMemo, useState } from 'react'
import { addToShelf, dayClose, readShelf, type ShelfBook } from '../logic/dayClose'
import { nextNoteOf, setNextNote } from '../logic/homeToday'
import { recall, remember } from '../state/prefs'
import { useWorkspace } from '../state/workspace'
import { Modal } from '../ui/Modal'
import { Rosto } from '../ui/Rosto'
import { faceColor } from '../ui/rosto'

const shelfKey = (universeId: string) => `estante:${universeId}`

/** A estante: um livro por dia de trabalho, na cor do lugar da cena. O de hoje, destacado. */
function Shelf({ books, today }: { books: ShelfBook[]; today: string }) {
  if (!books.length) return null
  const shown = books.slice(-40)
  return (
    <section className="dayclose-shelf" aria-label="A estante">
      <ul className="dayclose-books">
        {shown.map((b) => (
          <li
            key={b.day}
            className={`dayclose-book${b.day === today ? ' is-today' : ''}`}
            style={{ '--livro': faceColor(b.colorId ?? b.day, 'personagem'), '--alto': `${Math.min(64, 34 + Math.round(Math.sqrt(b.words) / 1.4))}px` } as React.CSSProperties}
            title={`${b.day.split('-').reverse().join('/')} · ${b.words.toLocaleString('pt-BR')} palavras${b.quote ? ` · “${b.quote}”` : ''}`}
          />
        ))}
      </ul>
      <p className="muted small">{books.length === 1 ? '1 livro na estante' : `${books.length} livros na estante`}. Ela só cresce: uma pausa deixa tudo como está.</p>
    </section>
  )
}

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
  const faces = day.faceIds.map((id) => universe.entities.find((e) => e.id === id)).filter((e) => !!e)

  const finish = () => {
    if (!readOnly) {
      if (note.trim() && note.trim() !== existing) update((u) => setNextNote(u, note, day.sceneId))
      if (!day.empty) {
        remember(shelfKey(universe.id), JSON.stringify(addToShelf(shelf, { day: day.day, words: day.words, colorId: day.colorId, quote })))
        toast('Mais um livro na estante. Por hoje está ótimo.')
      }
    }
    onClose()
  }

  return (
    <Modal
      title="Fechar o dia"
      onClose={onClose}
      footer={
        <button type="button" className="btn btn-primary" onClick={finish}>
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
              <ul className="dayclose-lines">
                {day.lines.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
              {faces.length > 0 && (
                <div className="dayclose-faces" role="img" aria-label={`Quem apareceu: ${faces.map((e) => e.name || 'Sem nome').join(', ')}`}>
                  {faces.map((e) => (
                    <Rosto key={e.id} ficha={e} size="p" />
                  ))}
                </div>
              )}
            </section>
            {quote && (
              <section aria-label="A frase do dia">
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
              <section aria-label="Bilhete para amanhã">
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
        <Shelf books={shown} today={day.day} />
      </div>
    </Modal>
  )
}
