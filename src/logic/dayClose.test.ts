import { describe, expect, it } from 'vitest'
import { ostriaUniverse } from '../model/sampleOstria'
import type { Universe } from '../model/schema'
import { addToShelf, dayClose, readShelf } from './dayClose'

const NOW = new Date(2026, 11, 18, 15, 0, 0)
const AGO = new Date(2026, 5, 1, 12, 0, 0).toISOString()

/** O universo de teste com tudo "de antes", para a gente marcar só o que foi de hoje. */
function antigo(): Universe {
  const u = ostriaUniverse()
  const old = { createdAt: AGO, updatedAt: AGO }
  return {
    ...u,
    scenes: u.scenes.map((s) => ({ ...s, ...old })),
    entities: u.entities.map((e) => ({ ...e, ...old })),
    relations: u.relations.map((r) => ({ ...r, ...old })),
    events: u.events.map((e) => ({ ...e, ...old })),
  }
}

describe('Fechar o dia: o que se fez hoje', () => {
  it('um dia sem nada fica vazio', () => {
    const d = dayClose(antigo(), NOW)
    expect(d.empty).toBe(true)
    expect(d.lines).toEqual([])
    expect(d.quotes).toEqual([])
    expect(d.colorId).toBeNull()
  })

  it('conta cena, fichas novas, fichas mexidas e ligações de hoje, com rostos', () => {
    const u = antigo()
    const hoje = NOW.toISOString()
    const cena = u.scenes[0]
    const [a, b, c] = u.entities
    const rel = u.relations[0]
    const feito: Universe = {
      ...u,
      scenes: u.scenes.map((s) => (s.id === cena.id ? { ...s, updatedAt: hoje, text: 'Era uma vez um reino muito distante, onde ninguém lembrava o nome do rei. Fim.' } : s)),
      entities: u.entities.map((e) => (e.id === a.id ? { ...e, createdAt: hoje, updatedAt: hoje } : e.id === b.id ? { ...e, updatedAt: hoje } : e)),
      relations: u.relations.map((r) => (r.id === rel.id ? { ...r, createdAt: hoje, updatedAt: hoje } : r)),
    }
    const d = dayClose(feito, NOW)
    expect(d.empty).toBe(false)
    expect(d.lines.some((l) => l.startsWith('Deu vida a 1 ficha'))).toBe(true)
    expect(d.lines.some((l) => l.startsWith('Cuidou de 1 ficha'))).toBe(true)
    expect(d.lines.some((l) => l.startsWith('Ligou: '))).toBe(true)
    expect(d.lines.some((l) => l.includes(cena.title || ''))).toBe(true)
    expect(d.faceIds).toContain(a.id)
    expect(d.faceIds).toContain(b.id)
    expect(d.faceIds).not.toContain(c.id)
    expect(d.quotes[0]).toContain('Era uma vez um reino muito distante')
    expect(d.colorId).toBe(cena.placeId ?? cena.id)
  })

  it('as frases do dia só vêm de cenas de hoje, tamanho de frase, da mais recente', () => {
    const u = antigo()
    const hoje = NOW.toISOString()
    const ontem = new Date(2026, 11, 17, 10, 0, 0).toISOString()
    const [s1, s2, s3] = u.scenes
    const feito: Universe = {
      ...u,
      scenes: u.scenes.map((s) =>
        s.id === s1.id ? { ...s, updatedAt: hoje, text: 'Curta. Esta frase da primeira cena é longa o bastante para valer como frase do dia.' }
        : s.id === s2.id ? { ...s, updatedAt: hoje, text: 'A segunda cena termina com uma frase também comprida, escrita depois da primeira.' }
        : s.id === s3.id ? { ...s, updatedAt: ontem, text: 'Esta frase é de ontem e não deve aparecer nas frases do dia de hoje, de jeito nenhum.' }
        : s,
      ),
    }
    const d = dayClose(feito, NOW)
    expect(d.quotes.some((q) => q.includes('de ontem'))).toBe(false)
    expect(d.quotes.some((q) => q === 'Curta.')).toBe(false)
    expect(d.quotes.length).toBe(2)
  })

  it('um trecho de segredo nunca vira a frase do dia', () => {
    const u = antigo()
    const [s1] = u.scenes
    const feito: Universe = {
      ...u,
      scenes: u.scenes.map((s) =>
        s.id === s1.id ? { ...s, updatedAt: NOW.toISOString(), text: '[segredo] O Mágico não passa de um velho de Omaha que veio num balão. Esta frase aberta é longa o bastante para valer.' } : s,
      ),
    }
    const d = dayClose(feito, NOW)
    expect(d.quotes.some((q) => q.includes('segredo'))).toBe(false)
    expect(d.quotes.some((q) => q.includes('frase aberta'))).toBe(true)
  })
})

describe('a estante', () => {
  it('lê o que estiver guardado sem quebrar, e ordena por dia', () => {
    expect(readShelf(null)).toEqual([])
    expect(readShelf('lixo{')).toEqual([])
    expect(readShelf('{"a":1}')).toEqual([])
    const s = readShelf(JSON.stringify([{ day: '2026-12-18', words: 10 }, { day: '2026-12-01', words: 5, colorId: 'x', quote: 'q' }, { nada: 1 }]))
    expect(s.map((b) => b.day)).toEqual(['2026-12-01', '2026-12-18'])
    expect(s[1].quote).toBe('')
  })

  it('o livro do mesmo dia é trocado, não repetido, e nunca some livro', () => {
    const base = addToShelf([], { day: '2026-12-17', words: 100, colorId: null, quote: 'a' })
    const dois = addToShelf(base, { day: '2026-12-18', words: 50, colorId: null, quote: 'b' })
    const troca = addToShelf(dois, { day: '2026-12-18', words: 80, colorId: 'c', quote: 'c' })
    expect(troca).toHaveLength(2)
    expect(troca[1]).toMatchObject({ words: 80, quote: 'c' })
    expect(troca[0].day).toBe('2026-12-17')
  })

  it('o livro pronto fica ao lado do livro do dia, sem trocá-lo, e a marca sobrevive a guardar e ler', () => {
    const dia = addToShelf([], { day: '2026-12-18', words: 50, colorId: null, quote: '' })
    const pronto = addToShelf(dia, { day: '2026-12-18', words: 38186, colorId: 'livro', quote: '', done: true })
    expect(pronto).toHaveLength(2)
    expect(pronto.filter((b) => b.done)).toHaveLength(1)
    // O mesmo livro pronto no mesmo dia não se repete.
    expect(addToShelf(pronto, { day: '2026-12-18', words: 40000, colorId: 'livro', quote: '', done: true, bookId: 'livro' })).toHaveLength(3)
    const mesmo = addToShelf([], { day: '2026-12-18', words: 38186, colorId: 'a', quote: '', done: true, bookId: 'a' })
    expect(addToShelf(mesmo, { day: '2026-12-18', words: 40000, colorId: 'a', quote: '', done: true, bookId: 'a' })).toHaveLength(1)
    // Dois livros diferentes prontos no mesmo dia ficam os dois.
    expect(addToShelf(mesmo, { day: '2026-12-18', words: 9000, colorId: 'b', quote: '', done: true, bookId: 'b' })).toHaveLength(2)
    const volta = readShelf(JSON.stringify(pronto))
    expect(volta.filter((b) => b.done)).toHaveLength(1)
    expect(volta.find((b) => !b.done)?.done).toBeUndefined()
  })
})
