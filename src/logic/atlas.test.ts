import { describe, expect, it } from 'vitest'
import type { Universe } from '../model/schema'
import { atlasOf, lastFicha, litNow, readAtlas } from './atlas'

const ent = (id: string, kind: string, summary: string, extra: object = {}) => ({ id, kind, name: id.toUpperCase(), summary, canon: 'canon', updatedAt: '2026-12-01T10:00:00', ...extra })

function mundo(): Universe {
  return {
    entities: [ent('a', 'lugar', 'Uma cidade verde.'), ent('b', 'lugar', ''), ent('c', 'lugar', 'Um deserto.'), ent('d', 'lugar', 'Escondido.', { canon: 'secreto' }), ent('p', 'personagem', 'Alguém.')],
    scenes: [{ id: 's', placeId: 'a', presentIds: [] }],
    relations: [{ id: 'r', fromId: 'p', toId: 'c' }],
  } as unknown as Universe
}

describe('o atlas que se acende', () => {
  it('acende o lugar com resumo que aparece numa cena ou ligação, e deixa o secreto de fora', () => {
    expect(litNow(mundo()).sort()).toEqual(['a', 'c'])
    const a = atlasOf(mundo(), [])
    expect(a.total).toBe(3)
    expect(a.lit).toBe(2)
    expect(a.places.map((p) => p.id)).toEqual(['a', 'c', 'b'])
  })
  it('o que acendeu nunca apaga, enquanto a ficha existir', () => {
    const u = mundo()
    u.entities = u.entities.map((e) => (e.id === 'a' ? { ...e, summary: '' } : e))
    const a = atlasOf(u, ['a'])
    expect(a.lit).toBe(2)
    expect(a.keep.sort()).toEqual(['a', 'c'])
    // Ficha apagada: sai da conta.
    u.entities = u.entities.filter((e) => e.id !== 'a')
    expect(atlasOf(u, ['a']).keep).toEqual(['c'])
  })
  it('lê o que estiver guardado sem quebrar', () => {
    expect(readAtlas(null)).toEqual([])
    expect(readAtlas('lixo{')).toEqual([])
    expect(readAtlas('["a",1,"b"]')).toEqual(['a', 'b'])
  })
  it('a ficha mexida por último, sem segredo', () => {
    const u = mundo()
    u.entities = u.entities.map((e) => (e.id === 'd' ? { ...e, updatedAt: '2026-12-10T10:00:00' } : e.id === 'c' ? { ...e, updatedAt: '2026-12-05T10:00:00' } : e))
    expect(lastFicha(u)).toEqual({ id: 'c', name: 'C' })
  })
})
