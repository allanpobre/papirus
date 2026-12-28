import { describe, expect, it } from 'vitest'
import type { Universe } from '../model/schema'
import { byId, createUniverse, draftGroup, insert, patch } from '../model/universe'
import { addMonsters, draftMonster } from '../rpg/bestiary'
import { defineTurns, startFight } from '../rpg/fight'
import { beginSession } from '../rpg/sessionLife'
import { draftSheet } from '../rpg/sheets'
import { makeSystem } from '../rpg/systems'
import { readTableStep } from './server'
import { codexSnapshot } from './snapshot'

function luta() {
  let u: Universe = createUniverse('Ostria')
  let system, g, wolf, id
  ;[u, system] = insert(u, 'systems', makeSystem('d20-5e'))
  ;[u, g] = insert(u, 'groups', { ...draftGroup('Mesa', system.id), fightView: 'grade', initiativeMode: 'pipoca' })
  ;[u] = insert(u, 'sheets', draftSheet('Brisa', system, { groupId: g.id, player: 'Ana' }))
  ;[u, wolf] = insert(u, 'monsters', draftMonster('Lobo'))
  ;[u, id] = beginSession(u, g.id, null)
  u = addMonsters(startFight(u, id, system), id, wolf.id, 2, system)
  const brisa = byId(u, 'sessions', id)!.initiative.find((e) => e.name === 'Brisa')!.id
  return { antes: u, u: defineTurns(u, id, new Date(), brisa), g: g.id }
}

describe('o tabuleiro no celular dos jogadores', () => {
  it('só vai depois de definidos os turnos, e só para quem luta na grade', () => {
    const { antes, u, g } = luta()
    expect(codexSnapshot(antes, g).combat).toBeNull()
    expect(codexSnapshot(u, g).combat?.board?.pieces).toHaveLength(3)
    expect(codexSnapshot(patch(u, 'groups', g, { fightView: 'rostos' }), g).combat?.board).toBeUndefined()
  })

  it('leva onde está cada um, mas não a vida, a Defesa nem quanto o inimigo anda', () => {
    const { u, g } = luta()
    const combat = codexSnapshot(u, g).combat!
    const lobo = combat.board!.pieces.find((p) => p.id === combat.order.find((e) => !e.pc)!.id)!
    expect(Object.keys(lobo).filter((k) => !['id', 'x', 'y', 'size', 'color'].includes(k))).toEqual([])
    expect(combat.board!.pieces.find((p) => p.id === combat.order.find((e) => e.pc)!.id)!.left).toBe(6)
    expect(byId(u, 'groups', g)?.fightView).toBe('grade')
  })

  it('um passo malformado é ignorado', () => {
    expect(readTableStep({ id: 'a', who: 'Brisa', x: 2, y: 3 })).toEqual({ id: 'a', who: 'Brisa', x: 2, y: 3 })
    for (const p of [null, 'x', {}, { id: 'a', who: 'Brisa', x: 'dois', y: 3 }, { id: 'a', who: '', x: 1, y: 1 }]) expect(readTableStep(p)).toBeNull()
  })
})
