import { describe, expect, it } from 'vitest'
import { addScene, createUniverse, draftSeed, insert, patch } from '../model/universe'
import { endPath, endSummary, isLoose, sceneOptions, scenesAhead } from './looseEnds'

function livro() {
  let u = createUniverse('Teste')
  const ids: string[] = []
  for (let i = 0; i < 4; i++) {
    const [next, scene] = addScene(u, u.stories[0]?.id ?? null)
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

  it('só pode voltar numa cena depois do último ponto; a volta já marcada não conta', () => {
    const { u, ids } = livro()
    const [com, s] = insert(u, 'seeds', { ...draftSeed('A chave'), setupSceneId: ids[1], payoffSceneId: ids[2] })
    expect(scenesAhead(com, s).map((x) => x.id)).toEqual([ids[2], ids[3]])
    expect(scenesAhead(com, { ...s, setupSceneId: null })).toHaveLength(4)
    expect(sceneOptions(com)[2].label).toMatch(/^3\. /)
  })
})
