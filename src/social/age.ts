/*
 * A Comunidade é para quem tem 16 anos ou mais (decisão do dono). Pergunta-se a data de nascimento uma vez e guarda-se
 * só a resposta: "pode", ou "nao:" e o dia em que se perguntou, nunca a data. É o que a pessoa diz: não confere documento.
 */
export const MIN_AGE = 16
/** Quem não podia responde de novo depois disto: um dia faz 16, e não guardamos quando. */
const ASK_AGAIN_DAYS = 180

/** `pode`, `nao`, ou `null`: ainda não respondeu (ou já dá para perguntar de novo). */
export type AgeAnswer = 'pode' | 'nao' | null

const dayOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Quantos anos tem quem nasceu nesse dia. `null` se a data não existe, ainda não chegou ou é antiga demais. */
export function ageFrom(day: number, month: number, year: number, now = new Date()): number | null {
  const born = new Date(year, month - 1, day)
  if (year < 1900 || born.getFullYear() !== year || born.getMonth() !== month - 1 || born.getDate() !== day || born > now) return null
  const hadBirthday = now.getMonth() > month - 1 || (now.getMonth() === month - 1 && now.getDate() >= day)
  const age = now.getFullYear() - year - (hadBirthday ? 0 : 1)
  return age <= 120 ? age : null
}

/** O que se guarda. */
export const ageToStore = (ok: boolean, now = new Date()) => (ok ? 'pode' : `nao:${dayOf(now)}`)

/** O dia em que dá para responder de novo, ou `null` se o guardado não é um "não". */
export function askAgainOn(stored: unknown): Date | null {
  const day = typeof stored === 'string' ? /^nao:(\d{4})-(\d{2})-(\d{2})$/.exec(stored) : null
  return day ? new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3]) + ASK_AGAIN_DAYS) : null
}

/** A última resposta foi "não" (mesmo já dando para responder de novo): o servidor esconde a pessoa dos outros (supabase/idade.sql). */
export const hiddenByAge = (stored: unknown) => typeof stored === 'string' && stored.startsWith('nao:')

export function readAge(stored: unknown, now = new Date()): AgeAnswer {
  if (stored === 'pode') return 'pode'
  const again = askAgainOn(stored)
  return again && now < again ? 'nao' : null
}
