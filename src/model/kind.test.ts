import { describe, expect, it } from 'vitest'
import { createUniverse, draftSeed, insert } from './universe'
import { universeSchema } from './schema'
import { applyTemplate } from './templates'
import { CAMPAIGN_HIDDEN, firstView, hiddenViewsFor, menuToSave, universeKind, worldLevel } from './kind'

describe('setores: escrita ou campanha', () => {
  it('campanha nova é campanha, abre na mesa e esconde a parte do livro', () => {
    const u = applyTemplate(createUniverse('Arton'), 'rpg', { system: 't20' })
    expect(universeKind(u)).toBe('campanha')
    expect(firstView(u)).toBe('rpg')
    expect(hiddenViewsFor(u, {})).toEqual(CAMPAIGN_HIDDEN)
  })

  it('livro sem mesa esconde o RPG; o que a pessoa escolheu vale para o tipo', () => {
    const u = applyTemplate(createUniverse('Livro'), 'fantasia')
    expect(universeKind(u)).toBe('escrita')
    expect(firstView(u)).toBe('inicio')
    expect(hiddenViewsFor(u, {})).toContain('rpg')
    expect(hiddenViewsFor(u, { escrita: [] })).toEqual([])
    // O "Só RPG" de antes dos setores não esconde o livro de quem escreve.
    expect(hiddenViewsFor(u, {}, ['organizar', 'conhecimento', 'livro'])).toEqual(['rpg'])
  })

  it('menus de antes da Visão: quem escreve volta a ver a História (é a porta das Cenas); a campanha continua sem ela', () => {
    const livro = applyTemplate(createUniverse('Livro'), 'fantasia')
    expect(hiddenViewsFor(livro, { escrita: ['tramas', 'organizar', 'inbox'] })).toEqual(['inbox'])
    const mesa = applyTemplate(createUniverse('Arton'), 'rpg')
    expect(hiddenViewsFor(mesa, { campanha: [...CAMPAIGN_HIDDEN, 'tramas'] })).toEqual([...CAMPAIGN_HIDDEN, 'historia', 'tramas'])
    // No Simples: o livro fica com a História (Visão e Cenas); na campanha ela é só das pistas, e sai inteira.
    const simples = (u: typeof livro) => ({ ...u, settings: { ...u.settings, worldLevel: 'simples' as const } })
    expect(hiddenViewsFor(simples(livro), {})).not.toContain('historia')
    expect(hiddenViewsFor(simples(mesa), {})).toContain('historia')
  })

  it('mexer na lista de áreas guarda só a escolha da pessoa, não o que o Simples esconde', () => {
    const mesa = applyTemplate(createUniverse('Arton'), 'rpg')
    const simples = { ...mesa, settings: { ...mesa.settings, worldLevel: 'simples' as const } }
    const agora = hiddenViewsFor(simples, {})
    // Ligar o Escrever numa campanha simples: a História aparece, com a Visão e as Cenas.
    const guardado = menuToSave(simples, {}, [], agora.filter((v) => v !== 'escrever'), agora)
    expect(guardado).toEqual(['organizar', 'livro', 'conhecimento'])
    expect(hiddenViewsFor(simples, { campanha: guardado })).not.toContain('historia')
    expect(hiddenViewsFor(simples, { campanha: guardado })).not.toContain('organizar')
    // Mostrar a História de quem a tinha escondido traz as pistas junto.
    const antes = { campanha: [...CAMPAIGN_HIDDEN, 'tramas' as const] }
    const escondido = hiddenViewsFor(mesa, antes)
    expect(menuToSave(mesa, antes, [], escondido.filter((v) => v !== 'historia'), escondido)).toEqual(CAMPAIGN_HIDDEN)
  })

  it('o tipo escolhido em Ajustes manda', () => {
    const u = applyTemplate(createUniverse('Arton'), 'rpg')
    expect(universeKind({ ...u, settings: { ...u.settings, kind: 'escrita' } })).toBe('escrita')
  })

  it('Simples ou Completo vale para qualquer universo; o Simples esconde também a Trama', () => {
    const u = applyTemplate(createUniverse('Livro'), 'fantasia')
    expect(worldLevel(u)).toBe('completo')
    const simple = { ...u, settings: { ...u.settings, worldLevel: 'simples' as const } }
    expect(hiddenViewsFor(simple, {})).toEqual(expect.arrayContaining(['tramas', 'conhecimento']))
    expect(hiddenViewsFor(u, {})).not.toContain('tramas')
  })

  it('no Simples, cada parte da História chega quando há algo anotado; na campanha, a História continua fora', () => {
    const u = createUniverse('Livro')
    const simple = { ...u, settings: { ...u.settings, worldLevel: 'simples' as const } }
    const comPonta = insert(simple, 'seeds', draftSeed('A carta sem dono'))[0]
    expect(hiddenViewsFor(comPonta, {})).not.toContain('tramas')
    expect(hiddenViewsFor(comPonta, {})).toContain('conhecimento')
    // Quem escondeu a História no menu continua sem ela.
    expect(hiddenViewsFor(comPonta, { escrita: ['historia', 'tramas'] })).toEqual(expect.arrayContaining(['historia', 'tramas']))
    const mesa = { ...comPonta, settings: { ...comPonta.settings, kind: 'campanha' as const } }
    expect(hiddenViewsFor(mesa, {})).toEqual(expect.arrayContaining(['historia', 'tramas']))
  })

  it('o Simples esconde o Organizar, a não ser que ele seja pedido (muita ficha só com o nome)', () => {
    const u = applyTemplate(createUniverse('Livro'), 'fantasia')
    const simple = { ...u, settings: { ...u.settings, worldLevel: 'simples' as const } }
    expect(hiddenViewsFor(simple, {})).toEqual(expect.arrayContaining(['arrumar', 'completar', 'nomes', 'trazer']))
    const com = hiddenViewsFor(simple, {}, [], { organize: true })
    for (const v of ['arrumar', 'completar', 'nomes', 'trazer'] as const) expect(com).not.toContain(v)
    // O resto do Simples continua escondido.
    expect(com).toEqual(expect.arrayContaining(['tramas', 'conhecimento']))
  })

  it('um universo criado como "mundo" (tipo que durou pouco) abre como escrita', () => {
    const u = createUniverse('Terras')
    const parsed = universeSchema.parse({ ...u, settings: { ...u.settings, kind: 'mundo', worldLevel: 'simples' } })
    expect(parsed.settings.kind).toBeUndefined()
    expect(universeKind(parsed)).toBe('escrita')
    expect(worldLevel(parsed)).toBe('simples')
  })
})
