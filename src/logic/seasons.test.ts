import { describe, expect, it } from 'vitest'
import type { Universe } from '../model/schema'
import { freshStart, isYearReviewTime, yearReview } from './seasons'

function base(): Universe {
  return { entities: [], relations: [], scenes: [], stories: [], events: [], dailyStart: {}, settings: {} } as unknown as Universe
}

describe('recomeço', () => {
  const now = new Date('2026-12-02T10:00:00')
  it('quem nunca abriu não tem recomeço', () => {
    expect(freshStart(null, now)).toBeNull()
    expect(freshStart('lixo', now)).toBeNull()
  })
  it('volta depois de uma pausa longa', () => {
    expect(freshStart('2026-11-10T10:00:00', now)).toBe('pausa')
  })
  it('primeira abertura de um mês novo, sem pausa longa', () => {
    expect(freshStart('2026-11-30T20:00:00', now)).toBe('mes')
  })
  it('no mesmo mês, nada', () => {
    expect(freshStart('2026-12-01T09:00:00', now)).toBeNull()
  })
})

describe('retrospectiva do ano', () => {
  const now = new Date('2026-12-20T10:00:00')
  it('só em dezembro', () => {
    expect(isYearReviewTime(now)).toBe(true)
    expect(isYearReviewTime(new Date('2026-11-20T10:00:00'))).toBe(false)
  })
  it('sem nada no ano, não há retrospectiva', () => {
    expect(yearReview(base(), now)).toBeNull()
  })
  it('um universo criado há poucos dias ainda não tem um ano para contar', () => {
    const ficha = [{ id: 'a', name: 'Dorothy', canon: 'canon', createdAt: '2026-12-15T09:00:00' }] as unknown as Universe['entities']
    expect(yearReview({ ...base(), entities: ficha, createdAt: '2026-12-14T09:00:00' }, now)).toBeNull()
    expect(yearReview({ ...base(), entities: ficha, createdAt: '2026-10-14T09:00:00' }, now)?.newEntities).toBe(1)
  })
  it('conta o ano, mostra quem mais apareceu (sem segredos) e uma frase', () => {
    const u = base()
    u.entities = [
      { id: 'a', name: 'Dorothy', canon: 'canon', createdAt: '2026-03-01T09:00:00' },
      { id: 'b', name: 'Mago', canon: 'secreto', createdAt: '2025-03-01T09:00:00' },
    ] as unknown as Universe['entities']
    u.relations = [{ id: 'r', createdAt: '2025-12-30T09:00:00' }] as unknown as Universe['relations']
    u.scenes = [
      { id: 's1', povId: 'a', presentIds: ['b'], updatedAt: '2026-06-01T09:00:00', text: 'Dorothy olhou a estrada de tijolos amarelos até onde ela sumia no horizonte.' },
    ] as unknown as Universe['scenes']
    const y = yearReview(u, now)
    expect(y?.newEntities).toBe(1)
    expect(y?.newRelations).toBe(0)
    expect(y?.faceIds).toEqual(['a'])
    expect(y?.quote).toContain('estrada de tijolos amarelos')
    expect(y?.lines).toEqual(['Deu vida a 1 ficha'])
  })
})
