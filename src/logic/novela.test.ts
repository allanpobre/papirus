import { describe, expect, it } from 'vitest'
import { createUniverse, type Entity } from '../model/universe'
import { buildOz } from '../model/sampleOz'
import { MAGICO_DE_OZ } from '../model/ozTexto'
import { buildSample } from '../model/sample'
import { ALIENISTA } from '../model/alienistaTexto'
import { MentionMatcher } from './detection'
import { quemFala, paragrafosDe, cortar, trechosDaCena, marcarFala, semFalaVazia, type Paragrafo } from './novela'
import { AMOSTRA } from './novela.amostra'

const pessoa = (id: string, name: string, aliases: string[] = []) => ({ ...createUniverse('x').entities[0], id, name, aliases, kind: 'personagem' }) as unknown as Entity

const LIA = pessoa('lia', 'Lia')
const TEO = pessoa('teo', 'Teo')
const RUI = pessoa('rui', 'Rui', ['o velho'])
const todos = [LIA, TEO, RUI]
const opcoes = (extra: Partial<Parameters<typeof quemFala>[1]> = {}) => ({ matcher: new MentionMatcher(todos), pessoas: new Set(todos.map((e) => e.id)), ...extra })
const p = (...textos: string[]): Paragrafo[] => textos.map((text) => (text === '⁂' ? { text: '', tipo: 'separador' } : { text, tipo: 'p' }))
const quem = (paras: Paragrafo[], o = opcoes()) => quemFala(paras, o).map((f) => (f.fala ? (f.speakerId ?? (f.dupla ? 'dupla' : '-')) : 'narra'))

describe('quem fala: cada regra', () => {
  it('nome no inciso, com travessão e com vírgula; quem ouve não conta', () => {
    expect(quem(p('— Vem — disse Lia.', '— A ciência, disse Teo, é tudo.'))).toEqual(['lia', 'teo'])
    expect(quem(p('— Calma — disse ela a Teo.'))).toEqual(['-'])
    expect(quem(p('— Já vou — respondeu Teo a Lia.'))).toEqual(['teo'])
  })

  it('apelido da ficha vale; sujeito sem ficha fica sem rosto', () => {
    expect(quem(p('— Bom dia — disse o velho.', '— Bom dia — disse um homem.'))).toEqual(['rui', '-'])
  })

  it('anúncio com dois-pontos e gesto no lugar do "disse"', () => {
    expect(quem(p('Lia olhou a chuva e disse:', '— Vai molhar tudo.', '— Claro — Teo sorriu. — Sempre molha.'))).toEqual(['narra', 'lia', 'teo'])
  })

  it('fala de grupo fica sem rosto e quebra a vez', () => {
    expect(quem(p('— Vem — disse Lia.', '— Viva! — gritaram todos.', '— Sério?'))).toEqual(['lia', '-', '-'])
  })

  it('conversa a dois: uma fala com nome dá o rosto das outras, para a frente e para trás', () => {
    const conversa = p('Lia encostou na pia; Teo nem tirou o casaco.', '— Você voltou cedo.', '— Choveu na serra.', '— E a encomenda?', '— Ficou no carro.', '— Teo.', '— Tá bom, eu busco.')
    expect(quem(conversa)).toEqual(['narra', 'lia', 'teo', 'lia', 'teo', 'lia', 'teo'])
  })

  it('sem nenhuma pista, a dupla fica no palco e ninguém acende; o autor marca uma e o resto acompanha', () => {
    const conversa = p('Lia encostou na pia; Teo nem tirou o casaco.', '— Você voltou cedo.', '— Choveu na serra.', '— Sério?')
    expect(quem(conversa)).toEqual(['narra', 'dupla', 'dupla', 'dupla'])
    conversa[1].fala = 'lia'
    expect(quem(conversa)).toEqual(['narra', 'lia', 'teo', 'lia'])
  })

  it('a alternância não atravessa narração nem separador, e precisa da dupla no próprio trecho', () => {
    expect(quem(p('— Vem — disse Lia.', '— Não.', '⁂', '— Vem logo.'))).toEqual(['lia', '-', 'narra', '-'])
    // Uma voz noutro trecho não faz dupla: aqui fala uma terceira pessoa, com "ele".
    expect(quem(p('— Vem — disse Lia.', '— Vou — disse Teo.', 'Rui chegou.', '— Bom, bradou ele.', '— Oi — disse Lia.'))).toEqual(['lia', 'teo', 'narra', '-', 'lia'])
  })

  it('os presentes da cena fazem a dupla', () => {
    expect(quem(p('— Você voltou cedo — disse Lia.', '— Choveu.'), opcoes({ presentes: ['lia', 'teo'] }))).toEqual(['lia', 'teo'])
  })

  it('"pensou" marca pensamento; "continuou" mantém a mesma pessoa', () => {
    const r = quemFala(p('— Vai chover — pensou Lia.', '— E muito — continuou.'), opcoes())
    expect(r.map((f) => [f.speakerId, f.pensa ?? false])).toEqual([['lia', true], ['lia', false]])
  })

  it('a marca do autor ganha de tudo, e "ninguém" tira o rosto', () => {
    const paras = p('— Vem — disse Lia.')
    paras[0].fala = 'ninguem'
    expect(quem(paras)).toEqual(['-'])
  })

  it('lê os parágrafos do documento da cena', () => {
    const doc = { type: 'doc', content: [{ type: 'paragraph', attrs: { fala: 'lia' }, content: [{ type: 'text', text: '— Oi.' }] }, { type: 'horizontalRule' }] }
    expect(paragrafosDe(doc as never)).toEqual([{ text: '— Oi.', tipo: 'p', fala: 'lia' }, { text: '', tipo: 'separador' }])
  })
})

