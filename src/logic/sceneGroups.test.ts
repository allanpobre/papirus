import { describe, expect, it } from 'vitest'
import type { Universe } from '../model/schema'
import { scenesByPerson, scenesByPlace } from './sceneGroups'

const cena = (id: string, order: number, placeId: string | null, povId: string | null, presentIds: string[]) => ({ id, order, storyId: null, title: id, text: '', placeId, povId, presentIds })
const u = {
  stories: [],
  entities: [{ id: 'kansas' }, { id: 'oz' }, { id: 'dorothy' }, { id: 'leao' }],
  scenes: [cena('a', 0, 'kansas', 'dorothy', ['dorothy']), cena('b', 1, 'oz', null, ['leao', 'dorothy']), cena('c', 2, 'kansas', 'leao', ['dorothy']), cena('d', 3, 'apagado', null, [])],
} as unknown as Universe

const nomes = (g: ReturnType<typeof scenesByPlace>) => g.map((x) => [x.entity?.id ?? null, x.scenes.map((s) => s.id).join('')])

describe('cenas em grupos', () => {
  it('por lugar, na ordem da história; lugar que não existe mais conta como sem lugar', () => {
    expect(nomes(scenesByPlace(u))).toEqual([['kansas', 'ac'], ['oz', 'b'], [null, 'd']])
  })
  it('por pessoa, quem mais aparece primeiro, e cada um conta uma vez por cena', () => {
    expect(nomes(scenesByPerson(u))).toEqual([['dorothy', 'abc'], ['leao', 'bc'], [null, 'd']])
  })
})
