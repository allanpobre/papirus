import type { Universe } from '../model/schema'
import { arrivedAt } from './arrivals'
import { todayKey, wordsByDay } from './stats'

/*
 * Estações (plano 11, fase 13): o tempo passando traz coisas novas. Recomeço de mês ou depois de uma pausa longa, e a
 * retrospectiva do ano em dezembro. Tudo sai das datas que o universo já guarda e fica no aparelho; nada é cobrado.
 */

const plural = (n: number, one: string, many: string) => `${n.toLocaleString('pt-BR')} ${n === 1 ? one : many}`

/** Quantos dias fora contam como pausa longa. */
export const PAUSE_DAYS = 14

export type FreshStart = 'mes' | 'pausa'

export const monthOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`

/**
 * Por que as boas-vindas oferecem um recomeço: voltou depois de uma pausa longa, ou é a primeira abertura de um mês novo.
 * Quem nunca abriu este universo não tem recomeço.
 */
export function freshStart(lastSeen: string | null, now = new Date()): FreshStart | null {
  if (!lastSeen) return null
  const seen = new Date(lastSeen)
  if (Number.isNaN(seen.getTime())) return null
  if ((now.getTime() - seen.getTime()) / 86_400_000 >= PAUSE_DAYS) return 'pausa'
  return monthOf(seen) < monthOf(now) ? 'mes' : null
}

/** As metas pequenas oferecidas no recomeço (palavras por dia). */
export const SMALL_GOALS = [100, 300, 500] as const

// ---------- a retrospectiva do ano ----------

export const isYearReviewTime = (now = new Date()) => now.getMonth() === 11

export const yearKey = (universeId: string, year: number) => `ano:${universeId}:${year}`

export interface YearReview {
  year: number
  words: number
  daysWritten: number
  newEntities: number
  newRelations: number
  /** Quem mais apareceu nas cenas mexidas no ano (até 3 fichas, as secretas ficam de fora). */
  faceIds: string[]
  /** Uma frase de uma cena do ano (a mais recente que cabe), ou nada. */
  quote: string | null
  lines: string[]
}

/** Um universo com menos de um mês ainda não tem um ano para contar. */
const YEAR_REVIEW_MIN_DAYS = 30

export function yearReview(u: Universe, now = new Date()): YearReview | null {
  const year = now.getFullYear()
  if (now.getTime() - Date.parse(u.createdAt) < YEAR_REVIEW_MIN_DAYS * 86_400_000) return null
  const arrived = arrivedAt(u)
  const inYear = (iso: string) => new Date(iso).getFullYear() === year && !arrived(iso)
  const start = new Date(year, 0, 1)
  const days = Math.floor((new Date(year, now.getMonth(), now.getDate()).getTime() - start.getTime()) / 86_400_000) + 1
  const perDay = wordsByDay(u, days, now).filter((d) => d.day >= todayKey(start))
  const words = perDay.reduce((sum, d) => sum + d.words, 0)
  const daysWritten = perDay.filter((d) => d.words > 0).length
  const newEntities = u.entities.filter((e) => inYear(e.createdAt)).length
  const newRelations = u.relations.filter((r) => inYear(r.createdAt)).length

  const scenes = u.scenes.filter((s) => new Date(s.updatedAt).getFullYear() === year && !(arrived(s.updatedAt) && arrived(s.createdAt))).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const count = new Map<string, number>()
  for (const s of scenes) for (const id of new Set([s.povId, ...s.presentIds])) if (id) count.set(id, (count.get(id) ?? 0) + 1)
  const faceIds = [...count.entries()]
    .filter(([id]) => {
      const e = u.entities.find((x) => x.id === id)
      return !!e && e.canon !== 'secreto'
    })
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id]) => id)

  let quote: string | null = null
  for (const s of scenes) {
    const sentences = (s.text || '').split(/(?<=[.!?…])\s+/).map((t) => t.replace(/\s+/g, ' ').trim())
    quote = sentences.reverse().find((t) => t.length >= 40 && t.length <= 200 && !t.includes('[segredo')) ?? null
    if (quote) break
  }

  const lines: string[] = []
  if (words > 0) lines.push(`Escreveu ${plural(words, 'palavra', 'palavras')} em ${plural(daysWritten, 'dia', 'dias')}`)
  if (newEntities) lines.push(`Deu vida a ${plural(newEntities, 'ficha', 'fichas')}`)
  if (newRelations) lines.push(`Fez ${plural(newRelations, 'ligação', 'ligações')}`)
  if (!lines.length) return null
  return { year, words, daysWritten, newEntities, newRelations, faceIds, quote, lines }
}
