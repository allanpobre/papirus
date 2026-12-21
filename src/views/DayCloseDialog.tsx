import '@fontsource/caveat/latin-600.css'
import { ArrowLeft, BookOpen, ChevronRight } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { addToShelf, dayClose, readShelf, SHELF_EVENT, shelfKey, shortName, type ShelfBook } from '../logic/dayClose'
import { bookTitle } from '../export/bookDesign'
import { shelf as books } from '../export/shelf'
import { nextNoteOf, setNextNote } from '../logic/homeToday'
import { byId, sceneTitle } from '../model/universe'
import { recall, remember } from '../state/prefs'
import { useWorkspace } from '../state/workspace'
import { Modal } from '../ui/Modal'
import { EstantePage } from '../ui/EstantePage'
import { Rosto } from '../ui/Rosto'
import { Picture } from '../images/Picture'
import type { DayCloseStart } from './dayCloseEvents'

// A diagramação (Paged.js) só carrega quando alguém pede para ver a página de hoje.
const TodayPage = lazy(() => import('../book/TodayPage'))

const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

/**
 * Fechar o dia (o desenho do plano 11): uma manchete que conta o que aconteceu na história, a frase, o bilhete e, no
 * fim, o livro do dia indo para a estante. No caminho, dá para ver como o texto de hoje fica no livro.
 */
