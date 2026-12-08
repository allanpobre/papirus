import { describe, expect, it } from 'vitest'
import { ostriaUniverse } from '../model/sampleOstria'
import { addScene, createUniverse, draftEntity, insert } from '../model/universe'
import { storedFile } from '../model/stored'
import { applyWorldJson, exportWorldJson, kindOf, readWorldJson, worldJsonPrompt } from './worldJson'

const roundTrip = (data: unknown) => JSON.parse(JSON.stringify(data))

describe('o mundo em JSON', () => {
  it('baixar e trazer num universo vazio dá o mesmo mundo: fichas, ligações, "fica em" e linha do tempo', () => {
    const o = ostriaUniverse()
    const plan = readWorldJson(roundTrip(exportWorldJson(o)))!
    expect(plan).not.toBeNull()
    const { universe: u, report } = applyWorldJson(createUniverse('Novo'), plan)
    expect(report.created).toBe(o.entities.length)
    expect(u.entities.map((e) => e.name).sort()).toEqual(o.entities.map((e) => e.name).sort())
    expect(report.relations).toBe(o.relations.length)
    expect(report.events).toBe(o.events.length)
    expect(report.unknown).toEqual([])
    // "Fica em", segredos, tipos e campos chegam iguais.
    const nameOf = (x: typeof o, id: string | null) => x.entities.find((e) => e.id === id)?.name ?? null
    for (const e of o.entities) {
      const back = u.entities.find((x) => x.name === e.name)!
      expect(back.kind).toBe(e.kind)
      expect(back.canon === 'secreto').toBe(e.canon === 'secreto')
      expect(nameOf(u, back.parentId)).toBe(nameOf(o, e.parentId))
      expect(back.fields.filter((f) => f.value.trim()).map((f) => [f.key, f.value])).toEqual(e.fields.filter((f) => f.value.trim()).map((f) => [f.key, f.value]))
    }
    const rel = (x: typeof o) => x.relations.map((r) => `${nameOf(x, r.fromId)}|${r.type}|${nameOf(x, r.toId)}|${r.canon}`).sort()
    expect(rel(u)).toEqual(rel(o))
  })

  it('trazer de volta no mesmo universo não repete nada', () => {
    const o = ostriaUniverse()
    const { universe, report } = applyWorldJson(o, readWorldJson(roundTrip(exportWorldJson(o)))!)
    expect(report).toEqual({ created: 0, enriched: 0, same: o.entities.length, relations: 0, events: 0, unknown: [] })
    expect(universe.entities).toHaveLength(o.entities.length)
    expect(universe.relations).toHaveLength(o.relations.length)
  })

  it('o que já existe só ganha o que falta: texto escrito nunca é trocado', () => {
    let u = createUniverse('T')
    ;[u] = insert(u, 'entities', { ...draftEntity('personagem', 'Mira'), summary: 'Escrito por mim.', fields: [{ key: 'Idade', value: '' }] })
    const plan = readWorldJson({ fichas: [{ nome: 'mira', tipo: 'personagem', resumo: 'Da IA.', descricao: 'Nova descrição.', apelidos: ['A Faroleira'], campos: { Idade: '19', Olhos: 'cinza' } }] })!
    const { universe, report } = applyWorldJson(u, plan)
    expect(report.enriched).toBe(1)
    const mira = universe.entities[0]
    expect(mira.summary).toBe('Escrito por mim.')
    expect(mira.description).toBe('Nova descrição.')
    expect(mira.aliases).toEqual(['A Faroleira'])
    expect(mira.fields.map((f) => [f.key, f.value])).toEqual([
      ['Idade', '19'],
      ['Olhos', 'cinza'],
    ])
    // O apelido novo também serve para achar a ficha.
    const again = applyWorldJson(universe, readWorldJson({ ligacoes: [{ de: 'A Faroleira', para: 'Mira', tipo: 'é' }] })!)
    expect(again.report.relations).toBe(0)
  })

  it('aceita o que uma IA costuma escrever (em inglês, anos em texto) e avisa dos nomes que não existem', () => {
    const plan = readWorldJson({
      entities: [
        { name: 'Arin', type: 'Character', role: 'antagonist', description: 'Um mago.', fields: [{ key: 'Age', value: 40 }] },
        { name: 'Torre Negra', kind: 'Location', parent: 'Vale' },
        { name: 'Vale', type: 'Região' },
        { name: 'Navio Fantasma', type: 'Navio' },
      ],
      relations: [
        { from: 'Arin', to: 'Torre Negra', type: 'mora em', since: '1200' },
        { from: 'Arin', to: 'Ninguém', type: 'odeia' },
      ],
      events: [
        { title: 'A queda', year: '1250 d.R.', characters: ['Arin', 'Fulano'], place: 'Vale', causes: ['A chegada'] },
        { title: 'A chegada', year: -3 },
        { title: 'Sem ano' },
      ],
    })!
    const { universe: u, report } = applyWorldJson(createUniverse('T'), plan)
    expect(report).toMatchObject({ created: 4, relations: 1, events: 2 })
    expect(report.unknown.sort()).toEqual(['Fulano', 'Ninguém'])
    const arin = u.entities.find((e) => e.name === 'Arin')!
    expect([arin.kind, arin.role, arin.fields[0].value]).toEqual(['personagem', 'antagonista', '40'])
    expect(u.entities.find((e) => e.name === 'Torre Negra')!.kind).toBe('lugar')
    expect(u.entities.find((e) => e.name === 'Navio Fantasma')!.kind).toBe('Navio')
    expect(u.entities.find((e) => e.name === 'Torre Negra')!.parentId).toBe(u.entities.find((e) => e.name === 'Vale')!.id)
    const r = u.relations[0]
    expect([r.type, r.scope.kind, r.scope.fromYear]).toEqual(['mora em', 'periodo', 1200])
    const queda = u.events.find((e) => e.title === 'A queda')!
    expect(queda.year).toBe(1250)
    expect(queda.causes).toEqual([u.events.find((e) => e.title === 'A chegada')!.id])
  })

  it('um backup do Papirus traz o mundo dele; o que não é mundo fica para os outros formatos', () => {
    const o = ostriaUniverse()
    const plan = readWorldJson(roundTrip(storedFile(o)))!
    expect(plan.fromBackup).toBe(true)
    expect(plan.fichas).toHaveLength(o.entities.length)
    expect(readWorldJson([{ name: 'x' }])).toBeNull()
    expect(readWorldJson({ data: [{ name: 'Kanka' }] })).toBeNull()
    expect(readWorldJson(roundTrip(storedFile(addScene(createUniverse('Vazio'), null)[0])))).toBeNull()
  })

  it('tipos: pelo id, pelo nome, por palavras, um tipo próprio já usado ou o texto como veio', () => {
    let u = createUniverse('T')
    ;[u] = insert(u, 'entities', draftEntity('Nave', 'X'))
    expect(kindOf('Facção', u)).toBe('faccao')
    expect(kindOf('Sistema de magia', u)).toBe('magia')
    expect(kindOf('nave', u)).toBe('Nave')
    expect(kindOf('creature', u)).toBe('especie')
    expect(kindOf('Profecia', u)).toBe('documento')
    expect(kindOf('Bolo', u)).toBe('Bolo')
  })

  it('o pedido para a IA traz o formato e os nomes que já existem, sem os segredos', () => {
    const o = ostriaUniverse()
    const text = worldJsonPrompt(o)
    expect(text).toContain('"formato": "papirus-mundo"')
    const secret = o.entities.find((e) => e.canon === 'secreto')
    const open = o.entities.find((e) => e.canon !== 'secreto')!
    expect(text).toContain(open.name)
    const listed = text.split('sem repetir): ')[1].replace(/\.$/, '').split(', ')
    expect(listed).toContain(open.name)
    if (secret) expect(listed).not.toContain(secret.name)
  })
})
