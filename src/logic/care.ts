import type { Entity, Universe } from '../model/schema'
import { organizeShown } from './tidy'
import { textNames, type TextName } from './tidyNames'
import { linkedIds, placesOffMap } from './worldGaps'

/*
 * Cuidar do mundo (plano 11, fase 7b): dez minutos, até três coisas pequenas, uma por vez, tiradas dos avisos do
 * Organizar em ordem de utilidade: um nome do texto sem ficha, uma ficha solta e um lugar fora do mapa. Sem nota, sem IA.
 */

export type CareTask =
  | { kind: 'nome'; key: string; name: TextName }
  | { kind: 'solta' | 'mapa'; key: string; entityId: string; entityName: string }

export const DAY_NAMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'] as const

/** O dia de cuidar é hoje? (`day` = 0 a 6, como `Date.getDay()`; sem valor, nenhum dia.) */
export const isCareDay = (day: number | undefined, now = new Date()) => day !== undefined && day === now.getDay()

/** Até 3 coisas: o 1º nome, uma ficha solta, um lugar fora do mapa; faltando algum, entram mais nomes. `skipped` = chaves já puladas. */
export function careTasks(u: Universe, skipped: string[] = []): CareTask[] {
  if (!organizeShown(u)) return []
  const off = new Set(skipped)
  const names = textNames(u).filter((n) => !n.common && !off.has(`nome:${n.text}`))
  const linked = linkedIds(u)
  // Sem uma segunda ficha não há a quem ligar.
  const loose = u.entities.length > 1 ? u.entities.filter((e) => !linked.has(e.id)) : []
  const pick = (kind: 'solta' | 'mapa', list: Entity[]): CareTask | null => {
    const e = list.find((x) => !off.has(`${kind}:${x.id}`))
    return e ? { kind, key: `${kind}:${e.id}`, entityId: e.id, entityName: e.name || 'Sem nome' } : null
  }
  const first = names[0] ? ({ kind: 'nome', key: `nome:${names[0].text}`, name: names[0] } as CareTask) : null
  const tasks = [first, pick('solta', loose), pick('mapa', placesOffMap(u))].filter((t): t is CareTask => !!t)
  for (const n of names.slice(1)) {
    if (tasks.length >= 3) break
    tasks.push({ kind: 'nome', key: `nome:${n.text}`, name: n })
  }
  return tasks.slice(0, 3)
}

/** A coisa ainda está por fazer? (O Desfazer devolve a tarefa: feito é o que o mundo mostra, não o que se tocou.) */
export function stillToDo(u: Universe, t: CareTask): boolean {
  if (t.kind === 'nome') return textNames(u).some((n) => n.text === t.name.text)
  if (t.kind === 'mapa') return placesOffMap(u).some((e) => e.id === t.entityId)
  return u.entities.some((e) => e.id === t.entityId) && !linkedIds(u).has(t.entityId)
}

/** Onde fica guardado, no aparelho, o dia em que a pessoa cuidou deste universo pela última vez. */
export const caredKey = (universeId: string) => `cuidou:${universeId}`

/** Quantas fichas já têm alguma ligação (a constelação do Cuidar do mundo). */
export const linkedCount = (u: Universe): number => {
  const linked = linkedIds(u)
  return u.entities.filter((e) => linked.has(e.id)).length
}
