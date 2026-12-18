import type { Universe } from '../model/schema'
import { organizeShown } from './tidy'
import { textNames, type TextName } from './tidyNames'
import { worldGaps } from './worldGaps'
import type { View } from '../state/workspace'

/*
 * Cuidar do mundo (plano 11, fase 7b): dez minutos, até três coisas pequenas, uma por vez, tiradas dos avisos do
 * Organizar em ordem de utilidade: um nome do texto sem ficha, uma ficha solta e um lugar fora do mapa. Sem nota, sem IA.
 */

export type CareTask =
  | { kind: 'nome'; key: string; name: TextName }
  | { kind: 'solta' | 'mapa'; key: string; entityId: string; entityName: string; view: View }

export const DAY_NAMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'] as const

/** O dia de cuidar é hoje? (`day` = 0 a 6, como `Date.getDay()`; sem valor, nenhum dia.) */
export const isCareDay = (day: number | undefined, now = new Date()) => day !== undefined && day === now.getDay()

/** Até 3 coisas: o 1º nome, uma ficha solta, um lugar fora do mapa; faltando algum, entram mais nomes. `skipped` = chaves já puladas. */
export function careTasks(u: Universe, skipped: string[] = []): CareTask[] {
  if (!organizeShown(u)) return []
  const off = new Set(skipped)
  const names = textNames(u).filter((n) => !n.common && !off.has(`nome:${n.text}`))
  const gaps = worldGaps(u)
  const pick = (key: 'soltas' | 'mapa', kind: 'solta' | 'mapa'): CareTask | null => {
    const gap = gaps.find((g) => g.key === key)
    if (!gap || !gap.id) return null
    const k = `${kind}:${gap.id}`
    if (off.has(k)) return null
    const e = u.entities.find((x) => x.id === gap.id)
    return e ? { kind, key: k, entityId: e.id, entityName: e.name || 'Sem nome', view: gap.view } : null
  }
  const first = names[0] ? ({ kind: 'nome', key: `nome:${names[0].text}`, name: names[0] } as CareTask) : null
  const tasks = [first, pick('soltas', 'solta'), pick('mapa', 'mapa')].filter((t): t is CareTask => !!t)
  for (const n of names.slice(1)) {
    if (tasks.length >= 3) break
    tasks.push({ kind: 'nome', key: `nome:${n.text}`, name: n })
  }
  return tasks.slice(0, 3)
}
