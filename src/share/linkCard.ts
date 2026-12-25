import { bookTitle } from '../export/bookDesign'
import { shelf } from '../export/shelf'
import { isImageRef } from '../images/ref'
import { imageDataUrl } from '../images/resolve'
import { stripSecrets } from '../logic/secrets'
import type { BookRecord, Universe } from '../model/schema'
import type { LinkMode } from './sharing'

const clean = (text: string | undefined) => stripSecrets(text ?? '').replace(/\s+/g, ' ').trim()

/** O link abre todas as histórias: o livro só dá nome e capa ao link quando é um só e tem todas elas. */
function wholeBook(u: Universe): BookRecord | null {
  const books = shelf(u)
  return books.length === 1 && (!books[0]!.storyIds.length || u.stories.every((s) => books[0]!.storyIds.includes(s.id))) ? books[0]! : null
}

const namesOf = (u: Universe) => {
  const book = wholeBook(u)
  const universo = clean(u.name) || 'Sem título'
  return { book, universo, livro: (book && clean(bookTitle(u, book))) || universo, wiki: clean(u.settings.wiki?.title) || universo, autor: clean(book?.author), sinopse: clean(book?.blurb) }
}

/** O que o livro do link ainda não tem para a prévia do chat ficar completa. `null` = a prévia não sai de um livro só. */
export function missingInPreview(u: Universe): { bookId: string; what: string[] } | null {
  const book = wholeBook(u)
  if (!book) return null
  const what = [!book.cover && !u.settings.cover && 'a capa', !clean(book.author) && 'a autoria', !clean(book.blurb) && 'a sinopse'].filter((x): x is string => !!x)
  return { bookId: book.id, what }
}

/** O recado que vai com o link: nem todo chat mostra a prévia, então o nome da obra vai escrito também. */
export function readLinkMessage(universe: Universe, mode: LinkMode): string {
  const n = namesOf(universe)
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
}

/** Corta por letra inteira: meio emoji não entra no servidor, e a cópia de leitura toda pararia de ir. */
const cut = (t: string, max: number) => Array.from(t).slice(0, max).join('')

export async function linkCard(universe: Universe): Promise<{ card: LinkCard; faltouCapa: boolean }> {
  const { book, ...n } = namesOf(universe)
  const [mundo, livro] = await Promise.all([thumb(universe.settings.cover), thumb(book?.cover)])
  const capaMundo = mundo || null
  const capaLivro = livro || capaMundo
  return {
    card: { livro: cut(n.livro, 200), autor: cut(n.autor, 120), sinopse: cut(n.sinopse, 300), wiki: cut(n.wiki, 200), universo: cut(n.universo, 200), capaLivro, capaMundo, temCapaLivro: !!capaLivro, temCapaMundo: !!capaMundo },
    faltouCapa: mundo === false || livro === false,
  }
}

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
    if (thumbs.size > 8) thumbs.clear()
    thumbs.set(src, small)
    return small
  } catch {
    return false
  }
}
