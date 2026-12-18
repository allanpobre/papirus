import type { ShelfBook } from '../logic/dayClose'
import { faceColor } from './rosto'

/** A estante: um livro por dia de trabalho, na cor do lugar da cena. O de hoje, destacado. Só cresce. */
export function Estante({ books, today }: { books: ShelfBook[]; today: string }) {
  if (!books.length) return null
  const shown = books.slice(-40)
  return (
    <section className="dayclose-shelf" aria-label="A estante">
      <ul className="dayclose-books">
        {shown.map((b) => (
          <li
            key={`${b.day}${b.done ? `-pronto-${b.bookId ?? ''}` : ''}`}
            className={`dayclose-book${b.day === today && !b.done ? ' is-today' : ''}${b.done ? ' is-done' : ''}`}
            style={{ '--livro': faceColor(b.colorId ?? b.day, 'personagem'), '--alto': `${b.done ? 78 : Math.min(64, 34 + Math.round(Math.sqrt(b.words) / 1.4))}px` } as React.CSSProperties}
            title={`${b.done ? 'Livro pronto · ' : ''}${b.day.split('-').reverse().join('/')} · ${b.words.toLocaleString('pt-BR')} palavras${b.quote ? ` · “${b.quote}”` : ''}`}
          />
        ))}
      </ul>
      <p className="muted small">{books.length === 1 ? '1 livro na estante' : `${books.length} livros na estante`}. Ela só cresce: uma pausa deixa tudo como está.</p>
    </section>
  )
}
