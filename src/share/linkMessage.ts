import { bookTitle } from '../export/bookDesign'
import { shelf } from '../export/shelf'
import { stripSecrets } from '../logic/secrets'
import type { Universe } from '../model/schema'
import type { LinkMode } from './sharing'

/**
 * O recado que vai com o link: a prévia do chat é igual para todos, então o nome da obra vai escrito aqui.
 * O link abre todas as histórias: o título e a autoria do livro só valem quando ele é um só e tem todas elas.
 */
export function readLinkMessage(universe: Universe, mode: LinkMode): string {
  const clean = (text: string | undefined) => stripSecrets(text ?? '').trim()
  const name = clean(universe.name) || 'Sem título'
  if (mode !== 'livro') return `Conheça o mundo de “${(mode === 'wiki' && clean(universe.settings.wiki?.title)) || name}”:`
  const books = shelf(universe)
  const whole = books.length === 1 && (!books[0]!.storyIds.length || universe.stories.every((s) => books[0]!.storyIds.includes(s.id))) ? books[0]! : null
  const author = clean(whole?.author)
  return `Leia “${(whole && clean(bookTitle(universe, whole))) || name}”${author ? `, de ${author}` : ''}:`
}
