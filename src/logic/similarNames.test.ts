import { describe, expect, it } from 'vitest'
import { similarNames, similarTo } from './similarNames'

describe('nomes parecidos', () => {
  it('uma letra a mais, a menos ou trocada em nomes de 5 letras ou mais', () => {
    expect(similarNames('Waterbloom', 'Waterloom')).toBe(true)
    expect(similarNames('Soli’Ka', 'Soli’Kaa')).toBe(true)
    expect(similarNames('Kraag', 'Kraga')).toBe(true) // letras de lugar trocado
    expect(similarNames('Vangouver', 'Vancouver')).toBe(true)
  })

  it('o mesmo nome (acento, maiúscula, espaço) não é "parecido": é igual', () => {
    expect(similarNames('Ostria', 'ostria')).toBe(false)
    expect(similarNames('Élfica', 'Elfica')).toBe(false)
    expect(similarNames('Nova Gyudenvän', 'Nova Gyudenvan')).toBe(false)
  })

  it('nomes curtos não entram: uma letra muda tudo', () => {
    expect(similarNames('Mira', 'Lira')).toBe(false)
    expect(similarNames('Odo', 'Ode')).toBe(false)
  })

  it('números diferentes separam ("Ato 1" e "Ato 2")', () => {
    expect(similarNames('Capítulo 1', 'Capítulo 2')).toBe(false)
    expect(similarNames('Ato 10', 'Ato 11')).toBe(false)
  })

  it('nomes longos aceitam duas letras de diferença; nomes bem diferentes nunca', () => {
    expect(similarNames('Laboratórios de Anomalias', 'Laboratorios de Anomalas')).toBe(true) // acento e uma letra
    expect(similarNames('Divino Panteão', 'Divino Pantano')).toBe(true)
    expect(similarNames('Malkai', 'Nihi Obsidiana')).toBe(false)
  })

  it('devolve o primeiro parecido da lista', () => {
    expect(similarTo('Waterbloom', ['Viana', 'Waterloom', 'Vangouver'])).toBe('Waterloom')
    expect(similarTo('Waterbloom', ['Viana', 'Vangouver'])).toBeUndefined()
  })
})
