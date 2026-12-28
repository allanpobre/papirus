import { describe, expect, it } from 'vitest'
import { addScene, addStory, createUniverse, draftSeed, insert, patch } from '../model/universe'
import { promiseLines, storyMap } from './map'
import { endPath, endSummary, isLoose, sceneOptions, scenesAhead } from './looseEnds'

function livro() {
  let [u] = addStory(createUniverse('Teste'), 'Livro I')
  const ids: string[] = []
  for (let i = 0; i < 4; i++) {
    const [next, scene] = addScene(u, u.stories[0].id)
    u = next
    ids.push(scene.id)
  }
  return { u, ids }
}

describe('pontas soltas', () => {
  it('o caminho segue a ordem do livro; a pista sem cena fica no fim', () => {
    const { u, ids } = livro()
    const [com, s] = insert(u, 'seeds', {
      ...draftSeed('Quem apagou o farol?', 'misterio'),
      setupSceneId: ids[0],
      clues: [{ id: 'a', text: 'sem cena', sceneId: null }, { id: 'b', text: 'a sombra', sceneId: ids[1] }],
      payoffSceneId: ids[3],
    })
    expect(endPath(com, s).map((x) => x.key)).toEqual(['comeca', 'b', 'fim', 'a'])
    expect(endPath(com, s)[2].kind).toBe('volta')
    expect(endPath(com, { ...s, status: 'resolvida' })[2].kind).toBe('amarra')
  })

  it('diz desde quando está solta, onde volta e onde foi amarrada', () => {
    const { u, ids } = livro()
    const [com, s] = insert(u, 'seeds', { ...draftSeed('A chave'), setupSceneId: ids[1] })
    expect(endSummary(com, s)).toBe('Solta desde a cena 2')
    expect(endSummary(com, { ...s, payoffSceneId: ids[3] })).toBe('Solta desde a cena 2, volta na cena 4')
    expect(endSummary(com, { ...s, payoffSceneId: ids[3], status: 'resolvida' })).toBe('Amarrada na cena 4')
    expect(endSummary(com, { ...s, setupSceneId: null })).toBe('Ainda não está em cena nenhuma')
    expect(endSummary(com, { ...s, status: 'abandonada' })).toBe('Deixada em aberto')
    expect([isLoose(s), isLoose(patch(com, 'seeds', s.id, { status: 'abandonada' }).seeds[0])]).toEqual([true, false])
  })

  it('entre dois livros, diz o livro de cada cena e não conta como parada', () => {
    const { u, ids } = livro()
    const [dois, outro] = addStory(u, 'Livro II')
    const [cheio, volta] = addScene({ ...dois, scenes: dois.scenes.map((x) => ({ ...x, text: 'uma frase com palavras' })) }, outro.id)
    const [com, s] = insert(cheio, 'seeds', { ...draftSeed('A chave'), setupSceneId: ids[0], payoffSceneId: volta.id })
    expect(endSummary(com, s)).toBe('Solta desde a cena 1 de “Livro I”, volta na cena 1 de “Livro II”')
    const map = storyMap(com, u.stories[0].id, 'livre')
    expect(promiseLines(com, map)[0].stalled).toBe(false)
    expect(promiseLines(patch(com, 'seeds', s.id, { payoffSceneId: null }), map)[0].stalled).toBe(true)
  })

  it('só pode voltar numa cena depois do último ponto; a volta já marcada não conta', () => {
    const { u, ids } = livro()
    const [com, s] = insert(u, 'seeds', { ...draftSeed('A chave'), setupSceneId: ids[1], payoffSceneId: ids[2] })
    expect(scenesAhead(com, s).map((x) => x.id)).toEqual([ids[2], ids[3]])
    expect(scenesAhead(com, { ...s, setupSceneId: null })).toHaveLength(4)
    expect(sceneOptions(com)[2].label).toMatch(/^3\. /)
  })
})
