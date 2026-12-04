import { describe, expect, it } from 'vitest'
import { mergeUniverse } from '../share/merge'
import { addScene, createUniverse, draftEntity, insert, updateScene } from '../model/universe'
import { copyAsVersion, dropCopy, dropIdenticalCopies, findCopies, keepCopy } from './copies'
import { track } from './history'

const doc = (t: string) => ({ type: 'doc' as const, content: [{ type: 'paragraph', content: [{ type: 'text', text: t }] }] })

describe('cópias de conflitos', () => {
  const [base, cena] = addScene(createUniverse('Ostria'), null, 'A chegada')
  // Uma cópia criada de verdade pela junção (mesmo título mudado dos dois lados).
  const comCopia = (mine: typeof base, theirs: typeof base) => mergeUniverse(base, mine, theirs, 'Bia').universe

  it('acha a cópia, de quem era e qual é a original', () => {
    const u = comCopia(updateScene(base, cena.id, { synopsis: 'minha' }), updateScene(base, cena.id, { synopsis: 'dela' }))
    const [c] = findCopies(u)
    expect(c).toMatchObject({ kind: 'scenes', baseName: 'A chegada', who: 'Bia', originalId: cena.id, identical: false })
    expect(u.scenes.map((s) => s.title)).toEqual(['A chegada', 'A chegada (versão de Bia)'])
  })

  it('igual à original (só mudou o nome): dá para apagar sem perder nada, e vai para a lixeira', () => {
    const u = comCopia(updateScene(base, cena.id, { title: 'A chegada' }), base)
    const copia = { ...u.scenes[0]!, id: 'copia', title: 'A chegada (versão de outro aparelho)', order: 5 }
    const comIgual = { ...u, scenes: [...u.scenes, copia] }
    const [c] = findCopies(comIgual)
    expect(c).toMatchObject({ who: 'outro aparelho', identical: true })
    const { universe, count } = dropIdenticalCopies(comIgual)
    expect(count).toBe(1)
    expect(universe.scenes.map((s) => s.id)).toEqual([cena.id])
    // Pelo histórico, o que sai vai para a lixeira (dá para recuperar).
    const rastreado = track(comIgual, universe, null)
    expect(rastreado.trash.map((t) => t.label)).toEqual(['A chegada (versão de outro aparelho)'])
  })

  it('versões “Guardada sozinha” não contam para dizer “igual”; as guardadas à mão contam', () => {
    const auto = (id: string, at: string) => ({ id, name: 'Guardada sozinha em 04/12/2026', at, doc: doc('A'), text: 'A' })
    const original = { ...base.scenes[0]!, versions: [auto('v1', '2026-12-04T10:00:00.000Z')] }
    const copia = { ...base.scenes[0]!, id: 'copia', title: 'A chegada (versão de Bia)', versions: [auto('v2', '2026-12-04T11:00:00.000Z')] }
    const u = { ...base, scenes: [original, copia] }
    expect(findCopies(u)[0]).toMatchObject({ identical: true })
    const comManual = { ...u, scenes: [original, { ...copia, versions: [...copia.versions, { id: 'v3', name: 'Rascunho da Bia', at: '2026-12-04T12:00:00.000Z', doc: doc('B'), text: 'B' }] }] }
    expect(findCopies(comManual)[0]).toMatchObject({ identical: false })
  })

  it('só apaga as iguais: a que tem outro texto fica', () => {
    const u = comCopia(updateScene(base, cena.id, { doc: doc('Do meu jeito.'), text: 'Do meu jeito.' }), updateScene(base, cena.id, { synopsis: 'dela', title: 'A chegada' }))
    expect(findCopies(u)).toHaveLength(0)
    const diferente = { ...u, scenes: [...u.scenes, { ...u.scenes[0]!, id: 'copia', title: 'A chegada (versão de Bia)', doc: doc('Do jeito dela.'), text: 'Do jeito dela.' }] }
    expect(findCopies(diferente)[0]).toMatchObject({ identical: false })
    expect(dropIdenticalCopies(diferente).count).toBe(0)
  })

  it('cena: o texto da cópia vira uma versão da original, e a cópia sai', () => {
    const copia = { ...base.scenes[0]!, id: 'copia', title: 'A chegada (versão de Bia)', doc: doc('Do jeito dela.'), text: 'Do jeito dela.', updatedAt: '2026-01-02T10:30:00.000Z' }
    const u = { ...base, scenes: [...base.scenes, copia] }
    const [c] = findCopies(u)
    const r = copyAsVersion(u, c!)
    expect(r.scenes).toHaveLength(1)
    expect(r.scenes[0]!.versions).toHaveLength(1)
    expect(r.scenes[0]!.versions[0]).toMatchObject({ text: 'Do jeito dela.' })
    expect(r.scenes[0]!.versions[0]!.name).toMatch(/^Versão de Bia/)
  })

  it('sem original (foi apagada ou renomeada): "manter" tira o sufixo do nome', () => {
    const u = insert(createUniverse('X'), 'entities', draftEntity('personagem', 'Kael (versão de Bia)'))[0]
    const [c] = findCopies(u)
    expect(c).toMatchObject({ kind: 'entities', baseName: 'Kael', originalId: null, identical: false })
    expect(keepCopy(u, c!).entities[0]!.name).toBe('Kael')
    expect(findCopies(keepCopy(u, c!))).toHaveLength(0)
    expect(dropCopy(u, c!).entities).toHaveLength(0)
  })

  it('universo sem cópias não acha nada', () => {
    expect(findCopies(base)).toEqual([])
  })
})
