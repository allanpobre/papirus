import type { SceneDoc } from './schema'

type Node = { type?: unknown; text?: unknown; content?: unknown }

/**
 * O texto puro da cena, tirado do documento, igual ao que o editor guarda (`getText` com linha em branco entre os blocos):
 * cada bloco, menos o primeiro de todos, começa com uma linha em branco (também os de dentro de citação e lista), e a
 * quebra de linha vira "\n". Sem o editor: abrir um universo não carrega o editor de texto.
 */
export function docText(doc: SceneDoc | null | undefined): string {
  let out = ''
  let first = true
  const walk = (n: Node) => {
    if (!n || typeof n !== 'object') return
    if (n.type === 'text') {
      if (typeof n.text === 'string') out += n.text
      return
    }
    if (n.type === 'hardBreak') {
      out += '\n'
      return
    }
    if (first) first = false
    else out += '\n\n'
    if (Array.isArray(n.content)) for (const c of n.content) walk(c as Node)
  }
  const top = (doc as Node | null | undefined)?.content
  if (Array.isArray(top)) for (const c of top) walk(c as Node)
  return out
}
