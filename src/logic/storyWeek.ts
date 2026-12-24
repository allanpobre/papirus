import { isSample } from '../model/sample'
import type { Entity, Scene, Session, Universe } from '../model/schema'
import { sceneTitle } from '../model/universe'
import { sceneCounts } from './appearances'
import { arrivedAt } from './arrivals'
import { todayKey, wordsByDay } from './stats'

/*
 * O que andou na história nos últimos 7 dias (hoje incluído): cenas que ficaram prontas, pistas resolvidas, cenas
 * novas e sessões jogadas. Conta a obra, não as palavras, e nunca cobra: sem nada para contar, não há cartão.
 */

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export interface StoryStep {
  id: 'prontas' | 'pistas' | 'novas' | 'sessoes'
  text: string
  /** Aonde levar: a cena, a pista ou a sessão mais recente. */
  itemId: string
}

/** O primeiro dos últimos 7 dias. */
export function weekStart(now = new Date()): string {
  const d = new Date(now)
  d.setDate(d.getDate() - 6)
  return todayKey(d)
}

/** `scenes`: as do livro aberto (ou todas). As pistas e as sessões são do universo inteiro. */
export function storyWeek(u: Universe, scenes: Scene[] = u.scenes, now = new Date()): StoryStep[] {
  const first = weekStart(now)
  const today = todayKey(now)
  const arrived = arrivedAt(u)
  // Num universo alternativo, o que veio do original é trabalho de quem o escreveu (as pistas não têm registro: vale a data).
  const mine = (x: { id: string }) => u.derivedFrom?.items[x.id] === undefined
  const inWeek = (iso: string | undefined): iso is string => {
    if (!iso || arrived(iso)) return false
    const day = todayKey(new Date(iso))
    return day >= first && day <= today
  }
  const latest = <T extends { doneAt?: string; createdAt: string }>(list: T[]) => [...list].sort((a, b) => (b.doneAt ?? b.createdAt).localeCompare(a.doneAt ?? a.createdAt))

  const done = latest(scenes.filter((s) => s.status === 'pronta' && inWeek(s.doneAt) && mine(s)))
  // Uma cena que nasceu e ficou pronta na mesma semana conta uma vez só.
  const fresh = latest(scenes.filter((s) => s.text.trim() && inWeek(s.createdAt) && mine(s) && !done.includes(s)))
  const clues = latest(u.seeds.filter((s) => s.status === 'resolvida' && inWeek(s.doneAt) && (!u.derivedFrom || s.doneAt > u.derivedFrom.at)))
  // O dia em que se começou a jogar (encerrar pode ficar para depois); sem ele (sessão anotada à mão), a data da sessão.
  const dayOf = (s: Session) => (s.startedAt ? todayKey(new Date(s.startedAt)) : s.playedOn)
  const played = u.sessions.filter((s) => s.status === 'encerrada' && dayOf(s) >= first && dayOf(s) <= today && !arrived(s.createdAt) && mine(s)).sort((a, b) => dayOf(b).localeCompare(dayOf(a)))

  const steps: StoryStep[] = []
  if (done.length) steps.push({ id: 'prontas', text: done.length === 1 ? `Cena pronta: “${sceneTitle(done[0])}”` : `${done.length} cenas prontas`, itemId: done[0].id })
  if (clues.length) steps.push({ id: 'pistas', text: plural(clues.length, 'pista resolvida', 'pistas resolvidas'), itemId: clues[0].id })
  if (fresh.length) steps.push({ id: 'novas', text: plural(fresh.length, 'cena nova', 'cenas novas'), itemId: fresh[0].id })
  if (played.length) steps.push({ id: 'sessoes', text: plural(played.length, 'sessão jogada', 'sessões jogadas'), itemId: played[0].id })
  return steps
}

/** A partir de quantas fichas novas na semana, sem escrever nada, vale lembrar da história. */
const MUCH_WORLD = 5

/**
 * A semana foi só do mundo: muitas fichas novas, em mais de um dia, e nenhuma palavra na história. Devolve quem chamar para uma cena, de
 * preferência alguém que ainda não apareceu em nenhuma. Quem chama decide para quem vale (nunca para quem veio criar um mundo).
 */
export function worldPull(u: Universe, now = new Date()): { fichas: number; entity: Entity } | null {
  if (isSample(u)) return null
  const first = weekStart(now)
  const arrived = arrivedAt(u)
  const fresh = u.entities.filter((e) => !arrived(e.createdAt) && todayKey(new Date(e.createdAt)) >= first && u.derivedFrom?.items[e.id] === undefined)
  // Tudo num dia só é alguém começando (ou uma lista colada): ainda não há o que lembrar.
  if (new Set(fresh.map((e) => todayKey(new Date(e.createdAt)))).size < 2) return null
  if (fresh.length < MUCH_WORLD || wordsByDay(u, 7, now).some((d) => d.words > 0)) return null
  // Mexer numa cena (revisar, cortar) também é trabalhar na história, mesmo sem palavras a mais.
  if (u.scenes.some((s) => s.text.trim() && u.derivedFrom?.items[s.id] === undefined && !arrived(s.updatedAt) && todayKey(new Date(s.updatedAt)) >= first)) return null
  const counts = sceneCounts(u)
  const people = u.entities.filter((e) => e.kind === 'personagem' && e.canon !== 'secreto' && e.name.trim())
  const entity = people.sort((a, b) => Number((counts.get(a.id) ?? 0) > 0) - Number((counts.get(b.id) ?? 0) > 0) || b.updatedAt.localeCompare(a.updatedAt))[0]
  return entity ? { fichas: fresh.length, entity } : null
}
