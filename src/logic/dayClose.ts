import type { Universe } from '../model/schema'
import { sceneTitle } from '../model/universe'
import { arrivedAt } from './arrivals'
import { relationSentence } from './relations'
import { todayKey, wordsToday } from './stats'

/*
 * Fechar o dia (plano 11, fase 4): o que se fez hoje, em frases e rostos, e as frases que podem ser a "frase do dia".
 * Tudo sai das datas de alteração que o universo já guarda (cena, ficha, ligação, data da linha do tempo): não há
 * "retrato do começo do dia" para guardar. Fichas "mexidas" contam qualquer alteração do dia, inclusive juntar duas.
 */

const dayOf = (iso: string) => todayKey(new Date(iso))
const plural = (n: number, one: string, many: string) => `${n.toLocaleString('pt-BR')} ${n === 1 ? one : many}`
const names = (list: string[], max = 3) => (list.length <= max ? list.join(', ') : `${list.slice(0, max).join(', ')} e mais ${list.length - max}`)

export interface DayClose {
  day: string
  /** Palavras escritas hoje (a conta do Início). */
  words: number
  /** O que se fez, uma frase por coisa: "Escreveu 312 palavras em 2 cenas". */
  lines: string[]
  /** Quem apareceu hoje (até 6): quem está nas cenas de hoje e as fichas criadas ou mexidas. */
  faceIds: string[]
  /** Frases das cenas de hoje que podem ser a frase do dia, da cena mais recente para a mais antiga (até 6). */
  quotes: string[]
  /** A cena mexida por último hoje (o bilhete para amanhã fica ligado a ela). */
  sceneId: string | null
  /** Id para dar cor ao livro do dia na estante: o lugar da cena mais recente (ou a própria cena). */
  colorId: string | null
  /** Hoje não teve nada. */
  empty: boolean
}

export function dayClose(u: Universe, now = new Date()): DayClose {
  const day = todayKey(now)
  const arrived = arrivedAt(u)
  const today = (iso: string) => dayOf(iso) === day && !arrived(iso)
  // Uma cena ou ficha da pessoa que o arquivo trazido só completou continua contando: só sai o que nasceu com ele.
  const changed = (r: { createdAt: string; updatedAt: string }) => dayOf(r.updatedAt) === day && !(arrived(r.updatedAt) && arrived(r.createdAt))
  const scenes = u.scenes.filter(changed).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const created = u.entities.filter((e) => today(e.createdAt))
  const touched = u.entities.filter((e) => changed(e) && !today(e.createdAt))
  const relations = u.relations.filter((r) => today(r.createdAt))
  const events = u.events.filter((e) => today(e.createdAt))
  const words = wordsToday(u)

  const lines: string[] = []
  if (scenes.length) {
    const where = scenes.length === 1 ? ` na cena “${sceneTitle(scenes[0])}”` : ` em ${scenes.length} cenas`
    lines.push(words > 0 ? `Escreveu ${plural(words, 'palavra', 'palavras')}${where}` : `Mexeu${scenes.length === 1 ? ` na cena “${sceneTitle(scenes[0])}”` : ` em ${scenes.length} cenas`}`)
  } else if (words > 0) lines.push(`Escreveu ${plural(words, 'palavra', 'palavras')}`)
  if (created.length) lines.push(`Deu vida a ${plural(created.length, 'ficha', 'fichas')} (${names(created.map((e) => e.name || 'Sem nome'))})`)
  if (touched.length) lines.push(`Cuidou de ${plural(touched.length, 'ficha', 'fichas')} (${names(touched.map((e) => e.name || 'Sem nome'))})`)
  if (relations.length) {
    const first = relations.slice(0, 2).map((r) => relationSentence(u, r))
    lines.push(`Ligou: ${first.join('; ')}${relations.length > 2 ? ` e mais ${relations.length - 2}` : ''}`)
  }
  if (events.length) lines.push(`Marcou ${plural(events.length, 'data', 'datas')} na linha do tempo`)

  const known = new Set(u.entities.map((e) => e.id))
  const faceIds: string[] = []
  const addFace = (id: string | null | undefined) => id && known.has(id) && !faceIds.includes(id) && faceIds.push(id)
  for (const s of scenes) {
    addFace(s.povId)
    s.presentIds.forEach(addFace)
  }
  created.forEach((e) => addFace(e.id))
  touched.forEach((e) => addFace(e.id))

  const quotes: string[] = []
  for (const s of scenes) {
    const sentences = (s.text || '').split(/(?<=[.!?…])\s+/).map((t) => t.replace(/\s+/g, ' ').trim())
    for (const t of sentences.reverse()) {
      // Trecho marcado como segredo nunca vira a frase do dia (ela fica na estante e pode aparecer em foto de tela).
      if (t.length >= 40 && t.length <= 200 && !t.includes('[segredo') && !quotes.includes(t)) quotes.push(t)
    }
  }

  return {
    day,
    words,
    lines,
    faceIds: faceIds.slice(0, 6),
    quotes: quotes.slice(0, 6),
    sceneId: scenes[0]?.id ?? null,
    colorId: scenes[0] ? (scenes[0].placeId ?? scenes[0].id) : null,
    empty: lines.length === 0,
  }
}

/** Um livro na estante: o dia de trabalho, as palavras, de que cor e a frase do dia. */
export interface ShelfBook {
  day: string
  words: number
  colorId: string | null
  quote: string
  /** Um livro pronto (a festa do fim): fica maior que os livros de cada dia e nunca troca o livro do dia. */
  done?: boolean
  /** Qual livro ficou pronto (só com `done`): dois livros prontos no mesmo dia não se trocam. */
  bookId?: string
}

/** Lê a estante guardada no aparelho; qualquer coisa estranha vira estante vazia (nunca derruba a tela). */
export function readShelf(raw: string | null): ShelfBook[] {
  if (!raw) return []
  try {
    const list = JSON.parse(raw)
    if (!Array.isArray(list)) return []
    return list
      .filter((b) => b && typeof b.day === 'string' && typeof b.words === 'number')
      .map((b) => ({ day: b.day, words: b.words, colorId: typeof b.colorId === 'string' ? b.colorId : null, quote: typeof b.quote === 'string' ? b.quote : '', ...(b.done === true ? { done: true, ...(typeof b.bookId === 'string' ? { bookId: b.bookId } : {}) } : {}) }))
      .sort((a, b) => a.day.localeCompare(b.day))
  } catch {
    return []
  }
}

/** Põe o livro do dia (o do mesmo dia é trocado, não repetido). Nunca tira livro: a estante só cresce. */
export function addToShelf(shelf: ShelfBook[], book: ShelfBook): ShelfBook[] {
  return [...shelf.filter((b) => !(b.day === book.day && !!b.done === !!book.done && b.bookId === book.bookId)), book].sort((a, b) => a.day.localeCompare(b.day)).slice(-730)
}

/** Onde a estante de cada universo mora no aparelho. */
export const shelfKey = (universeId: string) => `estante:${universeId}`

/** Aviso de que a estante mudou (o Início escuta para se atualizar sem recarregar). */
export const SHELF_EVENT = 'papirus:estante'
