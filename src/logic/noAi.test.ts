import { describe, expect, it } from 'vitest'
import type { Universe } from '../model/schema'
import { createUniverse, draftEntity, insert } from '../model/universe'
import { mergeUniverse } from '../share/merge'
import { Library } from '../persistence/repository'
import { memoryStore } from '../persistence/storage'
import { addVersion, keepVersion, replaceWith } from '../persistence/versions'
import { createAU, pullOriginal } from './au'

const com = (u: Universe, settings: Partial<Universe['settings']>): Universe => ({ ...u, settings: { ...u.settings, ...settings } })

describe('a trava “nunca usa IA” não some calada', () => {
  const u = createUniverse('Ostria')

  it('numa junção, ligar de um lado vale mesmo se o outro mudou outro ajuste', () => {
    const meta = com(u, { dailyWordGoal: 300 })
    const travado = com(u, { noAi: true })
    for (const [mine, theirs] of [[meta, travado], [travado, meta]]) expect(mergeUniverse(u, mine!, theirs!, 'Bia').universe.settings.noAi).toBe(true)
    expect(mergeUniverse(u, meta, travado, 'Bia').universe.settings.dailyWordGoal).toBe(300)
  })

  it('desligar de propósito vale; o app antigo, que perde o campo, não desliga', () => {
    const travado = com(u, { noAi: true })
    const mexi = com(travado, { dailyWordGoal: 300 })
    expect(mergeUniverse(travado, mexi, com(travado, { noAi: false }), 'Bia').universe.settings.noAi).toBe(false)
    expect(mergeUniverse(travado, mexi, com(travado, { noAi: undefined, dailyWordGoal: 200 }), 'Bia').universe.settings.noAi).toBe(true)
  })

  it('marcar e desmarcar de um lado não vence quem travou do outro', () => {
    expect(mergeUniverse(u, com(u, { noAi: false }), com(u, { noAi: true }), 'Ana').universe.settings.noAi).toBe(true)
    expect(mergeUniverse(u, com(u, { noAi: true }), com(u, { noAi: false }), 'Bia').universe.settings.noAi).toBe(true)
  })

  it('voltar a uma versão de antes, ou trazer um backup, mantém a trava', async () => {
    const lib = new Library(memoryStore())
    const travado = com(u, { noAi: true })
    await lib.repository(u.id).save(travado)
    await lib.touch(travado)
    const antiga = await addVersion(lib, u.id, { ...u, description: 'antes' }, 'nuvem')
    await keepVersion(lib, u.id, antiga.id)
    expect(await lib.repository(u.id).load()).toMatchObject({ description: 'antes', settings: { noAi: true } })
    await replaceWith(lib, u.id, { ...u, description: 'backup' })
    expect(await lib.repository(u.id).load()).toMatchObject({ description: 'backup', settings: { noAi: true } })
  })

  it('o AU nasce com a trava do original e a recebe com as novidades', () => {
    const dono = { id: 'dono', email: 'ana@exemplo.com' }
    const [mundo] = insert(u, 'entities', draftEntity('personagem', 'Kael'))
    expect(createAU(com(mundo, { noAi: true }), dono).settings.noAi).toBe(true)
    const au = createAU(mundo, dono)
    expect(au.settings.noAi).toBeUndefined()
    expect(pullOriginal(au, com(mundo, { noAi: true })).universe.settings.noAi).toBe(true)
    // Quem reabriu a IA no AU, de propósito, não é travado de novo a cada puxada.
    expect(pullOriginal(com(au, { noAi: false }), com(mundo, { noAi: true })).universe.settings.noAi).toBe(false)
  })
})
