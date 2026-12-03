import { describe, expect, it } from 'vitest'
import { GUIDES, sectionOf, tipOfTheDay } from './guides'
import { rollIdea } from './ideas'
import { sectionsFor } from './look'

describe('Oficina', () => {
  it('tem gêneros, técnicas, arquétipos e guias de mestre, todos completos', () => {
    for (const sec of ['genero', 'tecnica', 'arquetipos', 'mestre'] as const) expect(GUIDES.some((g) => sectionOf(g) === sec)).toBe(true)
    expect(new Set(GUIDES.map((g) => g.id)).size).toBe(GUIDES.length)
    for (const g of GUIDES) {
      expect(g.works.length, g.id).toBeGreaterThanOrEqual(3)
      expect(g.exercises.length, g.id).toBeGreaterThanOrEqual(2)
      expect(new Set(g.exercises.map((e) => e.title)).size, g.id).toBe(g.exercises.length)
    }
  })

  it('os arquétipos trazem um papel por lição, e a prateleira de mestre vem primeiro só para quem mestra', () => {
    const titulos = (id: string) => GUIDES.find((g) => g.id === id)!.works.map((w) => w.title)
    expect(titulos('arquetipos')).toEqual(['O herói', 'O mentor', 'O guardião do limiar', 'O arauto', 'O aliado'])
    expect(titulos('oposicao')).toEqual(['A sombra', 'O trapaceiro', 'O camaleão', 'Razões da sombra', 'Obstáculos que crescem'])
    expect(GUIDES.filter((g) => sectionOf(g) === 'arquetipos').map((g) => g.id)).toEqual(['arquetipos', 'oposicao'])
    expect(sectionsFor(false).map((s) => s.id)).toEqual(['genero', 'tecnica', 'arquetipos', 'mestre'])
    expect(sectionsFor(true).map((s) => s.id)).toEqual(['mestre', 'genero', 'tecnica', 'arquetipos'])
    // Os exemplos vêm dos dois livros do app.
    const texto = GUIDES.filter((g) => sectionOf(g) === 'arquetipos').flatMap((g) => g.works.map((w) => w.text)).join(' ')
    expect(texto).toMatch(/Dorothy/)
    expect(texto).toMatch(/Bacamarte/)
  })

  it('a dica do dia de quem mestra vem dos guias da mesa', () => {
    expect(sectionOf(tipOfTheDay('mestrar').guide)).toBe('mestre')
    expect(['fantasia', 'fundamentos']).toContain(tipOfTheDay('fantasia').guide.id)
  })

  it('o gerador junta quatro peças numa frase', () => {
    let n = 0
    const rand = () => ((n = (n * 7 + 3) % 10) / 10)
    const w = rollIdea('escrita', rand)
    expect(w.parts.map((p) => p.label)).toEqual(['Quem', 'Quer', 'Mas', 'Onde'])
    expect(w.sentence).toMatch(/ quer .+, mas .+\. [A-Z]/)
    const m = rollIdea('mesa', rand)
    expect(m.parts[0].label).toBe('Quem pede')
    expect(m.sentence).toContain('pede ao grupo para')
  })
})
