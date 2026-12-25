import { bookTitle, storiesOf } from '../export/bookDesign'
import { shelf } from '../export/shelf'
import { isImageRef } from '../images/ref'
import { imageDataUrl } from '../images/resolve'
import { stripSecrets } from '../logic/secrets'
import type { BookRecord, Universe } from '../model/schema'
import { bookIdsOf, manuscriptOrder } from '../model/universe'
import type { LinkMode } from './sharing'

const clean = (text: string | undefined) => stripSecrets(text ?? '').replace(/\s+/g, ' ').trim()

/** O link sem livro escolhido abre todas as histórias: o livro só dá nome e capa a ele quando é um só e tem todas elas. */
function wholeBook(u: Universe): BookRecord | null {
  const books = shelf(u)
  return books.length === 1 && (!books[0]!.storyIds.length || u.stories.every((s) => books[0]!.storyIds.includes(s.id))) ? books[0]! : null
}

const linked = (u: Universe, bookId?: string | null) => shelf(u).find((b) => b.id === bookId) ?? wholeBook(u)

const namesOf = (u: Universe, bookId?: string | null) => {
  const book = linked(u, bookId)
  const universo = clean(u.name) || 'Sem título'
  return { book, universo, livro: (book && clean(bookTitle(u, book))) || universo, wiki: clean(u.settings.wiki?.title) || universo, autor: clean(book?.author), sinopse: clean(book?.blurb) }
}

/** Os livros que o link pode abrir sozinhos, e o que já vem escolhido: o do livro aberto no app (`open`), ou o primeiro. */
export function linkBooks(u: Universe, open: string | null): { books: { id: string; title: string }[]; first: string | null } {
  const books = shelf(u)
  if (books.length < 2) return { books: [], first: null }
  const wanted = bookIdsOf(open)
  const match = wanted && (books.find((b) => b.storyIds.length === wanted.length && wanted.every((id) => b.storyIds.includes(id))) ?? books.find((b) => wanted.every((id) => b.storyIds.includes(id))) ?? books.find((b) => !b.storyIds.length))
  return { books: books.map((b) => ({ id: b.id, title: bookTitle(u, b) })), first: (match || books[0]!).id }
}

/**
 * O livro do link, para o leitor: o universo com o nome dele e o trecho da leitura. O universo vai inteiro, com o livro
 * depois do que já vinha antes dele e na frente do resto: assim o caderno sabe o que os volumes anteriores revelaram e
 * guarda o que é dos seguintes. `null` = o livro saiu da estante, ou ficou sem cenas: o link abre tudo.
 */
export function linkedReading(u: Universe, bookId: string): { universe: Universe; only: { from: number; to: number } } | null {
  const book = shelf(u).find((b) => b.id === bookId)
  if (!book) return null
  const name = bookTitle(u, book)
  if (!book.storyIds.length) return { universe: { ...u, name }, only: { from: 0, to: manuscriptOrder(u).length - 1 } }
  const mine = storiesOf(u, book)
  const at = u.stories.findIndex((s) => mine.includes(s))
  const stories = [...u.stories.slice(0, Math.max(0, at)), ...mine, ...u.stories.slice(Math.max(0, at)).filter((s) => !mine.includes(s))]
  const universe = { ...u, name, stories }
  const ids = new Set(mine.map((s) => s.id))
  const order = manuscriptOrder(universe)
  const inside = (s: { storyId: string | null }) => !!s.storyId && ids.has(s.storyId)
  const from = order.findIndex(inside)
  return from < 0 ? null : { universe, only: { from, to: order.findLastIndex(inside) } }
}

/** O que o livro do link ainda não tem para a prévia do chat ficar completa. `null` = a prévia não sai de um livro só. */
export function missingInPreview(u: Universe, bookId?: string | null): { bookId: string; what: string[] } | null {
  const book = linked(u, bookId)
  if (!book) return null
  const what = [!book.cover && !u.settings.cover && 'a capa', !clean(book.author) && 'a autoria', !clean(book.blurb) && 'a sinopse'].filter((x): x is string => !!x)
  return { bookId: book.id, what }
}

/** O recado que vai com o link: nem todo chat mostra a prévia, então o nome da obra vai escrito também. */
export function readLinkMessage(universe: Universe, mode: LinkMode, bookId?: string | null): string {
  const n = namesOf(universe, bookId)
  if (mode !== 'livro') return `Conheça o mundo de “${mode === 'wiki' ? n.wiki : n.universo}”:`
  return `Leia “${n.livro}”${n.autor ? `, de ${n.autor}` : ''}:`
}

