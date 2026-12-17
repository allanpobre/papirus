import { describe, expect, it } from 'vitest'
import { ostriaUniverse } from '../model/sampleOstria'
import { lastSceneOf, stoppedOnMap } from './lastScene'
import type { Scene } from '../model/schema'

const scene = (over: Partial<Scene>): Scene => ({ ...(ostriaUniverse().scenes[0] as Scene), ...over })

describe('onde a pessoa parou', () => {
  it('prefere a cena lembrada, depois a última editada, depois a primeira', () => {
    const a = scene({ id: 'a', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' })
    const b = scene({ id: 'b', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-02-01T00:00:00Z' })
    const c = scene({ id: 'c', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-03-01T00:00:00Z' })
    expect(lastSceneOf([a, b, c], 'b')?.id).toBe('b')
    expect(lastSceneOf([a, b, c], 'sumiu')?.id).toBe('c')
    expect(lastSceneOf([a], null)?.id).toBe('a')
    expect(lastSceneOf([], null)).toBeUndefined()
  })

  it('acha o marcador do lugar da cena, subindo para o lugar maior quando o dele não tem marcador', () => {
    const u = ostriaUniverse()
    const map = u.maps[0]
    const pin = map.pins[0]
    const place = u.entities.find((e) => e.id === pin.entityId)!
    // Um lugar menor, dentro do marcado, e quem estava na cena.
    const gente = u.entities.filter((e) => e.kind === 'personagem' && e.id !== place.id).slice(0, 5)
    const filho = { ...place, id: 'filho-sem-marcador', name: 'Sala dos fundos', parentId: place.id }
    const u2 = { ...u, entities: [...u.entities, filho] }
    const s = scene({ placeId: filho.id, povId: gente[0].id, presentIds: gente.map((g) => g.id) })
    const achado = stoppedOnMap(u2, map, s)
    expect(achado?.pin.id).toBe(pin.id)
    expect(achado?.place.id).toBe(place.id)
    // O ponto de vista vem primeiro, sem repetir, e são no máximo 3 rostos.
    expect(achado?.faces.map((f) => f.id)).toEqual(gente.slice(0, 3).map((g) => g.id))
    expect(achado?.more).toBe(2)
  })

  it('sem lugar na cena, ou com um lugar que não está no mapa, não há "você parou aqui"', () => {
    const u = ostriaUniverse()
    expect(stoppedOnMap(u, u.maps[0], scene({ placeId: null }))).toBeNull()
    expect(stoppedOnMap(u, u.maps[0], undefined)).toBeNull()
    expect(stoppedOnMap(u, { ...u.maps[0], pins: [] }, scene({ placeId: u.maps[0].pins[0].entityId }))).toBeNull()
  })
})
