import type { AtlasMap, Entity, Scene, Universe } from '../model/schema'

/**
 * Onde a pessoa parou de escrever: a cena lembrada; senão, a última editada de verdade (depois de criada); senão, a
 * primeira. É a mesma regra do Início ("onde você parou") e do mapa ("você parou aqui").
 */
export function lastSceneOf(scenes: Scene[], rememberedId: string | null | undefined): Scene | undefined {
  const edited = scenes.filter((x) => Date.parse(x.updatedAt) - Date.parse(x.createdAt) > 5000).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  return scenes.find((x) => x.id === rememberedId) || edited[0] || scenes[0]
}

export interface StoppedHere {
  scene: Scene
  /** O marcador do mapa onde a cena acontece. */
  pin: AtlasMap['pins'][number]
  /** O lugar da cena; se ele não tem marcador, o lugar maior (onde fica) que tem. */
  place: Entity
  /** Quem estava na cena (o ponto de vista primeiro), no máximo 3; `more` diz quantos ficaram de fora. */
  faces: Entity[]
  more: number
}

/** O lugar da cena onde a pessoa parou, no mapa: sobe de "fica em" em "fica em" até achar um lugar com marcador. */
export function stoppedOnMap(universe: Universe, map: AtlasMap, scene: Scene | undefined): StoppedHere | null {
  if (!scene?.placeId) return null
  const byId = new Map(universe.entities.map((e) => [e.id, e]))
  let place = byId.get(scene.placeId)
  for (let hops = 0; place && hops < 8; hops++) {
    const pin = map.pins.find((p) => p.entityId === place!.id)
    if (pin) {
      const here = place
      const ids = [...new Set([scene.povId, ...scene.presentIds].filter((id): id is string => !!id && id !== here.id))]
      const all = ids.map((id) => byId.get(id)).filter((e): e is Entity => !!e)
      return { scene, pin, place: here, faces: all.slice(0, 3), more: Math.max(0, all.length - 3) }
    }
    place = place.parentId ? byId.get(place.parentId) : undefined
  }
  return null
}
