import { describe, expect, it } from 'vitest'
import { sceneWithoutSecrets } from './readerCopy'

const t = (text: string, ...marks: string[]) => ({ type: 'text', text, ...(marks.length ? { marks: marks.map((type) => ({ type })) } : {}) })
const p = (...content: object[]) => ({ type: 'paragraph', content })
const limpa = (...content: object[]) => {
  const { doc } = sceneWithoutSecrets({ text: 'x [segredo]y[/segredo]', doc: { type: 'doc', content } })
  return { doc: doc as { content: object[] }, json: JSON.stringify(doc) }
}

describe('segredo que atravessa o documento', () => {
  it('de um parágrafo a outro: os do meio ficam vazios, no mesmo lugar, e as imagens somem', () => {
    const { doc, json } = limpa(p(t('Antes. [segredo]Era ele')), p(t('o pai de Kaya')), { type: 'image', attrs: { src: 'foto-secreta' } }, p(t('o tempo todo.[/segredo] Depois.')), p(t('Fim.')))
    expect(json).not.toMatch(/Era ele|pai|foto-secreta|tempo|segredo/)
    expect(json).toMatch(/Antes\./)
    expect(json).toMatch(/Depois\./)
    expect(doc.content).toHaveLength(5)
  })

  it('com quebra de linha e negrito no meio, e com a própria marca partida pelo negrito', () => {
    expect(limpa(p(t('A [segredo]um '), t('dois', 'bold'), { type: 'hardBreak' }, t('três[/segredo] B'))).json).not.toMatch(/um|dois|três|segredo/)
    expect(limpa(p(t('A [seg'), t('redo]oculto', 'bold'), t('[/segredo] B'))).json).not.toMatch(/oculto|redo/)
  })

  it('marca aberta sem fechar esconde só até o fim do parágrafo, mesmo com quebra de linha', () => {
    const { json } = limpa(p(t('A [segredo]um'), { type: 'hardBreak' }, t('dois')), p(t('Outro.')))
    expect(json).not.toMatch(/um|dois/)
    expect(json).toMatch(/Outro/)
  })

  it('um segredo dentro de outro esconde até o fim do de fora', () => {
    const { json } = limpa(p(t('A [segredo]um [segredo]dois[/segredo] três')), p(t('quatro[/segredo] B')))
    expect(json).not.toMatch(/um|dois|três|quatro/)
    expect(json).toMatch(/B/)
  })

  it('marcas que não casam escondem de mais, nunca de menos', () => {
    const { json } = limpa(p(t('A [segredo]um')), p(t('[segredo]dois [segredo]três[/segredo] quatro[/segredo] B')))
    expect(json).not.toMatch(/um|dois|três|quatro/)
    expect(json).toMatch(/B/)
  })

  it('o texto puro esconde o mesmo que o documento', () => {
    const doc = { type: 'doc', content: [p(t('[segredo]um'), { type: 'hardBreak' }, t('dois'))] }
    expect(sceneWithoutSecrets({ text: '[segredo]um\ndois', doc }).text).toBe('')
  })

  it('tudo secreto: sobram parágrafos vazios, sem texto nenhum', () => {
    expect(limpa(p(t('[segredo]a')), p(t('b[/segredo]'))).doc.content).toEqual([p(), p()])
    expect(limpa({ type: 'paragraph' }, p(t('Oi [segredo]a[/segredo]'))).doc.content).toHaveLength(2)
  })
})
