import { describe, expect, it } from 'vitest'
import { currentStreak } from './stats'

const d = (...w: number[]) => w.map((words) => ({ words }))

describe('sequência: a pausa sem culpa', () => {
  it('sem a folga, um dia parado quebra a sequência (como sempre foi)', () => {
    expect(currentStreak(d(5, 5, 0, 5, 5))).toBe(2)
  })
  it('com a folga, um dia parado no meio não quebra, e não conta como escrito', () => {
    expect(currentStreak(d(5, 5, 0, 5, 5), { grace: true })).toBe(4)
  })
  it('só uma folga a cada 7 dias: o segundo dia parado perto do primeiro quebra', () => {
    // Do fim: 2 dias escritos, folga, 1 escrito, e o outro dia parado (a 2 dias da folga) quebra.
    expect(currentStreak(d(5, 5, 0, 5, 0, 5, 5), { grace: true })).toBe(3)
  })
  it('depois de 7 dias, vale outra folga', () => {
    // 2 + 7 + 2 dias escritos, com duas folgas a 8 dias uma da outra.
    expect(currentStreak(d(5, 5, 0, 5, 5, 5, 5, 5, 5, 5, 0, 5, 5), { grace: true })).toBe(11)
  })
  it('dois dias parados seguidos quebram', () => {
    expect(currentStreak(d(5, 5, 0, 0, 5, 5), { grace: true })).toBe(2)
  })
  it('hoje ainda sem nada não quebra, e uma sequência não nasce de um dia parado', () => {
    expect(currentStreak(d(5, 5, 5, 0), { grace: true })).toBe(3)
    expect(currentStreak(d(0, 0, 0), { grace: true })).toBe(0)
    expect(currentStreak(d(0, 5, 5), { grace: true })).toBe(2)
    // Ontem e hoje sem escrever: a folga não segura a sequência (ela precisa terminar em um dia escrito).
    expect(currentStreak(d(5, 5, 0, 0), { grace: true })).toBe(0)
    expect(currentStreak(d(5, 5, 0), { grace: true })).toBe(2)
  })
})
