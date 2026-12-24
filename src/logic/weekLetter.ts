import type { Universe } from '../model/schema'
import { arrivedAt } from './arrivals'
import { todayKey, wordsByDay } from './stats'
import { storyWeek } from './storyWeek'

/*
 * A sua semana (plano 11, fase 13a): no primeiro dia de abertura de um domingo, um cartão com o que nasceu no universo
 * nos últimos 7 dias. Tudo sai das datas que o universo já guarda; nada sai do aparelho. Sem nada na semana, não há cartão.
 */

const plural = (n: number, one: string, many: string) => `${n.toLocaleString('pt-BR')} ${n === 1 ? one : many}`

export interface WeekLetter {
  /** Palavras escritas nos últimos 7 dias (hoje incluído). */
  words: number
  /** Em quantos desses dias se escreveu. */
  daysWritten: number
  newEntities: number
  newRelations: number
  /** Uma frase por coisa que aconteceu, na ordem em que aparecem no cartão. */
  lines: string[]
}

export const isLetterDay = (now = new Date()) => now.getDay() === 0

export const letterKey = (universeId: string) => `semana:${universeId}`

/** Já se viu a carta nesta semana? (guardamos o dia em que se viu; vale se foi há menos de 7 dias.) */
export function letterSeen(lastSeen: string | null, now = new Date()): boolean {
  if (!lastSeen) return false
  const seen = new Date(`${lastSeen}T00:00:00`)
  if (Number.isNaN(seen.getTime())) return false
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((today.getTime() - seen.getTime()) / 86_400_000) < 7
}

export function weekLetter(u: Universe, now = new Date()): WeekLetter | null {
  const since = new Date(now)
  since.setDate(since.getDate() - 6)
  const first = todayKey(since)
  const arrived = arrivedAt(u)
  const inWeek = (iso: string) => todayKey(new Date(iso)) >= first && !arrived(iso)
  const perDay = wordsByDay(u, 7, now)
  const words = perDay.reduce((sum, d) => sum + d.words, 0)
  const daysWritten = perDay.filter((d) => d.words > 0).length
  const newEntities = u.entities.filter((e) => inWeek(e.createdAt)).length
  const newRelations = u.relations.filter((r) => inWeek(r.createdAt)).length

  // Primeiro o que andou na história; depois, as palavras e as fichas.
  const lines: string[] = storyWeek(u, u.scenes, now).map((s) => s.text)
  if (words > 0) lines.push(`Escreveu ${plural(words, 'palavra', 'palavras')} em ${plural(daysWritten, 'dia', 'dias')}`)
  if (newEntities) lines.push(`Deu vida a ${plural(newEntities, 'ficha', 'fichas')}`)
  if (newRelations) lines.push(`Fez ${plural(newRelations, 'ligação', 'ligações')}`)
  if (!lines.length) return null
  return { words, daysWritten, newEntities, newRelations, lines }
}
