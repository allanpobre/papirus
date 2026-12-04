import { describe, expect, it } from 'vitest'
import { addScene, createUniverse, updateScene } from '../model/universe'
import { afterOf, arrivalNotice, collapseDiff, diffCount, fieldChanges, newEntries, viaNote, whoLine, wordDiff } from './changes'
import { track } from './history'

const juntar = (parts: ReturnType<typeof wordDiff>, tipo: 'igual' | 'entrou' | 'saiu') => parts.filter((p) => p.type === tipo).map((p) => p.text)

describe('wordDiff', () => {
  it('o que entrou e o que saiu, palavra por palavra', () => {
    const d = wordDiff('Era noite em Ostria.', 'Era uma noite fria em Ostria.')
    expect(juntar(d, 'entrou').join('').split(/\s+/).filter(Boolean)).toEqual(['uma', 'fria'])
    expect(juntar(d, 'saiu')).toEqual([])
    // Juntando o que ficou e o que saiu, volta o texto de antes; com o que entrou, o de agora.
    expect(d.filter((p) => p.type !== 'entrou').map((p) => p.text).join('')).toBe('Era noite em Ostria.')
    expect(d.filter((p) => p.type !== 'saiu').map((p) => p.text).join('')).toBe('Era uma noite fria em Ostria.')
  })
  it('troca de palavra: uma sai e outra entra', () => {
    const d = wordDiff('Kael chegou cedo.', 'Kael chegou tarde.')
    expect(juntar(d, 'saiu')).toEqual(['cedo.'])
    expect(juntar(d, 'entrou')).toEqual(['tarde.'])
    expect(diffCount(d)).toEqual({ entrou: 1, saiu: 1 })
  })
  it('mais ou menos espaço entre as mesmas palavras não é mudança', () => {
    expect(wordDiff('Um.\n\nDois.', 'Um.\n\n\n\nDois.')).toEqual([{ type: 'igual', text: 'Um.\n\n\n\nDois.' }])
    const d = wordDiff('Um.\n\nDois.', 'Um.\n\n\n\nDois e três.')
    expect(d.filter((p) => p.type !== 'igual').map((p) => `${p.type}:${p.text.trim()}`)).toEqual(['saiu:Dois.', 'entrou:Dois e três.'])
  })
  it('textos iguais, vazios e um só lado', () => {
    expect(wordDiff('igual', 'igual')).toEqual([{ type: 'igual', text: 'igual' }])
    expect(wordDiff('', 'novo')).toEqual([{ type: 'entrou', text: 'novo' }])
    expect(wordDiff('velho', '')).toEqual([{ type: 'saiu', text: 'velho' }])
    expect(wordDiff('', '')).toEqual([])
  })
  it('texto enorme não trava: o trecho do meio vira "saiu" e "entrou"', () => {
    const a = Array.from({ length: 3000 }, (_, i) => `a${i}`).join(' ')
    const b = Array.from({ length: 3000 }, (_, i) => `b${i}`).join(' ')
    const d = wordDiff(a, b)
    expect(d.map((p) => p.type)).toEqual(['saiu', 'entrou'])
  })
})

describe('collapseDiff', () => {
  const longo = Array.from({ length: 80 }, (_, i) => `p${i}`).join(' ')
  it('esconde o texto igual e longo, deixando um pouco ao redor de cada mudança', () => {
    const d = collapseDiff(wordDiff(longo, `${longo} Kael esperava.`), 5)
    const texto = d.map((p) => p.text).join('')
    expect(texto.startsWith('… p75 p76 p77 p78 p79')).toBe(true)
    expect(texto).toContain('Kael esperava.')
    expect(texto).not.toContain('p10')
    expect(d.filter((p) => p.type === 'entrou').map((p) => p.text.trim())).toEqual(['Kael esperava.'])
  })
  it('entre duas mudanças, fica o começo e o fim do trecho; no meio vira "…"', () => {
    const meio = Array.from({ length: 60 }, (_, i) => `m${i}`).join(' ')
    const d = collapseDiff(wordDiff(`um ${meio} dois`, `UM ${meio} DOIS`), 3)
    const texto = d.map((p) => p.text).join('')
    expect(texto).toContain('m0 m1 m2 … m57 m58 m59')
  })
  it('pouco para esconder, ou nenhuma mudança: devolve como está', () => {
    const curto = wordDiff('um dois três quatro', 'um dois três quatro cinco')
    expect(collapseDiff(curto, 5)).toEqual(curto)
    const igual = wordDiff(longo, longo)
    expect(collapseDiff(igual)).toEqual(igual)
  })
})

