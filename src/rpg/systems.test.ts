import { describe, expect, it } from 'vitest'
import { gameSystemSchema } from '../model/schema'
import { makeSystem, SYSTEM_TEMPLATES, systemFromTemplate } from './systems'
import { suggestedTheme } from './themes'

/** Nomes de jogos comerciais (e termos próprios deles) que os modelos não usam. */
const COMERCIAIS = /d&d|dungeons|tormenta|ordem paranormal|cthulhu|pathfinder|\bnex\b|valkaria|arton/i

describe('modelos de sistema sem o nome de nenhum jogo', () => {
  it.each(SYSTEM_TEMPLATES.map((t) => t.id))('%s: nome, descrição e campos não citam jogos comerciais', (id) => {
    const t = SYSTEM_TEMPLATES.find((x) => x.id === id)!
    const s = systemFromTemplate(id)
    for (const texto of [t.name, t.description, s.name, ...s.fields, ...s.resources.map((r) => r.name)]) expect(texto).not.toMatch(COMERCIAIS)
  })

  it('os ids antigos continuam (já estão guardados nos sistemas criados)', () => {
    expect(SYSTEM_TEMPLATES.map((t) => t.id)).toEqual(['narrativo', 'd20-5e', 't20', 'op', 'd100', 'parada'])
  })
})

describe('graus de treino', () => {
  it('vários d20: Treinado +5, Veterano +10, Especialista +15; o sistema passa no esquema', () => {
    const s = makeSystem('op')
    expect(s.skillGrades).toEqual([
      { name: 'Treinado', bonus: 5 },
      { name: 'Veterano', bonus: 10 },
      { name: 'Especialista', bonus: 15 },
    ])
    expect(gameSystemSchema.parse(s).skillGrades).toHaveLength(3)
  })

  it('d20 direto e d20 com modificador também têm graus; porcentagem, parada e narrativo não', () => {
    expect(makeSystem('t20').skillGrades?.map((g) => g.bonus)).toEqual([2, 4, 6])
    expect(makeSystem('d20-5e').skillGrades?.map((g) => g.bonus)).toEqual([2, 4])
    for (const id of ['d100', 'parada', 'narrativo']) expect(makeSystem(id).skillGrades).toBeUndefined()
  })

  it('um sistema antigo, sem graus, continua valendo', () => {
    const { skillGrades: _g, ...antigo } = makeSystem('op')
    void _g
    expect(gameSystemSchema.parse(antigo).skillGrades).toBeUndefined()
  })
})

describe('tema sugerido da mesa', () => {
  it('pelo nome, como antes, e, se o nome não disser nada, pelo modelo', () => {
    expect(suggestedTheme(makeSystem('d20-5e'))).toBe('pergaminho')
    expect(suggestedTheme(makeSystem('t20'))).toBe('tempestade')
    expect(suggestedTheme(makeSystem('op'))).toBe('paranormal')
    expect(suggestedTheme(makeSystem('d100'))).toBe('abismo')
    expect(suggestedTheme({ name: 'Estilo Ordem Paranormal', template: null })).toBe('paranormal')
    // O nome ainda manda: um sistema renomeado para algo de ficção científica fica com o tema neon.
    expect(suggestedTheme({ name: 'Cyberpunk da casa', template: 'op' })).toBe('neon')
    expect(suggestedTheme(undefined)).toBe('tempestade')
  })
})
