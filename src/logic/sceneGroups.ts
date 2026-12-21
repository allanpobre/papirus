import type { Entity, Scene, Universe } from '../model/schema'
import { manuscriptOrder } from '../model/universe'

export interface SceneGroup {
  /** A ficha do grupo (lugar ou pessoa); nada = cenas sem lugar ou sem ninguém. */
  entity: Entity | null
  scenes: Scene[]
}

/** Quem está na cena: o ponto de vista primeiro, sem repetir. */
export const castOf = (s: Scene): string[] => [...new Set([s.povId, ...s.presentIds].filter((id): id is string => !!id))]

/** As cenas juntas pelo lugar onde acontecem, na ordem em que a história passa por eles; as sem lugar, no fim. */
export function scenesByPlace(u: Universe): SceneGroup[] {
  return group(u, (s) => (s.placeId ? [s.placeId] : []))
}

/** As cenas de cada pessoa (uma cena conta para todos que estão nela), quem mais aparece primeiro; as sem ninguém, no fim. */
export function scenesByPerson(u: Universe): SceneGroup[] {
  return group(u, castOf).sort((a, b) => (a.entity ? 0 : 1) - (b.entity ? 0 : 1) || b.scenes.length - a.scenes.length)
}

function group(u: Universe, keysOf: (s: Scene) => string[]): SceneGroup[] {
  const entities = new Map(u.entities.map((e) => [e.id, e]))
  const groups = new Map<string, Scene[]>()
  const none: Scene[] = []
  for (const s of manuscriptOrder(u)) {
    const keys = keysOf(s).filter((k) => entities.has(k))
    if (!keys.length) none.push(s)
    for (const k of keys) groups.set(k, [...(groups.get(k) ?? []), s])
  }
  const out: SceneGroup[] = [...groups].map(([id, scenes]) => ({ entity: entities.get(id)!, scenes }))
  if (none.length) out.push({ entity: null, scenes: none })
  return out
}
