import type { TableNotice } from '../share/server'
import { DEPTH_RANK, revealedSince, type CodexSnapshot } from '../share/snapshot'

/** Um momento na tela inteira (do celular de quem joga ou da TV): a sessão começou ou terminou, um aviso, uma revelação. */
export interface Moment {
  id: string
  kind: 'comecou' | 'terminou' | 'aviso' | 'revelou'
  tone?: TableNotice['tone']
  kicker: string
  title: string
  sub: string
  /** "Da última vez…": o resumo da sessão anterior, se o mestre o publicou. Com ele, o quadro fica mais tempo. */
  told?: string
  /** A carta que o mestre virou: o quadro mostra ela, e não só o nome. */
  card?: NonNullable<CodexSnapshot['shown']>
  /** Quanto se sabia quando ela virou: se o mestre desfizer, a carta sai da tela. */
  depth?: number
}

export const NOTICE_KICKER: Record<TableNotice['tone'], string> = { aviso: 'Aviso do mestre', perigo: 'Perigo!', misterio: 'Algo acontece' }
const timeFmt = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })

export const noticeMoment = (n: TableNotice): Moment => ({ id: n.id, kind: 'aviso', tone: n.tone, kicker: NOTICE_KICKER[n.tone], title: n.text, sub: `às ${timeFmt.format(new Date(n.at))}` })

/** A sessão começou ou terminou entre um retrato e o outro. */
export function sessionMoment(prev: CodexSnapshot, next: CodexSnapshot): Moment | null {
  const was = prev.session ?? null
  const is = next.session ?? null
  if (is && (!was || was.number !== is.number))
    return { id: `comecou-${is.number}`, kind: 'comecou', kicker: 'A sessão começou', title: is.title || `Sessão ${is.number}`, sub: 'O mestre está na mesa. Boa sessão!', told: next.journal?.find((j) => j.number === is.number - 1)?.text }
  if (was && !is) return { id: `terminou-${was.number}`, kind: 'terminou', kicker: 'A sessão terminou', title: was.title || `Sessão ${was.number}`, sub: 'Até a próxima.' }
  return null
}

/** O que o mestre acabou de revelar (a carta virada aparece inteira) e quais dos momentos na fila ainda valem. */
export function revealMoment(prev: CodexSnapshot | null, next: CodexSnapshot, updatedAt: string): { reveal: Moment | null; keep: (q: Moment[]) => Moment[] } {
  const learned = prev ? revealedSince(prev, next) : []
  // Virou uma carta: ela aparece inteira, no lugar da anterior de quem é o mesmo. O mestre desfez: a que estava na tela sai.
  const shown = next.shown ?? null
  const card = shown && learned.some((l) => l === shown.name || l === `mais sobre ${shown.name}`) ? shown : null
  const depthOf = (name: string) => Math.max(-1, ...next.sections.flatMap((sec) => sec.entries.filter((e) => e.name === name).map((e) => DEPTH_RANK[e.depth])))
  const keep = (q: Moment[]) => {
    const left = q.filter((m) => !m.card || (m.card.name !== card?.name && depthOf(m.card.name) >= (m.depth ?? 0)))
    return left.length === q.length ? q : left
  }
  const id = `revelou-${updatedAt}`
  if (card) return { keep, reveal: { id, kind: 'revelou', kicker: 'O grupo descobriu', title: card.name, sub: learned.length > 1 ? 'e mais novidades em “O grupo sabe”' : 'Está em “O grupo sabe”.', card, depth: depthOf(card.name) } }
  if (!learned.length) return { keep, reveal: null }
  return {
    keep,
    reveal: { id, kind: 'revelou', kicker: 'O mestre revelou', title: learned[0], sub: learned.length > 1 ? `e mais ${learned.length - 1} ${learned.length > 2 ? 'novidades' : 'novidade'} em “O grupo sabe”` : 'Está em “O grupo sabe”.' },
  }
}
