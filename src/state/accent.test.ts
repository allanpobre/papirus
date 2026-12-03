import { describe, expect, it } from 'vitest'
import { accentAttr, cleanAccent } from './prefs'

// As nove cores de destaque de antes viraram três temas (03/12/2026): ninguém fica com um valor que não existe mais.
describe('temas de cores', () => {
  it('a viridiana (o padrão de antes, de quem nunca escolheu) e as quentes vão para o Vinho e ouro', () => {
    for (const v of ['viridiana', 'vinho', 'rosa', 'violeta', 'terracota', 'ocre']) expect(cleanAccent(v)).toBe('vinho')
  })
  it('as frias vão para a Noite', () => {
    for (const v of ['azul', 'turquesa', 'grafite']) expect(cleanAccent(v)).toBe('noite')
  })
  it('os três de agora ficam como estão, e valor estranho (de outra versão) cai no padrão', () => {
    expect(cleanAccent('floresta')).toBe('floresta')
    expect(cleanAccent('noite')).toBe('noite')
    expect(cleanAccent('arco-íris')).toBe('vinho')
    expect(cleanAccent(undefined)).toBe('vinho')
    expect(cleanAccent(7)).toBe('vinho')
  })
  it('o padrão não marca a página; os outros marcam com o próprio nome', () => {
    expect(accentAttr('vinho')).toBeNull()
    expect(accentAttr('floresta')).toBe('floresta')
    expect(accentAttr('noite')).toBe('noite')
  })
})
