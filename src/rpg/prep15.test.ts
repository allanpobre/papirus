import { describe, expect, it } from 'vitest'
import { clockText, prepSteps } from './prep15'
import { createUniverse, draftSession, insert } from '../model/universe'

describe('Preparar em 15 minutos', () => {
  it('lê os seis passos do que a sessão já guarda', () => {
    let u = createUniverse('Teste')
    let s
    ;[u, s] = insert(u, 'sessions', draftSession(1, null))
    expect(prepSteps(u, s).map((x) => x.done)).toEqual([false, false, false, false, false, false])
    const filled = { ...s, strongStart: 'O corvo chega.', beats: [{ id: 'b1', title: 'Ponte', mood: '', done: false }] }
    const steps = prepSteps(u, filled)
    expect(steps.find((x) => x.key === 'comeco')?.done).toBe(true)
    expect(steps.find((x) => x.key === 'cenas')?.count).toBe(1)
  })
  it('o relógio nunca cobra', () => {
    expect(clockText(0, 10_000)).toBe('Começou agora')
    expect(clockText(0, 5 * 60000)).toBe('5 de 15 minutos')
    expect(clockText(0, 20 * 60000)).toBe('Passou dos 15 minutos, tudo bem')
  })
})
