import { describe, expect, it } from 'vitest'
import { dayPart, entryKind, entryTitle, lastTimeLine, nextSessionLine, shouldArrive, tailOf } from './arrival'

const at = (h: number, d = 18) => new Date(2026, 11, d, h, 0, 0)

describe('quando a Chegada aparece', () => {
  it('sem registro, não aparece (universo novo neste aparelho)', () => {
    expect(shouldArrive(null, at(10))).toBe(false)
    expect(shouldArrive('lixo', at(10))).toBe(false)
  })
  it('outro dia: aparece', () => {
    expect(shouldArrive(at(23, 17).toISOString(), at(8))).toBe(true)
  })
  it('mesmo dia: só depois de 4 horas fora', () => {
    expect(shouldArrive(at(9).toISOString(), at(12))).toBe(false)
    expect(shouldArrive(at(9).toISOString(), at(13))).toBe(true)
  })
  it('registro no futuro (relógio mudado) não aparece', () => {
    expect(shouldArrive(at(20).toISOString(), at(9))).toBe(false)
  })
})

describe('o alto do Início', () => {
  it('o dia e a hora, curtos', () => {
    expect([dayPart(at(8)), dayPart(at(14)), dayPart(at(22)), dayPart(at(3))]).toEqual(['Sexta de manhã', 'Sexta à tarde', 'Sexta à noite', 'Sexta à noite'])
  })
  it('o jeito: a mesa da campanha primeiro, depois o mundo de quem cria mundos, depois a cena', () => {
    const base = { mesaFirst: false, hasText: true, hasFichas: true }
    expect(entryKind(base)).toBe('escrita')
    expect(entryKind({ ...base, perfil: 'mundo' })).toBe('mundo')
    expect(entryKind({ ...base, perfil: 'mundo', mesaFirst: true })).toBe('mesa')
    expect(entryKind({ ...base, hasText: false })).toBe('primeira')
    expect(entryKind({ ...base, perfil: 'mundo', hasText: false, hasFichas: false })).toBe('primeira')
  })
  it('só diz "de volta" para quem já esteve aqui', () => {
    expect([entryTitle('escrita', false), entryTitle('escrita', true), entryTitle('mesa', true)]).toEqual(['Bom te ver.', 'Bom te ver de volta.', 'Bom te ver, mestre.'])
  })
  it('da última vez: o livro e até três pessoas; sem nada marcado, nada', () => {
    expect(lastTimeLine('O Mágico de Oz', ['Dorothy', 'Totó'])).toBe('Da última vez, em “O Mágico de Oz”, com Dorothy e Totó.')
    expect(lastTimeLine(null, ['Dorothy', 'Leão', 'Espantalho', 'Totó'])).toBe('Da última vez, com Dorothy, Leão e Espantalho.')
    expect(lastTimeLine('O Mágico de Oz', [])).toBe('Da última vez, em “O Mágico de Oz”.')
    expect(lastTimeLine(null, [])).toBe('')
  })
  it('a próxima sessão, pela data', () => {
    const line = (date: string) => nextSessionLine(2, date, at(20))
    expect(line('2026-12-18')).toBe('A sessão 2 é hoje.')
    expect(line('2026-12-19')).toBe('A sessão 2 é amanhã.')
    expect(line('2026-12-21')).toBe('A sessão 2 é segunda, daqui a 3 dias.')
    expect(line('2027-01-09')).toBe('A sessão 2 é em 9 de janeiro.')
    expect(line('2026-12-01')).toBe('A próxima é a sessão 2.')
    expect(line('')).toBe('A próxima é a sessão 2.')
  })
})

describe('o fim da cena', () => {
  it('texto curto fica inteiro; longo mostra o fim, começando numa frase', () => {
    expect(tailOf('Oi.')).toBe('Oi.')
    const t = tailOf('Primeira frase bem longa que vai ficar de fora do trecho final. ' + 'Esta é a frase final que importa para continuar o texto amanhã cedo, sem pressa. Fim.', 100)
    expect(t.endsWith('Fim.')).toBe(true)
    expect(t.length).toBeLessThanOrEqual(104)
  })
})
