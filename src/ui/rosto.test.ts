import { describe, expect, it } from 'vitest'
import { FACE_TONES, faceColor, faceTone, initialOf } from './rosto'

describe('rosto', () => {
  it('a mesma ficha tem sempre a mesma cor, e as pessoas se espalham pelos tons', () => {
    expect(faceTone('abc')).toBe(faceTone('abc'))
    const tons = new Set(Array.from({ length: 64 }, (_, i) => faceTone(`ficha-${i}`)))
    expect(tons.size).toBe(FACE_TONES)
    for (const t of tons) expect(t).toBeGreaterThanOrEqual(0)
  })
  it('pessoa ganha um tom próprio; os outros tipos, a cor do tipo', () => {
    expect(faceColor('x', 'personagem')).toMatch(/^var\(--face-[0-7]\)$/)
    expect(faceColor('x', 'lugar')).toBe('var(--kind-lugar, var(--accent))')
    expect(faceColor('x', 'Língua falada')).toBe('var(--accent)')
  })
  it('a inicial pula artigos e sinais', () => {
    expect(initialOf('Dorothy')).toBe('D')
    expect(initialOf('O Mágico de Oz')).toBe('M')
    expect(initialOf('D. Evarista')).toBe('E')
    expect(initialOf('  «élan»')).toBe('É')
    expect(initialOf('')).toBe('?')
    expect(initialOf('O')).toBe('O')
  })
})
