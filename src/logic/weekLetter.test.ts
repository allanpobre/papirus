import { describe, expect, it } from 'vitest'
import type { Universe } from '../model/schema'
import { isLetterDay, letterSeen, weekLetter } from './weekLetter'

const sunday = new Date('2026-12-20T10:00:00')

function base(): Universe {
  return { entities: [], relations: [], scenes: [], stories: [], events: [], seeds: [], sessions: [], dailyStart: {}, settings: {} } as unknown as Universe
}

describe('A sua semana', () => {
  it('só é dia da carta no domingo', () => {
    expect(isLetterDay(sunday)).toBe(true)
    expect(isLetterDay(new Date('2026-12-21T10:00:00'))).toBe(false)
  })

  it('sem nada na semana, não há carta', () => {
    expect(weekLetter(base(), sunday)).toBeNull()
  })

  it('conta fichas e ligações dos últimos 7 dias e deixa de fora as mais antigas', () => {
    const u = base()
    u.entities = [
      { id: 'a', createdAt: '2026-12-19T09:00:00' },
      { id: 'b', createdAt: '2026-12-14T09:00:00' },
      { id: 'c', createdAt: '2026-12-13T09:00:00' },
    ] as unknown as Universe['entities']
    u.relations = [{ id: 'r', createdAt: '2026-12-18T09:00:00' }] as unknown as Universe['relations']
    const w = weekLetter(u, sunday)
    expect(w?.newEntities).toBe(2)
    expect(w?.newRelations).toBe(1)
    expect(w?.lines).toEqual(['Deu vida a 2 fichas', 'Fez 1 ligação'])
  })

  it('só vale uma carta por semana', () => {
    expect(letterSeen(null, sunday)).toBe(false)
    expect(letterSeen('2026-12-20', sunday)).toBe(true)
    expect(letterSeen('2026-12-13', sunday)).toBe(false)
    expect(letterSeen('lixo', sunday)).toBe(false)
  })
})
