import { describe, expect, it } from 'vitest'
import type { Universe } from '../model/schema'
import { addScene, addStory, createUniverse, draftEntity, draftRelation, insert, updateScene } from '../model/universe'
import { careTasks, isCareDay, linkedCount } from './care'
import { likelyOwner } from './tidyNames'

function mundo(): Universe {
  let u = createUniverse('Cuidar')
  const [withStory, story] = addStory(u, 'Livro')
  const [withScene, scene] = addScene(withStory, story.id, 'Cena')
  u = updateScene(withScene, scene.id, { text: 'Naquela noite, Kael olhou o farol. Depois Kael sorriu para Velha Ana. Mais tarde, Velha Ana chamou Kael.' })
  u = insert(u, 'entities', draftEntity('personagem', 'Mira'))[0]
  return insert(u, 'entities', draftEntity('personagem', 'Teo'))[0]
}

describe('Cuidar do mundo', () => {
  it('o dia de cuidar é o dia da semana escolhido, e sem escolha não há dia', () => {
    const domingo = new Date('2026-12-20T10:00:00')
    expect(isCareDay(0, domingo)).toBe(true)
    expect(isCareDay(1, domingo)).toBe(false)
    expect(isCareDay(undefined, domingo)).toBe(false)
  })

  it('traz o nome mais citado sem ficha, depois uma ficha solta, no máximo três', () => {
    const tasks = careTasks(mundo())
    expect(tasks.length).toBeLessThanOrEqual(3)
    expect(tasks[0].kind).toBe('nome')
    expect(tasks[0].kind === 'nome' && tasks[0].name.text).toBe('Kael')
    expect(tasks.some((t) => t.kind === 'solta')).toBe(true)
  })

  it('o que foi pulado não volta nesta visita, e o resto vira a próxima coisa', () => {
    const u = mundo()
    const first = careTasks(u)[0]
    const after = careTasks(u, [first.key])
    expect(after.some((t) => t.key === first.key)).toBe(false)
    expect(after.length).toBeGreaterThan(0)
  })

  it('sem nada a cuidar, não há tarefa', () => {
    expect(careTasks(createUniverse('Vazio'))).toEqual([])
  })
})

describe('Cuidar do mundo: mapa, ligações e nomes que já são de alguém', () => {
  it('um lugar que nenhum mapa marca vira uma das três coisas', () => {
    let u = mundo()
    u = insert(u, 'entities', draftEntity('lugar', 'Farol'))[0]
    expect(careTasks(u).some((t) => t.kind === 'mapa')).toBe(false)
    u = { ...u, maps: [{ id: 'm1', name: 'Costa', pins: [] } as unknown as Universe['maps'][number]] }
    const mapa = careTasks(u).find((t) => t.kind === 'mapa')
    expect(mapa?.kind === 'mapa' && mapa.entityName).toBe('Farol')
    // Pulado, não volta na mesma vez.
    expect(careTasks(u, [mapa!.key]).some((t) => t.kind === 'mapa')).toBe(false)
  })

  it('conta as fichas com ligação, dos dois lados', () => {
    const u = mundo()
    expect(linkedCount(u)).toBe(0)
    const [a, b] = u.entities
    expect(linkedCount(insert(u, 'relations', draftRelation(a.id, b.id, 'aliado de'))[0])).toBe(2)
  })

  it('"Leão" é um pedaço de "Leão Covarde"; com dois candidatos, não arrisca', () => {
    let u = insert(createUniverse('Oz'), 'entities', draftEntity('personagem', 'Leão Covarde'))[0]
    expect(likelyOwner(u, 'Leão')?.name).toBe('Leão Covarde')
    expect(likelyOwner(u, 'Leã')).toBeNull()
    u = insert(u, 'entities', draftEntity('personagem', 'Leão Velho'))[0]
    expect(likelyOwner(u, 'Leão')).toBeNull()
  })
})
