import type { Universe } from '../model/schema'
import { byId } from '../model/universe'
import { draftRecap, sessionName, sessionToStart } from './sessionLife'

/*
 * A mesa no Início (plano 11, desenho "r-chegar"): numa campanha, o alto do Início diz qual é a próxima sessão,
 * o que aconteceu "da última vez" (as notas do registro, sem rolagens) e o que o roteiro já tem. Só lê o que o mestre
 * escreveu; nada é inventado nem enviado.
 */

export interface MesaArrival {
  groupId: string
  groupName: string
  /** A próxima sessão: o número, o nome próprio (sem "Sessão 2 —") e a data marcada (a do dia em que foi criada é só o padrão: não conta). */
  next: { id: string | null; number: number; name: string | null; playedOn: string }
  /** Até 3 linhas do que aconteceu na última sessão encerrada da mesa. */
  last: { number: number; name: string | null; lines: string[] } | null
  /** O que o roteiro da próxima sessão já tem, em palavras: "começo forte", "2 cenas", "1 pessoa", "3 pistas". */
  ready: string[]
  /** Os personagens dos jogadores, para os rostos: o retrato da ficha do mundo ou, sem ela, o da ficha de jogo. */
  party: { id: string; name: string; kind: string; image?: string | null }[]
}

/** `groupId`: a mesa aberta no Painel; sem ele (no Início), a que jogou por último. */
export function mesaArrival(u: Universe, groupId?: string): MesaArrival | null {
  if (!u.groups.length) return null
  // A mesa que jogou (ou foi mexida) por último; sem sessão nenhuma, a primeira.
  const lastTouched = [...u.sessions].filter((s) => s.groupId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
  const group = u.groups.find((g) => g.id === (groupId ?? lastTouched?.groupId)) ?? u.groups[0]
  // Com uma sessão acontecendo, é dela que se fala; senão, da próxima planejada.
  const upcoming = u.sessions.find((s) => s.groupId === group.id && s.status === 'em-andamento') ?? sessionToStart(u, group.id)
  const planned = upcoming.id ? u.sessions.find((s) => s.id === upcoming.id) : undefined
  const done = u.sessions.filter((s) => s.groupId === group.id && s.status === 'encerrada').sort((a, b) => b.number - a.number)[0]
  const count = (n: number, one: string, many: string) => n > 0 && `${n} ${n === 1 ? one : many}`
  const lines = done ? draftRecap(done).split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 3) : []
  return {
    groupId: group.id,
    groupName: group.name,
    next: { id: upcoming.id, number: upcoming.number, name: sessionName(upcoming.number, upcoming.title), playedOn: planned && planned.playedOn !== planned.createdAt?.slice(0, 10) ? planned.playedOn : '' },
    last: done && lines.length ? { number: done.number, name: sessionName(done.number, done.title), lines } : null,
    ready: [
      !!planned?.strongStart.trim() && 'começo forte',
      count(planned?.beats.length ?? 0, 'cena', 'cenas'),
      count(planned?.cast?.length ?? 0, 'pessoa', 'pessoas'),
      count(planned?.seedIds?.length ?? 0, 'pista', 'pistas'),
    ].filter((x): x is string => !!x),
    party: u.sheets
      .filter((s) => s.groupId === group.id && s.role === 'pj')
      .slice(0, 4)
      .map((s) => {
        const e = s.entityId ? byId(u, 'entities', s.entityId) : undefined
        return { id: e?.id ?? s.id, name: s.name || e?.name || '', kind: e?.kind ?? 'personagem', image: s.image || (e?.canon === 'secreto' ? null : e?.image) }
      }),
  }
}
