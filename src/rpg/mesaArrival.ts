import type { Universe } from '../model/schema'
import { draftRecap, sessionName, sessionToStart } from './sessionLife'

/*
 * A chegada da mesa (plano 11, fase 10a): ao abrir um universo com mesa, as boas-vindas dizem qual é a próxima sessão,
 * o que aconteceu "da última vez" (as notas do registro, sem rolagens) e o que o roteiro já tem. Só lê o que o mestre
 * escreveu; nada é inventado nem enviado.
 */

export interface MesaArrival {
  groupId: string
  groupName: string
  /** A próxima sessão: o número, o nome próprio (sem "Sessão 2 —") e a data marcada, se houver. */
  next: { id: string | null; number: number; name: string | null; playedOn: string }
  /** Até 3 linhas do que aconteceu na última sessão encerrada da mesa. */
  last: { number: number; name: string | null; lines: string[] } | null
  /** O que o roteiro da próxima sessão já tem. */
  prep: { strongStart: boolean; beats: number; cast: number; seeds: number }
}

export function mesaArrival(u: Universe): MesaArrival | null {
  if (!u.groups.length) return null
  // A mesa que jogou (ou foi mexida) por último; sem sessão nenhuma, a primeira.
  const lastTouched = [...u.sessions].filter((s) => s.groupId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
  const group = u.groups.find((g) => g.id === lastTouched?.groupId) ?? u.groups[0]
  const upcoming = sessionToStart(u, group.id)
  const planned = upcoming.id ? u.sessions.find((s) => s.id === upcoming.id) : undefined
  const done = u.sessions.filter((s) => s.groupId === group.id && s.status === 'encerrada').sort((a, b) => b.number - a.number)[0]
  const lines = done ? draftRecap(done).split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 3) : []
  return {
    groupId: group.id,
    groupName: group.name,
    next: { id: upcoming.id, number: upcoming.number, name: sessionName(upcoming.number, upcoming.title), playedOn: planned?.playedOn ?? '' },
    last: done && lines.length ? { number: done.number, name: sessionName(done.number, done.title), lines } : null,
    prep: {
      strongStart: !!planned?.strongStart.trim(),
      beats: planned?.beats.length ?? 0,
      cast: planned?.cast?.length ?? 0,
      seeds: planned?.seedIds?.length ?? 0,
    },
  }
}
