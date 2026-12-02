import { describe, expect, it } from 'vitest'
import { splitReveals, unmarkReveals } from './reveals'
import { joinTruth, splitTruth } from './truth'

const cena = { id: 'abc123def456', title: 'A ponte' }

describe('a verdade de uma ficha', () => {
  it('sem verdade, a descrição fica como está', () => {
    expect(splitTruth('Só um texto comum.')).toBeNull()
    expect(joinTruth('Texto.', { text: '  ', scene: cena, mask: 'x' })).toBe('Texto.')
  })

  it('escreve a verdade no fim, com a cena, e lê de volta (com a máscara)', () => {
    const d = joinTruth('Mira é órfã.', { text: 'Mira é filha de Vaelor.', scene: cena, mask: 'Mira é órfã de mãe.' })
    expect(d).toBe('Mira é órfã.\n\n[até "A ponte" #abc123]Mira é órfã de mãe.[/até][a partir de "A ponte" #abc123]Mira é filha de Vaelor.[/a partir]')
    expect(splitTruth(d)).toEqual({ body: 'Mira é órfã.', text: 'Mira é filha de Vaelor.', sceneRef: 'abc123', sceneTitle: 'A ponte', mask: 'Mira é órfã de mãe.' })
  })

  it('usa as marcações de sempre: o leitor, a wiki e o compartilhar já sabem tratar', () => {
    const d = joinTruth('Mira é órfã.', { text: 'Mira é filha de Vaelor.', scene: cena, mask: '' })
    const partes = splitReveals(d)
    expect(partes.filter((p) => p.sceneTitle !== null).map((p) => [p.sceneTitle, p.sceneRef, p.until ?? false])).toEqual([['A ponte', 'abc123', false]])
    // Quem vê tudo (autor, wiki da história toda) fica com a verdade, sem as marcas.
    expect(unmarkReveals(d)).toBe('Mira é órfã.\n\nMira é filha de Vaelor.')
  })

  it('sem cena escolhida, a verdade fica escondida do leitor até o autor escolher', () => {
    const d = joinTruth('Texto.', { text: 'Segredo.', scene: null, mask: '' })
    expect(d).toBe('Texto.\n\n[a partir de]Segredo.[/a partir]')
    expect(splitTruth(d)).toMatchObject({ text: 'Segredo.', sceneRef: null, sceneTitle: '' })
  })

  it('a verdade sozinha (descrição vazia) também vale', () => {
    const d = joinTruth('', { text: 'Tudo é um sonho.', scene: cena, mask: '' })
    expect(splitTruth(d)).toMatchObject({ body: '', text: 'Tudo é um sonho.' })
  })

  it('um trecho no meio da frase, ou que não é o último, continua texto comum', () => {
    expect(splitTruth('Ela era [a partir de "A ponte" #abc123]filha de Vaelor[/a partir].')).toBeNull()
    expect(splitTruth('[a partir de "A ponte" #abc123]Um.[/a partir]\n\nDepois, mais texto.')).toBeNull()
    expect(splitTruth('Texto. [a partir de "A ponte" #abc123]Um.[/a partir]')).toBeNull()
  })

  it('não deixa marcações escritas dentro do texto quebrarem o bloco', () => {
    const d = joinTruth('Corpo.', { text: 'Verdade [/a partir] solta', scene: cena, mask: '[até]x[/até]y' })
    expect(splitTruth(d)).toMatchObject({ text: 'Verdade  solta', mask: 'xy' })
  })
})

describe('escrever a descrição com a verdade embaixo', () => {
  it('um espaço ou uma linha nova no fim da descrição não somem (o texto vai e volta igual)', () => {
    for (const body of ['Mira é órfã. ', 'Mira é órfã.\n', 'Mira é órfã.\n\n', '  ']) {
      const d = joinTruth(body, { text: 'Verdade.', scene: cena, mask: '' })
      const volta = splitTruth(d)!
      expect(joinTruth(volta.body, { text: volta.text, scene: cena, mask: volta.mask })).toBe(d)
      if (body.trim()) expect(volta.body).toBe(body)
    }
  })
})

describe('a verdade não vaza (wiki com limite)', () => {
  it('a wiki até uma cena antes da descoberta não traz a verdade (nem no html, nem nos dados), e a de depois traz', async () => {
    const { ostriaUniverse } = await import('../model/sampleOstria')
    const { buildWiki } = await import('../export/wiki')
    const { manuscriptOrder } = await import('../model/universe')
    const u = ostriaUniverse()
    const order = manuscriptOrder(u)
    const kael = u.entities.find((e) => e.name === 'Kael')!
    const reveal = order[order.length - 1]
    const verdade = 'Kael é o herdeiro perdido de Vaelor.'
    const marcado = joinTruth(kael.description, { text: verdade, scene: reveal, mask: 'Kael é só um contrabandista.' })
    const world = { ...u, entities: u.entities.map((e) => (e.id === kael.id ? { ...e, description: marcado } : e)) }

    const antes = buildWiki(world, { upTo: order.length - 2 })
    expect(antes.html).not.toContain('herdeiro perdido')
    expect(JSON.stringify(antes.data)).not.toContain('herdeiro perdido')
    expect(antes.html).toContain('só um contrabandista')

    const depois = buildWiki(world, { upTo: order.length - 1 })
    expect(depois.html).toContain('herdeiro perdido')
    expect(depois.html).not.toContain('só um contrabandista')
  })
})