export function DayCloseDialog({ start = 'dia', onClose }: { start?: DayCloseStart; onClose: () => void }) {
  const { universe, update, readOnly } = useWorkspace()
  const [step, setStep] = useState<'dia' | 'livro' | 'estante'>(start)
  const day = useMemo(() => dayClose(universe), [universe])
  const [quoteAt, setQuoteAt] = useState(0)
  const quote = day.quotes[quoteAt % Math.max(1, day.quotes.length)]
  const existing = nextNoteOf(universe)?.text ?? ''
  const [note, setNote] = useState(existing)
  const [shelf, setShelf] = useState(() => readShelf(recall(shelfKey(universe.id))))
  const faces = day.faceIds
    .map((id) => universe.entities.find((e) => e.id === id))
    .filter((e): e is NonNullable<typeof e> => !!e && e.canon !== 'secreto')
    .slice(0, 5)
  // Onde foi hoje: o lugar da cena mais recente (nunca um segredo), com a imagem dele quando tem.
  const place = universe.entities.find((e) => e.id === day.colorId && e.kind === 'lugar' && e.canon !== 'secreto')
  const counts = day.counts.join(' · ')

  /** Guarda o bilhete e o livro do dia, e mostra a estante com ele. */
  const keep = () => {
    if (note.trim() !== existing) update((u) => setNextNote(u, note, day.sceneId))
    const next = addToShelf(shelf, { day: day.day, words: day.words, colorId: day.colorId, quote: quote?.text ?? '' })
    remember(shelfKey(universe.id), JSON.stringify(next))
    window.dispatchEvent(new Event(SHELF_EVENT))
    setShelf(next)
    setStep('estante')
  }
  /** O nome no cartão: o do livro pronto, ou o do lugar da cena do dia (sem lugar, a própria cena); nunca um segredo. */
  const nameOf = (b: ShelfBook) => {
    if (b.done) {
      const book = books(universe).find((x) => x.id === b.bookId)
      return book ? bookTitle(universe, book) : ''
    }
    const e = byId(universe, 'entities', b.colorId ?? '')
    if (e) return e.canon === 'secreto' ? '' : e.name
    const s = byId(universe, 'scenes', b.colorId ?? '')
    return s ? sceneTitle(s) : ''
  }
  // Ao trocar de passo, a janela sobe e o foco vai para o botão do passo novo.
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const box = document.querySelector('.modal.is-dayclose')
    box?.querySelector('.modal-body')?.scrollTo({ top: 0 })
    box?.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true })
  }, [step])
  const canKeep = !readOnly && !day.empty

  return (
    <Modal
      title={step === 'estante' ? `A estante · ${shortName(universe)}` : `Fechar o dia · ${step === 'livro' ? 'no livro' : WEEKDAYS[new Date(`${day.day}T12:00:00`).getDay()]}`}
      className={step === 'estante' ? 'is-dayclose is-estante' : 'is-dayclose'}
      onClose={onClose}
      footer={
        step === 'livro' ? (
          <>
            <button type="button" className="btn dayclose-back" onClick={() => setStep('dia')}>
              <ArrowLeft size={16} aria-hidden="true" /> Voltar
            </button>
            {canKeep && (
              <button type="button" className="btn btn-primary" data-autofocus onClick={keep}>
                Pôr na estante
              </button>
            )}
          </>
        ) : step === 'dia' && canKeep ? (
          <button type="button" className="btn btn-primary" data-autofocus onClick={keep}>
            Pôr o livro na estante
          </button>
        ) : (
          <button type="button" className="btn btn-primary" data-autofocus onClick={onClose}>
            {start === 'estante' ? 'Fechar a estante' : 'Por hoje está ótimo'}
          </button>
        )
      }
    >
      {step === 'estante' ? (
        <EstantePage books={shelf} today={day.day} nameOf={nameOf} />
      ) : step === 'livro' && day.sceneIds[0] ? (
        <Suspense fallback={<p className="dayclose-head">Montando a página…</p>}>
          <TodayPage universe={universe} sceneIds={day.sceneIds} words={day.words} />
        </Suspense>
      ) : day.empty ? (
        <p className="dayclose-head">Hoje ainda não teve nada por aqui, e tudo bem.</p>
      ) : (
        <div className="dayclose">
          <section aria-label="O que você fez hoje">
            <p className="dayclose-head">{day.title}</p>
            {!place && counts && <p className="dayclose-counts">{counts}</p>}
            {faces.length > 0 && (
              <div className="dayclose-faces" role="img" aria-label={`Quem apareceu: ${faces.map((e) => e.name || 'Sem nome').join(', ')}`}>
                {faces.map((e) => (
                  <span key={e.id} className="dayclose-face">
                    <Rosto ficha={e} size="m" />
                    <span aria-hidden="true">{e.name || 'Sem nome'}</span>
                  </span>
                ))}
              </div>
            )}
          </section>
          {place && (
            <section className="dayclose-place" aria-label="Onde foi hoje">
              <div className="dayclose-place-pic" aria-hidden="true">
                {place.image ? <Picture value={place.image} alt="" /> : <Rosto ficha={place} size="g" />}
              </div>
              <div>
                <h3 className="dayclose-h">Onde foi hoje</h3>
                <p className="dayclose-place-name">{place.name}</p>
                <p className="dayclose-counts">{counts}</p>
              </div>
            </section>
          )}
          {day.links.length > 0 && (
            <section className="dayclose-card" aria-label="Ligações novas">
              {day.links.map((l) => (
                <p key={l} className="dayclose-link">
                  {l}
                </p>
              ))}
            </section>
          )}
          {quote && (
            <section className="dayclose-card" aria-label="A frase do dia">
              <h3 className="dayclose-h">A frase do dia</h3>
              <blockquote className="dayclose-quote">{quote.text}</blockquote>
              <p className="dayclose-from">
                {quote.scene}
                {day.quotes.length > 1 && (
                  <>
                    {' · '}
                    <button type="button" className="link-btn" onClick={() => setQuoteAt((n) => n + 1)}>
                      trocar a frase
                    </button>
                  </>
                )}
              </p>
            </section>
          )}
          {day.sceneIds.length > 0 && (
            <button type="button" className="dayclose-book-link" onClick={() => setStep('livro')}>
              <BookOpen size={18} aria-hidden="true" /> Ver como fica no livro <ChevronRight size={18} aria-hidden="true" />
            </button>
          )}
          {!readOnly && (
            <section className="dayclose-paper" aria-label="Bilhete para amanhã">
              <h3 className="dayclose-h">Bilhete para amanhã</h3>
              <label className="sr-only" htmlFor="dayclose-note">
                O que acontece depois?
              </label>
              <textarea id="dayclose-note" className="input textarea" rows={2} maxLength={280} value={note} placeholder="O que acontece depois?" onChange={(e) => setNote(e.target.value)} />
            </section>
          )}
        </div>
      )}
    </Modal>
  )
}
