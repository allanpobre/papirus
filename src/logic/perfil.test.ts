import { describe, expect, it } from 'vitest'
import { cleanPerfil, newWritingLevel, PERFIS, sectorOf } from './perfil'

describe('perfil', () => {
  it('lê só os valores conhecidos (outra versão vira sem resposta)', () => {
    expect(cleanPerfil('escrever')).toBe('escrever')
    expect(cleanPerfil('nenhum')).toBe('nenhum')
    expect(cleanPerfil('conhecer')).toBeUndefined()
    expect(cleanPerfil(3)).toBeUndefined()
    expect(cleanPerfil(undefined)).toBeUndefined()
  })

  it('quem cria mundos começa no Completo, sempre', () => {
    expect(newWritingLevel('mundo', true)).toBe('completo')
    expect(newWritingLevel('mundo', false)).toBe('completo')
  })

  it('para os outros (ou sem resposta), vale a regra de antes: só o primeiro nasce no Simples', () => {
    for (const p of [undefined, 'nenhum', 'mesa', 'escrever'] as const) {
      expect(newWritingLevel(p, true)).toBe('simples')
      expect(newWritingLevel(p, false)).toBeUndefined()
    }
  })

  it('a Mesa abre nas Campanhas; o resto, na Escrita', () => {
    expect(sectorOf('mesa')).toBe('rpg')
    expect(sectorOf('mundo')).toBe('escrita')
    expect(sectorOf('nenhum')).toBe('escrita')
  })

  it('três respostas, sem "nenhum" na lista', () => {
    expect(PERFIS.map((p) => p.id)).toEqual(['escrever', 'mundo', 'mesa'])
  })
})
