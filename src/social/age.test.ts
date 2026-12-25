import { expect, it } from 'vitest'
import { ageFrom, ageToStore, readAge } from './age'

const hoje = new Date(2026, 11, 25)

it('a idade conta o dia do aniversário', () => {
  expect(ageFrom(25, 12, 2010, hoje)).toBe(16)
  expect(ageFrom(26, 12, 2010, hoje)).toBe(15)
  expect(ageFrom(1, 1, 1980, hoje)).toBe(46)
  // 29 de fevereiro: num ano sem o dia 29, só no 1º de março.
  expect(ageFrom(29, 2, 2008, new Date(2026, 1, 28))).toBe(17)
  expect(ageFrom(29, 2, 2008, new Date(2026, 2, 1))).toBe(18)
})

it('data que não existe, do futuro ou impossível não vale', () => {
  for (const [d, m, a] of [[31, 2, 2000], [0, 5, 2000], [1, 13, 2000], [26, 12, 2026], [1, 1, 1899], [1, 1, 99], [NaN, 1, 2000]]) expect(ageFrom(d, m, a, hoje)).toBeNull()
})

it('guarda só a resposta; quem não podia é perguntado de novo depois de seis meses', () => {
  expect(ageToStore(true, hoje)).toBe('pode')
  expect(ageToStore(false, hoje)).toBe('nao:2026-12-25')
  expect(readAge('pode', hoje)).toBe('pode')
  expect(readAge('nao:2026-12-25', hoje)).toBe('nao')
  expect(readAge('nao:2026-12-25', new Date(2027, 6, 1))).toBeNull()
  for (const x of [undefined, null, '', 'nao', true, 'nao:ontem']) expect(readAge(x, hoje)).toBeNull()
})
