import type { Universe } from '../model/schema'
import { countWords, wordCount } from '../persistence/repository'

/*
 * O que chegou de uma vez (um mundo trazido, um livro importado, o exemplo) não é trabalho do dia. Guardamos só o instante
 * em que chegou (de quando a quando, em milésimos): o que nasceu ou mudou nesse instante não conta no Fechar o dia, na
 * semana nem no ano. Editar depois conta, porque a data de alteração sai do instante.
 */

/** O instante de agora, para chamar antes de trazer. */
export const arrivalStart = () => new Date().toISOString()

/** Anota o que acabou de chegar. As palavras que vieram entram em todos os inícios de dia: não viram palavras de hoje nem de ontem. */
export function markArrival(before: Universe, after: Universe, from: string): Universe {
  if (after === before) return after
  return {
    ...after,
    dailyStart: shiftStarts(after.dailyStart, Math.max(0, countWords(after) - countWords(before))),
    settings: { ...after.settings, arrivals: [...(after.settings.arrivals ?? []), { from, to: arrivalStart() }].slice(-60) },
  }
}

const shiftStarts = (starts: Universe['dailyStart'], by: number) => (by ? Object.fromEntries(Object.entries(starts).map(([day, n]) => [day, n + by])) : starts)

/**
 * Cenas que chegaram de uma vez foram apagadas (`sign` -1) ou voltaram da Lixeira (`sign` 1): os inícios de dia acompanham.
 * Sem isso, apagar um livro importado comeria as palavras escritas no dia.
 */
export function startsWithout(u: Universe, scenes: Record<string, unknown>[], sign: 1 | -1): Universe['dailyStart'] {
  const arrived = arrivedAt(u)
  const words = scenes.reduce((n, s) => (typeof s.text === 'string' && typeof s.createdAt === 'string' && arrived(s.createdAt) ? n + wordCount(s.text) : n), 0)
  return shiftStarts(u.dailyStart, sign * words)
}

/** Diz se uma data (de criação ou de alteração) é de algo que chegou de uma vez. */
export function arrivedAt(u: Universe): (iso: string) => boolean {
  const spans = (u.settings.arrivals ?? []).map((a) => [Date.parse(a.from), Date.parse(a.to)] as const)
  if (!spans.length) return () => false
  return (iso) => {
    const t = Date.parse(iso)
    return spans.some(([from, to]) => t >= from && t <= to)
  }
}
