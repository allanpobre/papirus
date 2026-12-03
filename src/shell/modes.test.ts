import { describe, expect, it } from 'vitest'
import { cleanModo, firstModo, markedView, modeHome, modeOf, modesShown, modeViews } from './modes'

describe('modos (Escrita, Mundo, Mesa)', () => {
  it('o modo segue a tela; as telas de todos ficam no modo de antes', () => {
    expect(modeOf('escrever', 'mundo')).toBe('escrita')
    expect(modeOf('fichas', 'escrita')).toBe('mundo')
    expect(modeOf('wiki', 'escrita')).toBe('mundo')
    expect(modeOf('rpg', 'escrita')).toBe('mesa')
    expect(modeOf('conhecimento', 'mundo')).toBe('escrita')
    for (const v of ['inicio', 'config', 'guia', 'inbox', 'oficina', 'archivist'] as const) expect(modeOf(v, 'mesa')).toBe('mesa')
  })
  it('a Linha do tempo fica na Escrita ou no Mundo; vinda da Mesa, vai para o Mundo', () => {
    expect(modeOf('timeline', 'escrita')).toBe('escrita')
    expect(modeOf('timeline', 'mundo')).toBe('mundo')
    expect(modeOf('timeline', 'mesa')).toBe('mundo')
    expect(markedView('timeline', 'escrita', undefined)).toBe('tramas')
    expect(markedView('timeline', 'mundo', undefined)).toBe('timeline')
    expect(markedView('organizar', 'escrita', 'escrever')).toBe('escrever')
    expect(markedView('atlas', 'mundo', 'fichas')).toBe('atlas')
    expect(markedView('wiki', 'mundo', 'fichas')).toBe('fichas')
  })
  it('num livro sem Mesa, só a Escrita e o Mundo (a Mesa aparece se estiver aberta)', () => {
    expect(modesShown(['rpg'], 'escrita')).toEqual(['escrita', 'mundo'])
    expect(modesShown(['rpg'], 'mesa')).toEqual(['escrita', 'mundo', 'mesa'])
    expect(modesShown([], 'escrita')).toEqual(['escrita', 'mundo', 'mesa'])
  })
  it('numa campanha sem Escrever, a Escrita abre na História', () => {
    const campanha = ['escrever', 'organizar', 'livro', 'conhecimento'] as const
    expect(modeHome('escrita', [...campanha])).toBe('tramas')
    expect(modeHome('mundo', [])).toBe('fichas')
    expect(modeViews('escrita', [...campanha])).toEqual(['inicio', 'tramas'])
    expect(modeViews('mundo', ['timeline'], 'timeline')).toEqual(['fichas', 'relacoes', 'atlas', 'timeline'])
  })
  it('o guardado de outra versão não quebra; quem nunca escolheu começa pelo tipo do universo', () => {
    expect(cleanModo('mundo')).toBe('mundo')
    expect(cleanModo('worldbuilding')).toBeNull()
    expect(cleanModo(null)).toBeNull()
    expect(firstModo(true)).toBe('mesa')
    expect(firstModo(false)).toBe('escrita')
  })
})
