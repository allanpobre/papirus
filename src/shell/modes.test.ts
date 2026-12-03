import { describe, expect, it } from 'vitest'
import { cleanModo, firstModo, fitModo, hasWriting, markedView, modeHome, modeOf, modesShown, modeViews } from './modes'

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
  it('numa campanha (sem Escrever nem Publicar), os modos são só Mundo e Mesa', () => {
    const campanha = ['escrever', 'organizar', 'livro', 'conhecimento'] as const
    expect(hasWriting([...campanha])).toBe(false)
    expect(hasWriting(['livro'])).toBe(true)
    expect(modesShown([...campanha], 'mesa')).toEqual(['mundo', 'mesa'])
    expect(modesShown([...campanha, 'rpg'], 'mundo')).toEqual(['mundo'])
    // O modo guardado "escrita" não cabe mais: vai para a Mesa (ou o Mundo, se a Mesa estiver escondida).
    expect(fitModo('escrita', [...campanha])).toBe('mesa')
    expect(fitModo('escrita', [...campanha, 'rpg'])).toBe('mundo')
    expect(fitModo('escrita', [])).toBe('escrita')
    expect(fitModo('mundo', [...campanha])).toBe('mundo')
    // Sem a Escrita, a História mora no Mundo (com a Linha do tempo dentro dela); o Início fica no modo de antes.
    expect(modeOf('tramas', 'mesa', false)).toBe('mundo')
    expect(modeOf('tramas', 'mesa', true)).toBe('escrita')
    expect(modeOf('inicio', 'mesa', false)).toBe('mesa')
    expect(modeOf('fichas', 'mesa', false)).toBe('mundo')
    expect(modeViews('mundo', [...campanha])).toEqual(['fichas', 'relacoes', 'atlas', 'tramas'])
    expect(markedView('timeline', 'mundo', undefined, false)).toBe('tramas')
    expect(markedView('timeline', 'mundo', undefined, true)).toBe('timeline')
  })
  it('o guardado de outra versão não quebra; quem nunca escolheu começa pelo tipo do universo', () => {
    expect(cleanModo('mundo')).toBe('mundo')
    expect(cleanModo('worldbuilding')).toBeNull()
    expect(cleanModo(null)).toBeNull()
    expect(firstModo(true)).toBe('mesa')
    expect(firstModo(false)).toBe('escrita')
  })
})