/**
 * O que a prévia do link mostra no chat (lido por previa/worker.ts). Vai ao lado da cópia de leitura, sempre sem os
 * segredos, mesmo quando quem lê pode vê-los: a prévia aparece para a conversa inteira.
 */
export interface LinkCard {
  livro: string
  autor: string
  sinopse: string
  wiki: string
  universo: string
  /** A capa em miniatura (data URL), do livro ou, sem ela, do universo. */
  capaLivro: string | null
  capaMundo: string | null
  /** O serviço pergunta por aqui se há capa, sem baixar a imagem. */
  temCapaLivro: boolean
  temCapaMundo: boolean
  /** Um cartão por livro da estante, para o link de um livro só (a chave é `cardKey`). Sem `capa` própria, vale a do universo. */
  livros: Record<string, { titulo: string; autor: string; sinopse: string; capa: string | null; temCapa: boolean }>
}

/** O id do livro como o serviço consegue pedir ao servidor (sem traços nem número no começo). */
export const cardKey = (bookId: string) => `l${bookId.replace(/[^a-z0-9]/gi, '')}`

/** Corta por letra inteira: meio emoji não entra no servidor, e a cópia de leitura toda pararia de ir. */
const cut = (t: string, max: number) => Array.from(t).slice(0, max).join('')

export async function linkCard(universe: Universe): Promise<{ card: LinkCard; faltouCapa: boolean }> {
  const { book, ...n } = namesOf(universe)
  const books = shelf(universe)
  const [mundo, ...capas] = await Promise.all([thumb(universe.settings.cover), ...books.map((b, i) => (i < MAX_CAPAS ? thumb(b.cover) : null))])
  const capaMundo = mundo || null
  // Com vários livros e nenhum escolhido, vale a capa do universo ou, sem ela, a do primeiro livro que tem uma.
  const capaLivro = (book && capas[books.indexOf(book)]) || capaMundo || capas.find((c) => !!c) || null
  let espaco = MAX_BYTES
  const livros = Object.fromEntries(
    books.map((b, i) => {
      const x = namesOf(universe, b.id)
      const propria = capas[i] || null
      const capa = propria && propria.length <= espaco ? propria : null
      espaco -= capa?.length ?? 0
      return [cardKey(b.id), { titulo: cut(x.livro, 200), autor: cut(x.autor, 120), sinopse: cut(x.sinopse, 300), capa, temCapa: !!(capa || capaMundo) }]
    }),
  )
  return {
    card: { livro: cut(n.livro, 200), autor: cut(n.autor, 120), sinopse: cut(n.sinopse, 300), wiki: cut(n.wiki, 200), universo: cut(n.universo, 200), capaLivro, capaMundo, temCapaLivro: !!capaLivro, temCapaMundo: !!capaMundo, livros },
    faltouCapa: mundo === false || capas.includes(false),
  }
}

/** Numa estante enorme, só os primeiros levam capa: a cópia de leitura tem limite de tamanho. */
const MAX_CAPAS = 20
const MAX_BYTES = 3_000_000
// Só as últimas: a mesma capa vai a cada envio da cópia.
const thumbs = new Map<string, string>()

/** Rede ruim não pode segurar o envio da cópia: passou disso, ela vai sem a capa e tenta de novo depois. */
const LIMITE_MS = 3000
const thumb = (src: string | null | undefined) => Promise.race([makeThumb(src), new Promise<false>((done) => setTimeout(() => done(false), LIMITE_MS))])

/** A capa pequena (até 800 px): os chats não mostram imagem pesada, e a do livro pode passar de 1 MB. `false` = há capa, mas não deu para abrir agora. */
async function makeThumb(src: string | null | undefined): Promise<string | null | false> {
  if (!src) return null
  const known = thumbs.get(src)
  if (known) return known
  try {
    const full = isImageRef(src) ? await imageDataUrl(src) : src.startsWith('data:image/') ? src : null
    if (!full) return false
    const img = new Image()
    img.src = full
    await img.decode()
    const k = Math.min(1, 800 / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.naturalWidth * k))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * k))
    const ctx = canvas.getContext('2d')!
    // JPEG não tem transparência: sem o fundo, ela sairia preta.
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const small = canvas.toDataURL('image/jpeg', 0.8)
    if (thumbs.size > MAX_CAPAS * 2) thumbs.clear()
    thumbs.set(src, small)
    return small
  } catch {
    return false
  }
}
