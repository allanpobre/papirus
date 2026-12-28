import { describe, expect, it } from 'vitest'
import { SIMPLE_HIDDEN } from '../model/kind'
import { cleanModo, firstModo, fitModo, hasWriting, markedView, modeHome, modeOf, modesShown, modeViews, withWorldHome } from './modes'

describe('modos (Escrita, Mundo, Mesa)', () => {
  it('o modo segue a tela; as telas de todos ficam no modo de antes', () => {
    expect(modeOf('escrever', 'mundo')).toBe('escrita')
    expect(modeOf('fichas', 'escrita')).toBe('mundo')
    expect(modeOf('wiki', 'escrita')).toBe('mundo')
    expect(modeOf('rpg', 'escrita')).toBe('mesa')
    expect(modeOf('conhecimento', 'mundo')).toBe('escrita')
    for (const v of ['inicio', 'config', 'guia', 'inbox', 'oficina', 'archivist'] as const) expect(modeOf(v, 'mesa')).toBe('mesa')
  })
  it('a Linha do tempo mora no Mundo: de qualquer modo, vai para ele (plano 08, D3)', () => {
    expect(modeOf('timeline', 'escrita')).toBe('mundo')
    expect(modeOf('timeline', 'mundo')).toBe('mundo')
    expect(modeOf('timeline', 'mesa')).toBe('mundo')
    expect(markedView('timeline', 'escrita', undefined)).toBe('historia')
    expect(markedView('timeline', 'mundo', undefined)).toBe('timeline')
    expect(markedView('organizar', 'escrita', 'historia')).toBe('historia')
    expect(markedView('atlas', 'mundo', 'fichas')).toBe('atlas')
    expect(markedView('wiki', 'mundo', 'fichas')).toBe('fichas')
  })
  it('num livro sem Mesa, só a Escrita e o Mundo (a Mesa aparece se estiver aberta)', () => {
    expect(modesShown(['rpg'], 'escrita')).toEqual(['escrita', 'mundo', 'organizar'])
    expect(modesShown(['rpg'], 'mesa')).toEqual(['escrita', 'mundo', 'mesa', 'organizar'])
    expect(modesShown([], 'escrita')).toEqual(['escrita', 'mundo', 'mesa', 'organizar'])
  })
  it('numa campanha sem Escrever, a Escrita abre na História', () => {
    const campanha = ['escrever', 'organizar', 'livro', 'conhecimento'] as const
    expect(modeHome('escrita', [...campanha])).toBe('historia')
    expect(modeHome('mundo', [])).toBe('fichas')
    // No celular, a seção começa pelo Início dela; sem as Fichas, ele não existe.
    expect(modeHome('mundo', [], true)).toBe('mundo')
    expect(modeHome('mundo', withWorldHome(['fichas']), true)).toBe('relacoes')
    expect(withWorldHome(['mundo'])).toEqual([])
    expect(modeViews('mundo', withWorldHome(['fichas']), 'atlas')).toEqual(['relacoes', 'atlas', 'timeline'])
    expect(modeViews('escrita', [...campanha])).toEqual(['inicio', 'historia'])
    expect(modeViews('mundo', ['timeline'], 'timeline')).toEqual(['mundo', 'fichas', 'relacoes', 'atlas', 'timeline'])
  })
  it('numa campanha (sem Escrever nem Publicar), os modos são só Mundo e Mesa', () => {
    const campanha = ['escrever', 'organizar', 'livro', 'conhecimento'] as const
    expect(hasWriting([...campanha])).toBe(false)
    expect(hasWriting(['livro'])).toBe(true)
    expect(modesShown([...campanha], 'mesa')).toEqual(['mundo', 'mesa', 'organizar'])
    expect(modesShown([...campanha, 'rpg'], 'mundo')).toEqual(['mundo', 'organizar'])
    // O modo guardado "escrita" não cabe mais: vai para a Mesa (ou o Mundo, se a Mesa estiver escondida).
    expect(fitModo('escrita', [...campanha])).toBe('mesa')
    expect(fitModo('escrita', [...campanha, 'rpg'])).toBe('mundo')
    expect(fitModo('escrita', [])).toBe('escrita')
    expect(fitModo('mundo', [...campanha])).toBe('mundo')
    // Sem a Escrita, a História mora no Mundo (com a Linha do tempo dentro dela); o Início fica no modo de antes.
    expect(modeOf('tramas', 'mesa', false)).toBe('mundo')
    expect(modeOf('historia', 'mesa', false)).toBe('mundo')
    expect(modeOf('tramas', 'mesa', true)).toBe('escrita')
    expect(modeOf('inicio', 'mesa', false)).toBe('mesa')
    expect(modeOf('fichas', 'mesa', false)).toBe('mundo')
    expect(modeViews('mundo', [...campanha])).toEqual(['mundo', 'fichas', 'relacoes', 'atlas', 'historia'])
    expect(markedView('timeline', 'mundo', undefined, false)).toBe('historia')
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

describe('o modo Organizar', () => {
  it('as quatro partes são do modo; abre em "Para arrumar"; as Cenas (organizar) são da Escrita', () => {
    expect(modeOf('arrumar', 'escrita')).toBe('organizar')
    expect(modeOf('completar', 'mesa')).toBe('organizar')
    expect(modeOf('nomes', 'escrita')).toBe('organizar')
    expect(modeOf('trazer', 'escrita')).toBe('organizar')
    expect(modeOf('organizar', 'mundo')).toBe('escrita')
    expect(modeHome('organizar', [])).toBe('arrumar')
    expect(modeHome('organizar', ['arrumar'])).toBe('completar')
    // Sem as duas primeiras, abre em Nomes; o Simples esconde todas (mas a página aberta sempre aparece).
    expect(modeHome('organizar', ['arrumar', 'completar'])).toBe('nomes')
    expect(modeViews('organizar', SIMPLE_HIDDEN, 'trazer')).toEqual(['trazer'])
    expect(modeViews('organizar', [])).toEqual(['arrumar', 'completar', 'nomes', 'trazer'])
    expect(markedView('completar', 'organizar', 'arrumar')).toBe('completar')
    expect(cleanModo('organizar')).toBe('organizar')
  })
  it('o Simples esconde o modo (o aberto sempre aparece) e quem estava nele volta para a Escrita', () => {
    expect(modesShown(SIMPLE_HIDDEN, 'escrita')).toEqual(['escrita', 'mundo', 'mesa'])
    expect(modesShown(SIMPLE_HIDDEN, 'organizar')).toContain('organizar')
    expect(fitModo('organizar', SIMPLE_HIDDEN)).toBe('escrita')
    expect(fitModo('organizar', [])).toBe('organizar')
    // Numa campanha que também esconde o Simples, vai para a Mesa.
    expect(fitModo('organizar', [...SIMPLE_HIDDEN, 'escrever', 'livro'])).toBe('mesa')
  })
})
