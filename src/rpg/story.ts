import type { Revelation, Session, Universe } from '../model/schema'
import { byId, entityName } from '../model/universe'
import { codexFor, factSentence, playerTag, type Codex } from '../logic/codex'
import { sessionPlace, starsOf, type Voice } from './road'
import { attendanceOf, draftRecap, partyOf, sessionName } from './sessionLife'

/*
 * A história até aqui: a campanha inteira para reler, uma noite por quadro. Monta-se com o que já está salvo (onde
 * pararam, quem jogou, o que descobriram); o resumo é um extra. O que os jogadores não sabem fica marcado, e nunca
 * entra no arquivo nem no celular deles.
 */

export interface Night {
  session: Session
  number: number
  name: string | null
  minutes: number | null
  /** Onde pararam. `known`: o grupo já conhece esse lugar. */
  place: { name: string; known: boolean } | null
  /** Os personagens que estavam lá. */
  who: string[]
  /** O que o grupo descobriu, com os textos que o celular deles mostra. */
  found: string[]
  /** O resumo publicado, o que só o mestre lê, ou as notas do registro (também só dele). */
  recap: { text: string; from: 'publicado' | 'so-mestre' | 'notas' } | null
  star: Voice | null
}

const RANK: Record<Revelation['depth'], number> = { nome: 0, resumo: 1, completo: 2 }

/** Quem estava: os personagens de jogador que não ficaram de fora e já existiam naquela noite. */
const whoPlayed = (u: Universe, s: Session): string[] =>
  partyOf(u, s.groupId)
    .filter((p) => attendanceOf(s, p.id) !== 'fora' && (!s.endedAt || p.createdAt <= s.endedAt))
    .map((p) => p.name.trim())
    .filter(Boolean)

/** O que cada sessão revelou de novo (a mesma ficha contada mais fundo depois vira "mais sobre"). Só o que está no Codex do grupo. */
function foundBySession(u: Universe, groupId: string, codex: Codex): Map<string, string[]> {
  const numberOf = (id: string | null) => (id ? (byId(u, 'sessions', id)?.number ?? -Infinity) : -Infinity)
  const names = new Map(codex.entries.map((e) => [e.entity.id, e.entity.name]))
  const label = (r: Revelation): string | null => {
    switch (r.target) {
      case 'entidade':
        return names.get(r.targetId) ?? null
      case 'fato': {
        const f = codex.facts.find((x) => x.id === r.targetId)
        const tag = f && playerTag(u, f)
        return f ? `${factSentence(u, f)}${tag ? ` (${tag})` : ''}` : null
      }
      case 'evento':
        return codex.events.find((x) => x.id === r.targetId)?.title ?? null
      case 'pista': {
        const c = codex.clues.find((x) => x.clue.id === r.targetId)
        return c ? `Pista: ${c.clue.text}` : null
      }
      case 'relacao': {
        const l = codex.relations.find((x) => x.id === r.targetId)
        return l ? `${entityName(u, l.fromId)} ${l.type} ${entityName(u, l.toId)}` : null
      }
      case 'mapa': {
        const m = codex.maps.find((x) => x.map.id === r.targetId)
        return m ? `O mapa ${m.map.name}` : null
      }
      default:
        return null
    }
  }
  const seen = new Map<string, number>()
  const out = new Map<string, string[]>()
  const revs = u.revelations
    .filter((r) => r.groupId === groupId)
    .map((r) => ({ r, n: numberOf(r.sessionId) }))
    // `a.n - b.n` daria NaN entre duas revelações sem sessão.
    .sort((a, b) => (a.n === b.n ? a.r.createdAt.localeCompare(b.r.createdAt) : a.n < b.n ? -1 : 1))
  // Na mesma noite, o nome e depois o resumo são uma descoberta só.
  const tonight = new Set<string>()
  for (const { r } of revs) {
    const key = `${r.target}:${r.targetId}`
    const rank = r.target === 'entidade' ? RANK[r.depth] : 0
    const was = seen.get(key)
    if (was !== undefined && rank <= was) continue
    seen.set(key, rank)
    const text = label(r)
    if (!r.sessionId || !text || tonight.has(`${r.sessionId}:${key}`)) continue
    tonight.add(`${r.sessionId}:${key}`)
    out.set(r.sessionId, [...(out.get(r.sessionId) ?? []), was === undefined ? text : `Mais sobre ${text}`])
  }
  return out
}

/** As noites jogadas, da primeira à última. */
export function nightsOf(u: Universe, groupId: string, codex = codexFor(u, groupId)): Night[] {
  const found = foundBySession(u, groupId, codex)
  const known = new Set(codex.entries.map((e) => e.entity.id))
  return u.sessions
    .filter((s) => s.groupId === groupId && s.status === 'encerrada')
    .sort((a, b) => a.number - b.number)
    .map((s) => {
      const place = sessionPlace(u, s)
      const span = s.startedAt && s.endedAt ? Math.round((Date.parse(s.endedAt) - Date.parse(s.startedAt)) / 60_000) : 0
      const written = s.recap.trim()
      const notes = written ? '' : draftRecap(s)
      return {
        session: s,
        number: s.number,
        name: sessionName(s.number, s.title),
        minutes: span > 0 ? span : null,
        place: place && { name: place.name, known: known.has(place.id) },
        who: whoPlayed(u, s),
        found: found.get(s.id) ?? [],
        recap: written ? { text: written, from: s.recapShared ? ('publicado' as const) : ('so-mestre' as const) } : notes ? { text: notes, from: 'notas' as const } : null,
        star: starsOf(s)[0] ?? null,
      }
    })
}

/** A data da noite, por extenso; vazia se o campo ficou pela metade. */
export function nightDate(iso: string): string {
  const d = new Date(`${iso}T12:00`)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })
}
