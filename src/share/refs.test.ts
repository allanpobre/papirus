import { describe, expect, it } from 'vitest'
import { buildWiki } from '../export/wiki'
import { ostriaUniverse } from '../model/sampleOstria'
import { readerCopy } from './readerCopy'

describe('referências das fichas: só do autor', () => {
  it('nunca vão na cópia de leitura (com ou sem segredos) nem na wiki', () => {
    const u = ostriaUniverse()
    const kael = u.entities.find((e) => e.name === 'Kael')!
    const withRefs = {
      ...u,
      entities: u.entities.map((e) =>
        e.id === kael.id
          ? { ...e, refs: [{ id: 'r1', kind: 'obra' as const, title: 'Arya Stark', image: null, url: '', text: 'A fúria quieta', took: ['personalidade'], notThis: 'Não é nobre' }] }
          : e,
      ),
    }
    for (const show of [false, true]) {
      const copy = readerCopy(withRefs, show)
      expect(copy.entities.find((e) => e.id === kael.id)?.refs).toBeUndefined()
      expect(JSON.stringify(copy)).not.toContain('Arya Stark')
    }
    const { html } = buildWiki(withRefs, { upTo: null, images: new Map() })
    expect(html).not.toContain('Arya Stark')
    expect(html).not.toContain('A fúria quieta')
  })
})

describe('fases planejadas: só do autor', () => {
  it('não vão na cópia de leitura nem na wiki; as de cena ficam', () => {
    const u = ostriaUniverse()
    const kael = u.entities.find((e) => e.name === 'Kael')!
    const cena = u.scenes[0].id
    const fase = (id: string, sceneId: string | null, name: string) => ({ id, sceneId, name, cause: '', nameNow: '', summary: '', image: null, fields: [] })
    const comFases = { ...u, entities: u.entities.map((e) => (e.id === kael.id ? { ...e, phases: [fase('a', cena, 'Escrita'), fase('b', null, 'Rei do porto secreto')] } : e)) }
    for (const show of [false, true]) {
      const phases = readerCopy(comFases, show).entities.find((e) => e.id === kael.id)?.phases ?? []
      expect(phases.map((p) => p.id)).toEqual(['a'])
    }
    expect(buildWiki(comFases, { upTo: null, images: new Map() }).html).not.toContain('Rei do porto secreto')
  })
})

describe('colar uma referência', () => {
  it('endereço vira link, frase longa ou entre aspas vira trecho, nome curto vira outra obra', async () => {
    const { guessRef } = await import('../views/ReferencesView')
    expect(guessRef('https://a.b/c')?.kind).toBe('link')
    expect(guessRef('“Ninguém lembra.”')).toMatchObject({ kind: 'trecho', text: 'Ninguém lembra.' })
    expect(guessRef('Uma frase bem comprida que alguém copiou de um livro qualquer')?.kind).toBe('trecho')
    expect(guessRef('Arya Stark')).toMatchObject({ kind: 'obra', title: 'Arya Stark' })
    expect(guessRef('   ')).toBeNull()
  })
})

describe('quem fala (novela): marca de ficha secreta não sai', () => {
  it('a cópia de leitura tira a marca que aponta para ficha secreta e mantém as outras', () => {
    const u = ostriaUniverse()
    const secreto = u.entities.find((e) => e.canon === 'secreto')!
    const kael = u.entities.find((e) => e.name === 'Kael')!
    const sc = u.scenes[0]
    const doc = {
      type: 'doc' as const,
      content: [
        { type: 'paragraph', attrs: { fala: secreto.id }, content: [{ type: 'text', text: '— Oi.' }] },
        { type: 'paragraph', attrs: { fala: kael.id }, content: [{ type: 'text', text: '— Oi.' }] },
      ],
    }
    const copy = readerCopy({ ...u, scenes: u.scenes.map((s) => (s.id === sc.id ? { ...s, doc } : s)) }, false)
    const txt = JSON.stringify(copy.scenes.find((s) => s.id === sc.id)!.doc)
    expect(txt).not.toContain(secreto.id)
    expect(txt).toContain(kael.id)
  })
})

describe('a cópia do leitor não tira blocos da cena', () => {
  it('um parágrafo todo [segredo] fica vazio, mas no mesmo lugar (a correção de quem fala usa a posição)', () => {
    const u = ostriaUniverse()
    const sc = u.scenes[0]
    const doc = {
      type: 'doc' as const,
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: '[segredo]Tudo escondido.[/segredo]' }] },
        { type: 'paragraph', content: [{ type: 'text', text: '— Oi.' }] },
      ],
    }
    const copy = readerCopy({ ...u, scenes: u.scenes.map((s) => (s.id === sc.id ? { ...s, doc } : s)) }, false)
    const c = copy.scenes.find((s) => s.id === sc.id)!.doc.content!
    expect(c).toHaveLength(2)
    expect(JSON.stringify(c[1])).toContain('— Oi.')
  })
})