describe('quem fala: a amostra marcada à mão (Oz e Alienista)', () => {
  const livros = { oz: buildOz(MAGICO_DE_OZ), alienista: buildSample(ALIENISTA) }
  const conta = new Map<string, { certo: number; errado: number }>()
  let semRosto = 0
  const erros: string[] = []
  for (const fala of AMOSTRA) {
    const u = livros[fala.livro]
    const cenas = u.scenes.filter((s) => s.storyId === u.stories[0].id).sort((a, b) => a.order - b.order)
    const cena = cenas[fala.cena]
    const paras = paragrafosDe(cena.doc)
    const nome = new Map(u.entities.map((e) => [e.id, e.name]))
    const r = quemFala(paras, { matcher: new MentionMatcher(u.entities), pessoas: new Set(u.entities.filter((e) => e.kind === 'personagem').map((e) => e.id)), presentes: cena.presentIds, antes: !!process.env.NOVELA_ANTES })[fala.par]
    it(`${fala.livro} ${fala.cena}:${fala.par} é a mesma fala`, () => expect(paras[fala.par].text.startsWith(fala.inicio)).toBe(true))
    if (!r.speakerId) {
      semRosto++
      continue
    }
    const c = conta.get(r.como!) ?? { certo: 0, errado: 0 }
    if (nome.get(r.speakerId) === fala.quem) c.certo++
    else {
      c.errado++
      erros.push(`${fala.livro} ${fala.cena}:${fala.par} ${r.como}: ${nome.get(r.speakerId)} (era ${fala.quem ?? 'ninguém'})`)
    }
    conta.set(r.como!, c)
  }
  const total = [...conta.values()].reduce((a, c) => ({ certo: a.certo + c.certo, errado: a.errado + c.errado }), { certo: 0, errado: 0 })

  it('rosto errado em menos de 5% das falas com rosto (plano 09, meta da fase 0)', () => {
    // Para conferir à mão: npx vitest run src/logic/novela.test.ts --reporter=verbose
    console.info('Por regra:', Object.fromEntries(conta), '| sem rosto:', semRosto, '| erros:', erros)
    expect(total.errado / (total.certo + total.errado)).toBeLessThan(0.05)
  })

  it('nenhuma regra erra 5% ou mais (com pelo menos 10 rostos)', () => {
    for (const [como, c] of conta) if (c.certo + c.errado >= 10) expect(c.errado / (c.certo + c.errado), como).toBeLessThan(0.05)
  })
})

