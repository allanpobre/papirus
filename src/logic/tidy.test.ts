import { describe, expect, it } from 'vitest'
import { createUniverse, draftEntity, draftRelation, insert, patch } from '../model/universe'
import type { Universe } from '../model/schema'
import { MANY_BARE, bareCount, completeQueue, fichaKey, grupoKey, isBare, isDismissed, markEditorial, organizeShown, queueCounts, setDismissed, tidyGroups } from './tidy'

/** Um mundo pequeno: dois só com o nome (um muito citado), um sem resumo, um com resumo, um pronto e um "ainda não decidi". */
function mundo() {
  let u = createUniverse('Teste')
  const add = (kind: string, name: string, extra: Partial<Universe['entities'][number]> = {}) => {
    const [next, e] = insert(u, 'entities', { ...draftEntity(kind, name), ...extra })
    u = next
    return e.id
  }
  const malkai = add('personagem', 'Malkai')
  const figurante = add('personagem', 'Casca Fria')
  const crow = add('personagem', 'Crow', { description: 'Um corvo.' })
  const rafet = add('personagem', 'Rafet', { summary: 'Inimiga de gelo.' })
  const lap = add('lugar', 'LAP', { summary: 'Laboratório.', editorial: 'definido' })
  const duvida = add('conceito', 'Camada', { editorial: 'nao-decidido' })
  const link = (from: string, to: string) => {
    u = insert(u, 'relations', draftRelation(from, to, 'aliado de'))[0]
  }
  link(malkai, rafet)
  link(malkai, crow)
  link(malkai, figurante)
  return { u, malkai, figurante, crow, rafet, lap, duvida }
}

describe('o Organizar: a fila do Completar', () => {
  it('só entram fichas em Rascunho; a ordem é só com o nome, sem resumo, com resumo, e as mais citadas antes', () => {
    const m = mundo()
    const q = completeQueue(m.u)
    expect(q.map((i) => i.entity.name)).toEqual(['Malkai', 'Casca Fria', 'Crow', 'Rafet'])
    expect(q.map((i) => i.tier)).toEqual(['nome', 'nome', 'resumo', 'rascunho'])
    // Malkai tem 3 ligações; Casca Fria, 1.
    expect(q[0].weight).toBeGreaterThan(q[1].weight)
    expect(isBare(m.u.entities.find((e) => e.id === m.crow)!)).toBe(false)
  })
  it('"Pronta" e "Ainda não decidi" não entram; marcar tira da fila e voltar a Rascunho traz de volta', () => {
    const m = mundo()
    expect(completeQueue(m.u).some((i) => i.entity.id === m.lap || i.entity.id === m.duvida)).toBe(false)
    const done = markEditorial(m.u, m.malkai, 'definido')
    expect(completeQueue(done).map((i) => i.entity.name)).toEqual(['Casca Fria', 'Crow', 'Rafet'])
    expect(completeQueue(markEditorial(done, m.malkai, 'rascunho')).map((i) => i.entity.name)[0]).toBe('Malkai')
  })
  it('"Está bom assim" tira a ficha da fila sem mudar o "Quão pronta" e dá para desfazer', () => {
    const m = mundo()
    const off = setDismissed(m.u, fichaKey(m.figurante), true)
    expect(completeQueue(off).map((i) => i.entity.name)).toEqual(['Malkai', 'Crow', 'Rafet'])
    expect(off.entities.find((e) => e.id === m.figurante)!.editorial).toBe('rascunho')
    expect(isDismissed(off, fichaKey(m.figurante))).toBe(true)
    const back = setDismissed(off, fichaKey(m.figurante), false)
    expect(completeQueue(back)).toHaveLength(4)
    // Sem nenhuma dispensa, o campo some do universo.
    expect(back.settings.tidyDismissed).toBeUndefined()
  })
  it('as puladas vão para o fim, na mesma ordem (é assim que se retoma de onde parou)', () => {
    const m = mundo()
    const q = completeQueue(m.u, { skipped: [m.malkai, m.crow] })
    expect(q.map((i) => i.entity.name)).toEqual(['Casca Fria', 'Rafet', 'Malkai', 'Crow'])
  })
})

describe('o Organizar: o Para arrumar', () => {
  it('conta as fichas por grau sem repetir: o resumo que falta só vale para as já prontas', () => {
    const m = mundo()
    expect(queueCounts(m.u)).toEqual({ nome: 2, resumo: 1, rascunho: 1 })
    const { groups } = tidyGroups(m.u)
    const byKey = Object.fromEntries(groups.map((g) => [g.key, g.count]))
    expect(byKey.nome).toBe(2)
    expect(byKey.rascunho).toBe(2)
    // O LAP está pronto e tem resumo; "Camada" é "ainda não decidi": nenhum cobra resumo.
    expect(byKey.resumo).toBeUndefined()
    const semResumo = patch(m.u, 'entities', m.lap, { summary: '' })
    expect(tidyGroups(semResumo).groups.find((g) => g.key === 'resumo')).toMatchObject({ count: 1, view: 'fichas', id: m.lap })
    // Os dois primeiros avisos levam ao Completar.
    expect(groups.filter((g) => g.view === 'completar').map((g) => g.key)).toEqual(['nome', 'rascunho'])
  })
  it('esconder um aviso o separa dos outros e dá para trazer de volta', () => {
    const m = mundo()
    const hide = setDismissed(m.u, grupoKey('nome'), true)
    const { groups, hidden } = tidyGroups(hide)
    expect(groups.some((g) => g.key === 'nome')).toBe(false)
    expect(hidden.map((g) => g.key)).toEqual(['nome'])
    expect(tidyGroups(setDismissed(hide, grupoKey('nome'), false)).hidden).toEqual([])
  })
  it('um mundo sem nada para arrumar não tem aviso', () => {
    let u = createUniverse('Vazio')
    u = insert(u, 'entities', { ...draftEntity('personagem', 'Ana'), summary: 'Uma.', editorial: 'definido' })[0]
    expect(tidyGroups(u).groups.filter((g) => g.view === 'completar')).toEqual([])
  })
})

describe('o Organizar no Simples: só aparece com muita ficha só com o nome', () => {
  const comNomes = (n: number, simples: boolean) => {
    let u = createUniverse('Simples')
    for (let i = 0; i < n; i++) u = insert(u, 'entities', draftEntity('personagem', `Nome ${i}`))[0]
    return simples ? { ...u, settings: { ...u.settings, worldLevel: 'simples' as const } } : u
  }

  it('no Completo aparece sempre', () => {
    expect(organizeShown(comNomes(0, false))).toBe(true)
  })

  it('no Simples, só a partir de MANY_BARE fichas só com o nome', () => {
    expect(organizeShown(comNomes(MANY_BARE - 1, true))).toBe(false)
    expect(organizeShown(comNomes(MANY_BARE, true))).toBe(true)
  })

  it('as fichas que a pessoa dispensou não contam', () => {
    let u = comNomes(MANY_BARE, true)
    expect(bareCount(u)).toBe(MANY_BARE)
    u = setDismissed(u, fichaKey(u.entities[0].id), true)
    expect(bareCount(u)).toBe(MANY_BARE - 1)
    expect(organizeShown(u)).toBe(false)
  })
})
