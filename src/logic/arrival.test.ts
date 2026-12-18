import { describe, expect, it } from 'vitest'
import { arrivalChoices, greetingOf, lightOf, shouldArrive, tailOf } from './arrival'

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

describe('luz e saudação', () => {
  it('manhã, tarde e noite', () => {
    expect([lightOf(at(5)), lightOf(at(11)), lightOf(at(12)), lightOf(at(17)), lightOf(at(18)), lightOf(at(4))]).toEqual(['manha', 'manha', 'tarde', 'tarde', 'noite', 'noite'])
    expect([greetingOf(at(8)), greetingOf(at(14)), greetingOf(at(22))]).toEqual(['Bom dia', 'Boa tarde', 'Boa noite'])
  })
})

describe('as escolhas do "Hoje é dia de…"', () => {
  const base = { hasText: true, hasGroups: true, campaign: false }
  it('quem escreve começa por Escrever e só entra o que existe', () => {
    expect(arrivalChoices({ ...base, hasGroups: false }).map((c) => c.id)).toEqual(['escrever', 'mundo'])
    expect(arrivalChoices(base).map((c) => c.id)).toEqual(['escrever', 'mundo', 'mesa'])
  })
  it('o perfil e a campanha mudam a ordem, nunca o que existe', () => {
    expect(arrivalChoices({ ...base, perfil: 'mundo' }).map((c) => c.id)).toEqual(['mundo', 'escrever', 'mesa'])
    expect(arrivalChoices({ ...base, perfil: 'mestre' }).map((c) => c.id)).toEqual(['mesa', 'escrever', 'mundo'])
    expect(arrivalChoices({ hasText: false, hasGroups: true, campaign: true }).map((c) => c.id)).toEqual(['mesa', 'mundo'])
  })
  it('lembra a cena na dica do Escrever', () => {
    expect(arrivalChoices({ ...base, sceneTitle: 'O ciclone' })[0].hint).toBe('Continuar “O ciclone”')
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