describe('trechos da novela', () => {
  const txt = (text: string) => [{ type: 'text', text }]
  const doc = (...content: unknown[]) => ({ type: 'doc', content }) as unknown as Parameters<typeof trechosDaCena>[0]

  it('corta só no fim das frases e nunca perde texto', () => {
    const longo = Array.from({ length: 12 }, (_, i) => `Frase número ${i} um pouco comprida para encher.`).join(' ')
    const partes = cortar(longo, 120)
    expect(partes.length).toBeGreaterThan(1)
    expect(partes.join(' ')).toBe(longo)
    for (const parte of partes) expect(parte).toMatch(/\.$/)
    expect(cortar('   ')).toEqual([])
  })

  it('narração, fala com rosto, título, imagem e pausa, na ordem', () => {
    const t = trechosDaCena(
      doc(
        { type: 'heading', content: txt('Capítulo um') },
        { type: 'paragraph', content: txt('Lia chegou cedo.') },
        { type: 'paragraph', content: txt('— Vem — disse Lia.') },
        { type: 'horizontalRule' },
        { type: 'image', attrs: { src: 'data:x', alt: 'a casa' } },
        { type: 'blockquote', content: [{ type: 'paragraph', content: txt('Um bilhete.') }] },
      ),
      opcoes(),
    )
    expect(t.map((x) => x.tipo)).toEqual(['narra', 'narra', 'fala', 'pausa', 'imagem', 'narra'])
    expect(t[0]).toMatchObject({ titulo: true, text: 'Capítulo um' })
    expect(t[2]).toMatchObject({ speakerId: 'lia', como: 'inciso' })
    expect(t[4]).toMatchObject({ src: 'data:x', alt: 'a casa' })
    expect(t[5]).toMatchObject({ text: 'Um bilhete.' })
  })
})

describe('o autor corrige quem fala', () => {
  it('a marca do autor vence o palpite; "ninguem" deixa sem rosto; ficha que o leitor não vê também', () => {
    const paras: Paragrafo[] = [
      { text: '— Vem — disse Lia.', tipo: 'p', fala: 'teo' },
      { text: '— Vem — disse Lia.', tipo: 'p', fala: 'ninguem' },
      { text: '— Vem — disse Lia.', tipo: 'p', fala: 'secreto' },
    ]
    expect(quem(paras)).toEqual(['teo', '-', '-'])
  })

  it('o sujeito sem ficha vira sugestão de apelido, só com artigo definido', () => {
    const f = quemFala(p('— Pode ir — disse a mulherzinha, sorrindo.', '— Pode ir — disse o guarda alto do portão.', '— Pode ir — disse um homem.'), opcoes())
    expect(f.map((x) => x.sujeito)).toEqual(['a mulherzinha', 'o guarda alto', undefined])
    expect(f.every((x) => !x.speakerId)).toBe(true)
  })

  it('marcar e desmarcar no texto; o editor não deixa "fala: null" nos parágrafos', () => {
    const doc = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '— Oi.' }] }, { type: 'horizontalRule' }] } as never
    const marcado = marcarFala(doc, 0, 'lia') as unknown as { content: { attrs?: Record<string, unknown> }[] }
    expect(marcado.content[0].attrs).toEqual({ fala: 'lia' })
    expect(paragrafosDe(marcado as never)[0].fala).toBe('lia')
    const solto = marcarFala(marcado as never, 0, null) as unknown as { content: { attrs?: unknown }[] }
    expect(solto.content[0].attrs).toBeUndefined()
    const doEditor = { type: 'doc', content: [{ type: 'paragraph', attrs: { fala: null }, content: [] }, { type: 'blockquote', content: [{ type: 'paragraph', attrs: { fala: null, x: 1 } }] }] } as never
    expect(JSON.stringify(semFalaVazia(doEditor))).toBe('{"type":"doc","content":[{"type":"paragraph","content":[]},{"type":"blockquote","content":[{"type":"paragraph","attrs":{"x":1}}]}]}')
  })
})
