import type { BookDesign, SceneDoc, Universe } from '../model/schema'
import { DEFAULT_SCENE_TITLE } from '../model/universe'
import { sceneWithoutSecrets } from '../share/readerCopy'
import { bookContent, esc } from './bookDesign'
import { SCENE_BREAK } from './markdown'

/*
 * O livro para postar, capítulo a capítulo, em sites de histórias (Spirit, Wattpad e outros): o texto com negrito,
 * itálico e as separações de cena, sem a diagramação, que os sites jogam fora. Os trechos [segredo] nunca saem.
 */

interface DocNode {
  type: string
  text?: string
  marks?: { type: string }[]
  content?: DocNode[]
}

export interface PostChapter {
  /** A primeira cena do capítulo: é por ela que se lembra o que já foi copiado. */
  id: string
  title: string
  words: number
  /** Para quem cola num editor com formatação. */
  html: string
  /** Para quem cola num campo de texto simples. */
  plain: string
  /** Imagens que não vão junto: no site, entram à mão. */
  images: number
}

const TAG: Record<string, string> = { bold: 'strong', italic: 'em', underline: 'u', strike: 's' }

function inlineHtml(nodes: DocNode[] = []): string {
  return nodes
    .map((n) => {
      if (n.type === 'hardBreak') return '<br>'
      if (n.type !== 'text') return inlineHtml(n.content)
      return (n.marks ?? []).reduce((out, m) => (TAG[m.type] ? `<${TAG[m.type]}>${out}</${TAG[m.type]}>` : out), esc(n.text ?? ''))
    })
    .join('')
}

const inlinePlain = (nodes: DocNode[] = []): string => nodes.map((n) => (n.type === 'hardBreak' ? '\n' : n.type === 'text' ? (n.text ?? '') : inlinePlain(n.content))).join('')

const BREAK = { html: `<p style="text-align: center">${SCENE_BREAK}</p>`, plain: SCENE_BREAK }

function blocks(doc: SceneDoc): { html: string[]; plain: string[]; images: number } {
  const html: string[] = []
  const plain: string[] = []
  let images = 0
  const para = (n: DocNode, wrap: (s: string) => string, before = '') => {
    const text = inlinePlain(n.content).trim()
    if (!text) return
    html.push(wrap(before + inlineHtml(n.content)))
    plain.push(before + text)
  }
  const walk = (nodes: DocNode[], wrap: (s: string) => string) => {
    for (const n of nodes) {
      if (n.type === 'image') images++
      else if (n.type === 'horizontalRule') {
        html.push(BREAK.html)
        plain.push(BREAK.plain)
      } else if (n.type === 'heading') para(n, (s) => `<p><strong>${s}</strong></p>`)
      else if (n.type === 'blockquote') walk(n.content ?? [], (s) => `<blockquote><p>${s}</p></blockquote>`)
      // Listas viram linhas: vários sites não têm lista no editor.
      else if (n.type === 'bulletList' || n.type === 'orderedList') (n.content ?? []).forEach((li, i) =>
          (li.content ?? []).forEach((p, j) => (p.type === 'paragraph' ? para(p, wrap, j ? '' : n.type === 'orderedList' ? `${i + 1}. ` : '• ') : walk([p], wrap))),
        )
      else para(n, wrap)
    }
  }
  walk(((doc as DocNode).content ?? []) as DocNode[], (s) => `<p>${s}</p>`)
  return { html, plain, images }
}

export function postChapters(universe: Universe, design: BookDesign): PostChapter[] {
  const byId = new Map(universe.scenes.map((s) => [s.id, s]))
  return bookContent(universe, design).parts.flatMap((part) =>
    part.chapters.map((c) => {
      // O nome da cena só vai se o livro mostra os títulos e se ela tem um de verdade.
      const name = c.title.trim()
      const named = design.chapterTitles && name !== DEFAULT_SCENE_TITLE ? name : ''
      const scenes = c.sceneIds.flatMap((id) => byId.get(id) ?? []).map(sceneWithoutSecrets)
      const parts = scenes.map((s) => blocks(s.doc))
      const plain = parts.map((p) => p.plain.join('\n\n')).join(`\n\n${BREAK.plain}\n\n`)
      return {
        id: c.sceneIds[0],
        title: [c.label, named].filter(Boolean).join(': ') || `Capítulo ${c.id.replace(/\D/g, '')}`,
        words: scenes.reduce((n, s) => n + (s.text.match(/\S+/g)?.length ?? 0), 0),
        html: parts.map((p) => p.html.join('\n')).join(`\n${BREAK.html}\n`),
        plain,
        images: parts.reduce((n, p) => n + p.images, 0),
      }
    }),
  )
}
