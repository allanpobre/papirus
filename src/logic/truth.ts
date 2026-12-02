import type { Scene } from '../model/schema'

/*
 * "A verdade" de uma ficha: o último parágrafo da descrição, que o leitor só descobre a partir de uma cena, com (se
 * quiser) o que se conta até lá. Não é uma estrutura nova: é o mesmo trecho que "Esconder do leitor até…" faz
 * ([a partir de "cena" #id]…[/a partir], e a máscara [até "cena" #id]…[/até] logo antes). Assim o leitor, a wiki e o
 * compartilhar já tratam tudo, e nada pode vazar por um caminho novo.
 */

export interface Truth {
  /** A descrição sem a verdade (o que se escreve na caixa de texto de sempre). */
  body: string
  /** A verdade (só o autor vê até a cena). */
  text: string
  /** O começo do id da cena (#…) e o título dela, como estão na marcação. */
  sceneRef: string | null
  sceneTitle: string
  /** O que o leitor lê até a cena (a máscara), ou vazio. */
  mask: string
}

const OPEN = /^\[a partir de(?:\s+"([^"\]]*)")?(?:\s+#([0-9a-z-]{4,}))?\s*\]/i
const MASK = /^\[até(?:\s+"([^"\]]*)")?(?:\s+#([0-9a-z-]{4,}))?\s*\]([\s\S]*)\[\/até\]$/i
const CLOSE = '[/a partir]'

/**
 * A verdade da descrição, se ela termina num trecho "a partir de" que começa um parágrafo (no começo do texto ou depois
 * de uma linha em branco). Um trecho no meio de uma frase continua sendo texto comum.
 */
export function splitTruth(description: string): Truth | null {
  const lower = description.toLowerCase()
  const i = lower.lastIndexOf('[a partir de')
  if (i < 0) return null
  const tail = description.slice(i)
  const open = tail.match(OPEN)
  const trimmedTail = tail.trimEnd()
  if (!open || !trimmedTail.toLowerCase().endsWith(CLOSE)) return null
  const inner = trimmedTail.slice(open[0].length, trimmedTail.length - CLOSE.length)
  // Outro trecho aberto lá dentro: não é um bloco simples.
  if (/\[\/?a partir/i.test(inner)) return null

  // A máscara, colada logo antes.
  let start = i
  let mask = ''
  const before = description.slice(0, i)
  if (before.toLowerCase().endsWith('[/até]')) {
    const m = before.toLowerCase().lastIndexOf('[até')
    const piece = m >= 0 ? before.slice(m) : ''
    const parsed = piece.match(MASK)
    const sameScene = parsed && (parsed[2] ?? parsed[1] ?? '') === (open[2] ?? open[1] ?? '')
    if (parsed && sameScene && !/\[\/?(até|a partir)/i.test(parsed[3])) {
      mask = parsed[3]
      start = m
    }
  }
  // Tem que começar um parágrafo.
  const head = description.slice(0, start)
  if (head.length > 0 && !/\n[ \t]*\n[ \t]*$/.test(head)) return null
  // O separador que o joinTruth põe (uma linha em branco) sai; o resto do fim do texto é do autor e fica.
  return { body: head.replace(/\n[ \t]*\n[ \t]*$/, ''), text: inner, sceneRef: open[2] ?? null, sceneTitle: open[1] ?? '', mask }
}

/** Monta a descrição com a verdade no fim. Sem texto de verdade, devolve só o corpo (e a máscara some junto). */
export function joinTruth(body: string, truth: { text: string; scene: Pick<Scene, 'id' | 'title'> | null; mask: string }): string {
  if (!truth.text.trim()) return body
  const clean = (s: string) => s.replace(/\[\/?(até|a partir)[^\]]*\]/gi, '')
  const title = truth.scene ? (truth.scene.title || 'Sem título').replace(/["\]]/g, '') : ''
  const tag = truth.scene ? ` "${title}" #${truth.scene.id.slice(0, 6)}` : ''
  const mask = clean(truth.mask).trim() ? `[até${tag}]${clean(truth.mask)}[/até]` : ''
  const block = `${mask}[a partir de${tag}]${clean(truth.text)}[/a partir]`
  return body.trim() ? `${body}\n\n${block}` : block
}
