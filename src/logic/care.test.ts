import { describe, expect, it } from 'vitest'
import type { Universe } from '../model/schema'
import { addScene, addStory, createUniverse, draftEntity, insert, updateScene } from '../model/universe'
import { careTasks, isCareDay } from './care'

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
