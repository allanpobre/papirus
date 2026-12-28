import { describe, expect, it } from 'vitest'
import { createUniverse, draftEntity, draftGroup, insert } from '../model/universe'
import { addCharacters, parseNames } from './party'
import { makeSystem } from './systems'

describe('montar o grupo de uma vez', () => {
  it('lê uma lista colada, com ou sem quem joga', () => {
    expect(parseNames('- Kaya, Ana\r\n2. Brenn (Davi)\n\nLume — Carla\nJoão-de-Barro\nVelha\tBia')).toEqual([
      { name: 'Kaya', player: 'Ana' },
      { name: 'Brenn', player: 'Davi' },
      { name: 'Lume', player: 'Carla' },
      { name: 'João-de-Barro', player: '' },
      { name: 'Velha', player: 'Bia' },
    ])
  })

  it('os do mestre: a linha inteira é o nome', () => {
    expect(parseNames('Guarda (portão norte)\nGuarda (ponte)', 'npc').map((x) => x.name)).toEqual(['Guarda (portão norte)', 'Guarda (ponte)'])
  })

  it('cria as fichas com o sistema, ligadas ao Mundo, sem repetir quem já está no grupo', () => {
    let u = createUniverse('Ostria')
    let g, kaya
    ;[u, g] = insert(u, 'groups', draftGroup('Mesa de sexta'))
    ;[u, kaya] = insert(u, 'entities', draftEntity('personagem', 'Kaya'))
    const system = makeSystem('d20-mod')
    const one = addCharacters(u, g.id, system, 'pj', [{ name: ' Kaya ', player: 'Ana' }, { name: '', player: 'Bia' }, { name: 'Brenn', player: '' }, { name: 'kaya', player: '' }])
    expect(one.added).toEqual(['Kaya', 'Brenn'])
    expect(one.repeated).toEqual(['kaya'])
    expect(one.universe.sheets.map((s) => [s.name, s.player, s.systemId, s.role])).toEqual([
      ['Kaya', 'Ana', system.id, 'pj'],
      ['Brenn', '', system.id, 'pj'],
    ])
    expect(one.universe.sheets[0]!.entityId).toBe(kaya.id)
    expect(one.universe.entities).toHaveLength(2)

    const two = addCharacters(one.universe, g.id, system, 'npc', [{ name: 'Brenn', player: '' }, { name: 'Corvo Velho', player: 'Ana' }])
    expect(two.added).toEqual(['Corvo Velho'])
    expect(two.universe.sheets.at(-1)).toMatchObject({ role: 'npc', player: '' })
  })
})
