import { useState } from 'react'
import { addToShelf, readShelf, SHELF_EVENT, shelfKey } from '../logic/dayClose'
import { todayKey } from '../logic/stats'
import { countWords } from '../persistence/repository'
import { recall, remember } from '../state/prefs'
import { useWorkspace } from '../state/workspace'

/**
 * A festa do livro pronto (plano 11, fase 9b): quando a trilha não pede mais nada, o livro ganha um lugar à parte
 * na estante, maior que os livros de cada dia. Só acontece se a pessoa quiser ("Pôr na estante"), uma vez por livro,
 * e nunca tira nada: a estante só cresce.
 */
export function BookDone({ title, bookId }: { title: string; bookId: string }) {
  const { universe, toast } = useWorkspace()
  const key = `livro:${universe.id}:${bookId}`
  const [kept, setKept] = useState(() => recall(key) !== null)
  const put = () => {
    const shelf = readShelf(recall(shelfKey(universe.id)))
    remember(shelfKey(universe.id), JSON.stringify(addToShelf(shelf, { day: todayKey(), words: countWords(universe), colorId: bookId, quote: '', done: true, bookId })))
    remember(key, '1')
    window.dispatchEvent(new Event(SHELF_EVENT))
    setKept(true)
    toast('Um livro pronto na estante. Parabéns!')
  }
  return (
    <div className="book-done">
      <p>
        <strong>{title}</strong> está pronto. Baixe o PDF ou o EPUB, folheie, compartilhe o link de leitura ou leia como novela visual: tudo isso já está nesta página.
      </p>
      {kept ? (
        <p className="muted small" role="status">
          Este livro está na sua estante, no Início.
        </p>
      ) : (
        <button type="button" className="btn btn-sm" onClick={put}>
          Pôr na estante
        </button>
      )}
    </div>
  )
}