describe('fieldChanges', () => {
  it('mostra os campos com nome de gente, e conta o resto sem jargão', () => {
    const r = fieldChanges({ id: '1', title: 'A', synopsis: '', notes: 'x', updatedAt: '1', order: 1, povId: 'a' }, { id: '1', title: 'B', synopsis: 'Kael chega', notes: 'x', updatedAt: '2', order: 2, povId: 'b' })
    expect(r.changes).toEqual([
      { name: 'Título', before: 'A', after: 'B' },
      { name: 'Resumo da cena', before: '(vazio)', after: 'Kael chega' },
    ])
    expect(r.others).toBe(1)
  })
  it('texto longo vem com as palavras que entraram e saíram', () => {
    const velho = 'Kael é um contrabandista de Ostria que odeia o mar e nunca aprendeu a nadar.'
    const r = fieldChanges({ id: '1', summary: velho }, { id: '1', summary: velho.replace('odeia', 'adora') })
    expect(r.changes[0]!.diff?.filter((p) => p.type !== 'igual').map((p) => `${p.type}:${p.text}`)).toEqual(['saiu:odeia', 'entrou:adora'])
  })
  it('listas e campos da ficha viram texto curto', () => {
    const r = fieldChanges({ id: '1', tags: ['a'], fields: [{ key: 'Idade', value: '30' }] }, { id: '1', tags: ['a', 'b'], fields: [{ key: 'Idade', value: '31' }] })
    expect(r.changes).toEqual([
      { name: 'Etiquetas', before: 'a', after: 'a, b' },
      { name: 'Campos', before: 'Idade: 30', after: 'Idade: 31' },
    ])
  })
})

describe('histórico com o aparelho', () => {
  const [base, cena] = addScene(createUniverse('Ostria'), null, 'Cena 1')
  const edit = (u: typeof base, text: string, at: string, via?: 'celular' | 'computador', by: string | null = 'ana') =>
    track(u, updateScene(u, cena.id, { text, synopsis: text }), by, new Date(at), via)

  it('guarda o aparelho, e edições seguidas só se juntam no mesmo aparelho', () => {
    const a = edit(base, 'um', '2026-01-01T10:00:00Z', 'celular')
    expect(a.history[0]).toMatchObject({ action: 'editou', by: 'ana', via: 'celular' })
    const b = edit(a, 'dois', '2026-01-01T10:05:00Z', 'celular')
    expect(b.history).toHaveLength(a.history.length)
    const c = edit(b, 'tres', '2026-01-01T10:06:00Z', 'computador')
    expect(c.history).toHaveLength(b.history.length + 1)
    expect(c.history[0]!.via).toBe('computador')
  })
  it('sem aparelho (entradas antigas), nada muda', () => {
    const a = edit(base, 'um', '2026-01-01T10:00:00Z')
    expect(a.history[0]).not.toHaveProperty('via')
  })

  it('afterOf: o "antes" da mudança mais nova, ou o item como está agora', () => {
    const a = edit(base, 'um', '2026-01-01T10:00:00Z', 'celular')
    const b = edit(a, 'dois', '2026-01-01T12:00:00Z', 'computador')
    // histórico: [0] = 'dois' (antes: 'um'), [1] = 'um' (antes: vazio)
    expect(afterOf(b, 0)).toMatchObject({ text: 'dois' })
    expect(afterOf(b, 1)).toMatchObject({ text: 'um' })
  })
  it('newEntries: só o que o outro lado trouxe', () => {
    const a = edit(base, 'um', '2026-01-01T10:00:00Z', 'celular')
    const b = edit(a, 'dois', '2026-01-01T12:00:00Z', 'computador')
    expect(newEntries(a, b).map((h) => h.via)).toEqual(['computador'])
  })
  it('as frases: de si mesmo (com o aparelho) ou de outra pessoa', () => {
    const a = edit(base, 'um', '2026-01-01T10:00:00Z', 'celular')
    expect(arrivalNotice(a.history, 'ana', 'outra pessoa')).toBe('Do seu celular: a cena “Cena 1” mudou.')
    expect(arrivalNotice(a.history, 'bia', 'outra pessoa')).toBe('ana mudou a cena “Cena 1”.')
    expect(whoLine(a.history[0]!, 'ana')).toBe('Você')
    expect(whoLine(a.history[0]!, 'bia')).toBe('ana')
    expect(viaNote(a.history[0]!)).toBe('no celular')
  })
})
