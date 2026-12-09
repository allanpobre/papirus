import { describe, expect, it } from 'vitest'
import { addScene, addStory, createUniverse, draftEntity, insert, patch, updateScene } from '../model/universe'
import type { Universe } from '../model/schema'
import { setDismissed, tidyGroups } from './tidy'
import { parKey, similarPairs, textNames } from './tidyNames'

/** Um universo com uma cena de texto. */
function comTexto(texto: string, extra: (u: Universe) => Universe = (u) => u): Universe {
  let u = createUniverse('T')
  u = extra(u)
  const [withStory, story] = addStory(u, 'Livro')
  const [withScene, scene] = addScene(withStory, story.id, 'Cena')
  return updateScene(withScene, scene.id, { text: texto })
}

describe('Organizar › Nomes: o que o texto cita e não tem ficha', () => {
  const texto = 'Naquela noite, Kael olhou o farol. Depois Kael sorriu para Velha Ana. Mais tarde, Velha Ana chamou Kael.'

  it('acha os nomes das cenas sem ficha, os mais citados primeiro, com o tipo sugerido', () => {
    const nomes = textNames(comTexto(texto))
    expect(nomes.map((n) => n.text)).toEqual(expect.arrayContaining(['Kael', 'Velha Ana']))
    expect(nomes[0].text).toBe('Kael')
    expect(nomes[0].count).toBeGreaterThanOrEqual(3)
    expect(nomes[0].guess).toBe('personagem')
  })

  it('quem já tem ficha (ou apelido) e quem a pessoa mandou ignorar não aparece mais', () => {
    const base = comTexto(texto)
    expect(textNames(base).some((n) => n.text === 'Kael')).toBe(true)
    const comFicha = insert(base, 'entities', draftEntity('personagem', 'Kael'))[0]
    expect(textNames(comFicha).some((n) => n.text === 'Kael')).toBe(false)
    const ignorado = { ...base, settings: { ...base.settings, ignoredNames: ['Velha Ana'] } }
    expect(textNames(ignorado).some((n) => n.text === 'Velha Ana')).toBe(false)
  })

  it('palavra que o livro também escreve com minúscula (Então, Depois) vem marcada como comum; nome de verdade, não', () => {
    const livro =
      'Então Kael subiu. Então Kael desceu. Depois Kael riu. Depois Kael cantou. Ele disse então que sim, e depois foi embora; então voltou e depois dormiu, então acordou. Mais tarde, Kael viu Velha Ana.'
    const nomes = textNames(comTexto(livro))
    const por = (t: string) => nomes.find((n) => n.text === t)
    expect(por('Então')?.common).toBe(true)
    expect(por('Depois')?.common).toBe(true)
    expect(por('Kael')?.common).toBeFalsy()
    expect(por('Velha Ana')?.common).toBeFalsy()
  })

  it('a conta guardada vale enquanto nada muda e refaz quando muda', () => {
    const u = comTexto(texto)
    expect(textNames(u)).toBe(textNames(u))
    const outro = insert(u, 'entities', draftEntity('personagem', 'Kael'))[0]
    expect(textNames(outro)).not.toBe(textNames(u))
  })

  it('entra no Para arrumar com o número, e some quando zera', () => {
    const u = comTexto(texto)
    const g = tidyGroups(u).groups.find((x) => x.key === 'nomes')
    expect(g).toMatchObject({ view: 'nomes' })
    expect(g!.count).toBeGreaterThanOrEqual(2)
    const sem = insert(insert(u, 'entities', draftEntity('personagem', 'Kael'))[0], 'entities', draftEntity('personagem', 'Velha Ana'))[0]
    expect(tidyGroups(sem).groups.find((x) => x.key === 'nomes')).toBeUndefined()
  })
})

describe('Organizar › Nomes: fichas com nome parecido', () => {
  function mundo() {
    let u = createUniverse('T')
    const add = (kind: string, name: string, extra: Partial<Universe['entities'][number]> = {}) => {
      const [next, e] = insert(u, 'entities', { ...draftEntity(kind, name), ...extra })
      u = next
      return e.id
    }
    const w1 = add('lugar', 'Waterloom')
    const w2 = add('lugar', 'Waterbloom')
    const lia = add('personagem', 'Lia')
    const lila = add('personagem', 'Lila')
    const pessoa = add('personagem', 'Waterloom Jr')
    return { u, w1, w2, lia, lila, pessoa }
  }

  it('só pares do mesmo tipo e de nomes de 5 letras ou mais', () => {
    const { u } = mundo()
    expect(similarPairs(u).map((p) => [p.a.name, p.b.name])).toEqual([['Waterloom', 'Waterbloom']])
  })

  it('"São diferentes" dispensa o par, nos dois sentidos; dá para ver os dispensados e trazer de volta', () => {
    const { u, w1, w2 } = mundo()
    const off = setDismissed(u, parKey(w2, w1), true)
    expect(similarPairs(off)).toEqual([])
    expect(similarPairs(off, { dismissed: false })).toHaveLength(1)
    expect(similarPairs(setDismissed(off, parKey(w1, w2), false))).toHaveLength(1)
    expect(parKey('a', 'b')).toBe(parKey('b', 'a'))
  })

  it('se um nome já é apelido da outra, não é par', () => {
    const { u, w1 } = mundo()
    const alias = patch(u, 'entities', w1, { aliases: ['Waterbloom'] })
    expect(similarPairs(alias)).toEqual([])
  })

  it('entra no Para arrumar como "par de fichas"', () => {
    const { u } = mundo()
    expect(tidyGroups(u).groups.find((g) => g.key === 'parecidos')).toMatchObject({ count: 1, view: 'nomes', text: '1 par de fichas com nome parecido' })
  })
})
