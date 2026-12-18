import { describe, expect, it } from 'vitest'
import { ostriaUniverse } from '../model/sampleOstria'
import { didYouMean, markHit } from './search'

describe('Você quis dizer… (busca com erro de digitação)', () => {
  const u = ostriaUniverse()
  it('acha a ficha a uma ou duas letras do que se digitou, por nome, palavra ou apelido', () => {
    expect(didYouMean(u, 'cassien').map((r) => r.title)).toContain('Cassian')
    expect(didYouMean(u, 'palidu').map((r) => r.title)).toContain('Homem Pálido')
    expect(didYouMean(u, 'pale men').map((r) => r.title)).toContain('Homem Pálido')
  })
  it('não inventa: nada parecido, ou curto demais para adivinhar', () => {
    expect(didYouMean(u, 'xyzzy')).toEqual([])
    expect(didYouMean(u, 'ka')).toEqual([])
  })
})

describe('markHit e mapOfEntity (3f)', () => {
  it('marca a palavra sem acento e sem maiúscula', () => {
    expect(markHit('A Bruxa do Oeste', 'bruxa')).toEqual({ before: 'A ', hit: 'Bruxa', after: ' do Oeste' })
    expect(markHit('Água fria', 'agua')).toEqual({ before: '', hit: 'Água', after: ' fria' })
  })
  it('sem achado, devolve o texto inteiro', () => {
    expect(markHit('Nada aqui', 'zzz')).toEqual({ before: 'Nada aqui', hit: '', after: '' })
  })
})
