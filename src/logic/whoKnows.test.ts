import { beforeAll, describe, expect, it } from 'vitest'
import { sampleUniverse } from '../model/sample'
import { ostriaUniverse } from '../model/sampleOstria'
import type { Universe } from '../model/schema'
import { draftFact, draftKnowledge, insert, manuscriptOrder, remove } from '../model/universe'
import { factSentence } from './codex'
import { divergences, knowerLines, peopleToAsk, readerLine, secretMatches, secretsAt, sceneSayer, someNames } from './whoKnows'

let oz: Universe
beforeAll(async () => {
  oz = await sampleUniverse()
})
const cena = (u: Universe, n: number) => manuscriptOrder(u)[n - 1]
const segredo = (u: Universe, n: number | null, texto: string) => secretsAt(u, n === null ? null : cena(u, n).id).find((v) => factSentence(u, v.fact).includes(texto))!

describe('quem sabe o quê num ponto da história', () => {
  it('antes da cena, ficam sabendo depois; a partir dela, já sabem', () => {
    const say = sceneSayer(oz, cena(oz, 1).storyId)
    const antes = segredo(oz, 11, 'farsante')
    expect(antes.now).toHaveLength(0)
    expect(knowerLines(antes, say).join(' ')).toMatch(/e mais 2 ficam sabendo na cena 15\.$/)
    expect(readerLine(antes, say)).toBe('O leitor só descobre na cena 15.')
    const depois = segredo(oz, 15, 'farsante')
    expect(depois.now).toHaveLength(4)
    expect(knowerLines(depois, say).join(' ')).toMatch(/e mais 2 sabem desde a cena 15\.$/)
    expect(readerLine(depois, say)).toBe('O leitor sabe desde a cena 15.')
    expect(readerLine(depois, say, true)).toBe('O leitor soube na mesma cena.')
  })
  it('de outro livro, a cena leva o nome do livro', () => {
    const outro = oz.stories.at(-1)!.id
    expect(readerLine(segredo(oz, null, 'farsante'), sceneSayer(oz, outro))).toBe('O leitor sabe desde a cena 15 de “O Mágico de Oz”.')
  })
  it('quem suspeita e depois sabe muda na hora certa, e quem esqueceu não conta como sabendo', () => {
    let u = oz
    const ana = u.entities.find((e) => e.kind === 'personagem')!
    const [com, f] = insert(u, 'facts', draftFact({ value: 'A ponte está quebrada' }))
    u = com
    for (const [state, n] of [['suspeita', 2], ['sabe', 5], ['esqueceu', 9]] as const) u = insert(u, 'knowledge', { ...draftKnowledge(ana.id, f.id), state, sinceSceneId: cena(u, n).id })[0]
    const em = (n: number) => segredo(u, n, 'ponte')
    expect([1, 2, 5, 9].map((n) => em(n).now[0]?.state)).toEqual([undefined, 'suspeita', 'sabe', 'esqueceu'])
    expect(em(2).later.map((k) => k.state)).toEqual(['sabe'])
    const say = sceneSayer(u, cena(u, 1).storyId)
    expect(knowerLines(em(2), say)).toEqual([`${ana.name} suspeita desde a cena 2.`, `${ana.name} fica sabendo na cena 5.`])
    // Sem cena de origem, fica no fim da lista e o leitor não descobre.
    expect(secretsAt(u, null).at(-1)!.fact.id).toBe(f.id)
    expect(readerLine(em(9), say)).toBe('O leitor ainda não descobre em cena nenhuma.')
    // A cena sumiu: vale desde sempre, sem quebrar.
    expect(secretsAt(remove(u, 'scenes', cena(u, 9).id), null).find((v) => v.fact.id === f.id)!.now).toHaveLength(1)
  })
  it('num livro ainda sem cenas, vale o que veio antes dele, e não o que vem depois', () => {
    const [um, dois] = oz.stories
    const semDois = { ...oz, scenes: oz.scenes.filter((s) => s.storyId !== dois.id) }
    const sabe = (u: Universe, book: string) => secretsAt(u, null, book).filter((v) => v.readerKnows).length
    expect(sabe(semDois, dois.id)).toBe(sabe(semDois, um.id))
    expect(sabe({ ...oz, scenes: oz.scenes.filter((s) => s.storyId !== um.id) }, um.id)).toBe(0)
  })
  it('a cena de onde o fato veio sumiu: ele fica, e o leitor não descobre', () => {
    const semCenas = secretsAt({ ...oz, scenes: [] }, null)
    expect(semCenas).toHaveLength(oz.facts.length)
    expect(semCenas.some((v) => v.scene || v.readerKnows)).toBe(false)
  })
  it('o fim do livro escolhido não conta o que vem nos seguintes', () => {
    const [um, , tres] = oz.stories
    const noFim = (book: string) => secretsAt(oz, null, book).filter((v) => v.readerKnows).length
    expect(noFim(um.id)).toBeLessThan(noFim(tres.id))
  })
})

describe('a busca', () => {
  it('acha pela frase e por quem sabe, sem acento', () => {
    const v = segredo(oz, null, 'farsante')
    expect(secretMatches(oz, v, 'FARSANTE')).toBe(true)
    expect(secretMatches(oz, v, 'dorothy')).toBe(true)
    expect(secretMatches(oz, v, 'dragão')).toBe(false)
  })
  it('sem digitar, só quem tem algo marcado; digitando, qualquer ficha', () => {
    expect(peopleToAsk(oz, '').every((e) => oz.knowledge.some((k) => k.holderId === e.id))).toBe(true)
    expect(peopleToAsk(oz, 'tia em').map((e) => e.name)).toContain('Tia Em')
  })
  it('nomes: três por extenso, depois "e mais"', () => {
    expect(someNames(['A'])).toBe('A')
    expect(someNames(['A', 'B', 'C'])).toBe('A, B e C')
    expect(someNames(['A', 'B', 'C', 'D'])).toBe('A, B e mais 2')
  })
})

it('versões que divergem: só quando dizem coisas diferentes da mesma coisa', () => {
  const u = ostriaUniverse()
  for (const g of divergences(u)) expect(new Set(g.map((f) => f.subjectId)).size).toBe(1)
  const alguem = u.entities[0]
  const mais = (v: string, w: Universe) => insert(w, 'facts', draftFact({ subjectId: alguem.id, predicate: 'nasceu em', value: v }))[0]
  expect(divergences(mais('312', u)).length).toBe(divergences(u).length)
  expect(divergences(mais('320', mais('312', u))).length).toBe(divergences(u).length + 1)
})
