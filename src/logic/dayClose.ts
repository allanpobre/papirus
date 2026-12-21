import type { Scene, Universe } from '../model/schema'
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
const and = (list: string[]) => (list.length < 2 ? (list[0] ?? '') : `${list.slice(0, -1).join(', ')} e ${list[list.length - 1]}`)
/** "Kansas" vira "por Kansas"; "A Casa Verde" vira "pela Casa Verde". */
const through = (place: string) => {
  const m = /^(o|a|os|as)\s+(.+)$/i.exec(place.trim())
  return m ? `pel${m[1].toLowerCase()} ${m[2]}` : `por ${place.trim()}`
}
/** O nome do universo sem o "Exemplo —" dos exemplos. */
export const shortName = (u: Universe) => u.name.replace(/^Exemplo\s*—\s*/, '').trim() || 'O seu mundo'

/**
 * A manchete do dia: conta o que aconteceu na história, não quantas palavras foram. Só diz o que está marcado na cena
 * (quem está nela e onde ela acontece), sem adivinhar, e nunca cita uma ficha secreta.
 */
function headline(u: Universe, scenes: Scene[], words: number, counts: { created: string[]; touched: string[]; relations: number; events: number }): string {
  const open = (id: string | null | undefined) => u.entities.find((e) => e.id === id && e.canon !== 'secreto' && e.name.trim())
  const scene = scenes[0]
  if (scene) {
    const place = open(scene.placeId)
    const people = [...new Set([scene.povId, ...scene.presentIds])].flatMap((id) => open(id)?.name ?? [])
    if (people.length && place) return `Hoje ${people[0]} passou ${through(place.name)}.`
    if (people.length) return `Hoje foi dia de ${and(people.slice(0, 2))}.`
    if (place) return `Hoje a história passou ${through(place.name)}.`
    if (words > 0) return `Hoje a história cresceu ${plural(words, 'palavra', 'palavras')}.`
    return `Hoje foi dia de “${sceneTitle(scene)}”.`
  }
  const grew = [
    ...(counts.created.length ? [plural(counts.created.length, 'ficha', 'fichas')] : []),
    ...(counts.relations ? [plural(counts.relations, 'ligação', 'ligações')] : []),
    ...(counts.events ? [plural(counts.events, 'data', 'datas')] : []),
  ]
  if (grew.length) return `Hoje ${shortName(u)} ganhou ${and(grew)}.`
  if (counts.touched.length) return counts.touched.length === 1 ? `Hoje foi dia de ${counts.touched[0]}.` : `Hoje você cuidou de ${counts.touched.length} fichas.`
  // Só fichas secretas hoje: a manchete não diz qual foi.
  return words > 0 ? `Hoje a história cresceu ${plural(words, 'palavra', 'palavras')}.` : `Hoje ${shortName(u)} cresceu.`
}

export interface DayClose {
  day: string
  /** Palavras escritas hoje (a conta do Início). */
  words: number
  /** A manchete: "Hoje Dorothy passou por Cidade das Esmeraldas." Vazia num dia sem nada. */
  title: string
  /** A conta curta, embaixo: "1 cena", "412 palavras", "2 fichas novas". */
  counts: string[]
  /** As ligações novas, em frases (até 2; nunca de uma ficha secreta). */
  links: string[]
  /** As cenas de hoje com texto, da mais recente para a mais antiga (para ver como ficam no livro). */
  sceneIds: string[]
  /** Quem apareceu hoje (até 6): quem está nas cenas de hoje e as fichas criadas ou mexidas. */
  faceIds: string[]
  /** Frases das cenas de hoje que podem ser a frase do dia, da cena mais recente para a mais antiga (até 6). */
  quotes: { text: string; scene: string }[]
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

  const secret = new Set(u.entities.filter((e) => e.canon === 'secreto').map((e) => e.id))
  const named = (list: typeof u.entities) => list.filter((e) => !secret.has(e.id)).map((e) => e.name || 'uma ficha sem nome')
  const counts = [
    ...(scenes.length ? [plural(scenes.length, 'cena', 'cenas')] : []),
    ...(words > 0 ? [plural(words, 'palavra', 'palavras')] : []),
    ...(created.length ? [plural(created.length, 'ficha nova', 'fichas novas')] : []),
    ...(touched.length ? [plural(touched.length, 'ficha cuidada', 'fichas cuidadas')] : []),
    ...(relations.length ? [plural(relations.length, 'ligação', 'ligações')] : []),
    ...(events.length ? [plural(events.length, 'data', 'datas')] : []),
  ]
  const links = relations
    .filter((r) => r.canon !== 'secreto' && !secret.has(r.fromId) && !secret.has(r.toId) && !(r.via ?? []).some((v) => secret.has(v.entityId)))
    .slice(0, 2)
    .map((r) => relationSentence(u, r))

  const known = new Set(u.entities.map((e) => e.id))
  const faceIds: string[] = []
  const addFace = (id: string | null | undefined) => id && known.has(id) && !faceIds.includes(id) && faceIds.push(id)
  for (const s of scenes) {
    addFace(s.povId)
    s.presentIds.forEach(addFace)
  }
  created.forEach((e) => addFace(e.id))
  touched.forEach((e) => addFace(e.id))

  const quotes: DayClose['quotes'] = []
  for (const s of scenes) {
    const sentences = (s.text || '').split(/(?<=[.!?…])\s+/).map((t) => t.replace(/\s+/g, ' ').trim())
    for (const t of sentences.reverse()) {
      // Trecho marcado como segredo nunca vira a frase do dia (ela fica na estante e pode aparecer em foto de tela).
      if (t.length >= 40 && t.length <= 200 && !t.includes('[segredo') && !quotes.some((q) => q.text === t)) quotes.push({ text: t, scene: sceneTitle(s) })
    }
  }

  return {
    day,
    words,
    title: counts.length ? headline(u, scenes, words, { created: named(created), touched: named(touched), relations: relations.length, events: events.length }) : '',
    counts,
    links,
    sceneIds: scenes.filter((s) => s.text.trim()).map((s) => s.id),
    faceIds: faceIds.slice(0, 6),
    quotes: quotes.slice(0, 6),
    sceneId: scenes[0]?.id ?? null,
    colorId: scenes[0] ? (scenes[0].placeId ?? scenes[0].id) : null,
    empty: counts.length === 0,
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
