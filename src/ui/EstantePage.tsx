import { useEffect, useRef, useState } from 'react'
import type { ShelfBook } from '../logic/dayClose'
import { faceColor, faceTone } from './rosto'

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
/** "2026-10-03" vira "3 de outubro" (com o ano, se não for o de hoje). */
function dayLabel(day: string, today: string): string {
  const [y, m, d] = day.split('-').map(Number)
  return `${d} de ${MONTHS[m - 1] ?? ''}${day.slice(0, 4) === today.slice(0, 4) ? '' : ` de ${y}`}`
}

const keyOf = (b: ShelfBook) => `${b.day}${b.done ? `-pronto-${b.bookId ?? ''}` : ''}`

/**
 * A estante inteira (plano 11, o desenho "47 dias de criação"): um livro por dia de trabalho, em prateleiras, na cor do
 * lugar da cena. Tocar num livro conta o que foi aquele dia. Só cresce: uma pausa nunca tira um livro.
 */
export function EstantePage({ books, today, nameOf }: { books: ShelfBook[]; today: string; /** O lugar (ou a cena) que deu cor ao livro. */ nameOf: (b: ShelfBook) => string }) {
  const [open, setOpen] = useState<string | null>(() => (books.length ? keyOf(books[books.length - 1]) : null))
  const days = new Set(books.filter((b) => !b.done).map((b) => b.day)).size
  const book = books.find((b) => keyOf(b) === open)
  // Com muitas prateleiras, a estante abre no livro mais novo.
  const shelf = useRef<HTMLUListElement>(null)
  useEffect(() => {
    void shelf.current?.lastElementChild?.scrollIntoView({ block: 'nearest' })
  }, [])
  if (!books.length) return <p>A estante ainda está vazia. O primeiro livro chega quando você fechar um dia com alguma coisa feita.</p>
  return (
    <section className="estante" aria-label="A estante">
      <h3 className="estante-title">{days === 1 ? '1 dia de criação' : `${days.toLocaleString('pt-BR')} dias de criação`}</h3>
      <p className="estante-since">Desde {dayLabel(books[0].day, today)}. A cor é o lugar da cena do dia.</p>
      <ul ref={shelf} className="estante-books">
        {books.map((b) => {
          const key = keyOf(b)
          const isToday = b.day === today && !b.done
          return (
            <li key={key} className={isToday ? 'is-today' : undefined}>
              <button
                type="button"
                className={`estante-book${isToday ? ' is-today' : ''}${b.done ? ' is-done' : ''}`}
                style={{ '--livro': faceColor(b.colorId ?? b.day, 'personagem'), '--alto': `${b.done ? 104 : Math.min(98, 56 + Math.round(Math.sqrt(b.words)) + faceTone(b.day) * 3)}px` } as React.CSSProperties}
                aria-pressed={open === key}
                aria-label={`${b.done ? 'Livro pronto, ' : ''}${dayLabel(b.day, today)}${isToday ? ' (hoje)' : ''}`}
                onClick={() => setOpen(key)}
              />
            </li>
          )
        })}
      </ul>
      {book && (
        <div className="estante-card" role="status" style={{ '--livro': faceColor(book.colorId ?? book.day, 'personagem') } as React.CSSProperties}>
          <span className="estante-day">
            {dayLabel(book.day, today)}
            {book.done && ' · livro pronto'}
          </span>
          {nameOf(book) && <strong className="estante-name">{nameOf(book)}</strong>}
          {book.words > 0 && <span className="estante-words">{book.words === 1 ? '1 palavra' : `${book.words.toLocaleString('pt-BR')} palavras`}</span>}
          {book.quote && <q className="estante-quote">{book.quote}</q>}
        </div>
      )}
      <p className="estante-calm">Uma pausa nunca tira um livro da estante.</p>
    </section>
  )
}
