import { getSchema } from '@tiptap/core'
import { Node as PMNode } from '@tiptap/pm/model'
import { describe, expect, it } from 'vitest'
import { baseExtensions } from '../editor/extensions'
import { plainText } from '../editor/replace'
import { migrate } from './migrations'
import { sampleOf } from './sample'
import { docText } from './sceneText'
import { storedFile } from './stored'
import { saveSceneVersion } from './universe'

const schema = getSchema(baseExtensions)
const editorText = (doc: unknown) => plainText(PMNode.fromJSON(schema, doc))

describe('o texto da cena sai do documento', () => {
  it('igual ao que o editor guarda, com citação, lista, quebra de linha, separador e imagem', () => {
    const doc = {
      type: 'doc',
      content: [
        { type: 'blockquote', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'a' }, { type: 'hardBreak' }, { type: 'text', text: 'b' }] }] },
        { type: 'paragraph' },
        { type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'c', marks: [{ type: 'bold' }] }] }] }] },
        { type: 'horizontalRule' },
        { type: 'image', attrs: { src: 'x', alt: 'y' } },
        { type: 'orderedList', content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'd' }] }] }] },
      ],
    }
    expect(docText(doc as never)).toBe(editorText(doc))
    expect(docText({ type: 'doc', content: [{ type: 'paragraph' }] })).toBe('')
    expect(docText(null)).toBe('')
  })

  it('em todas as cenas dos exemplos, igual ao editor', async () => {
    for (const kind of ['oz', 'alienista'] as const) {
      const u = await sampleOf(kind)
      for (const s of u.scenes) expect(docText(s.doc), s.title).toBe(editorText(s.doc))
    }
  })

  it('o arquivo gravado não leva o texto puro nem as versões guardadas sozinhas, e abrir devolve o texto', async () => {
    let u = await sampleOf('alienista')
    const s = u.scenes[0]
    u = saveSceneVersion(u, s.id, 'Antes do fim')
    u = { ...u, scenes: u.scenes.map((x) => (x.id === s.id ? { ...x, versions: [...x.versions, { id: 'auto1', name: 'Guardada sozinha em 01/10/2026', at: '2026-10-01T10:00:00.000Z', doc: x.doc, text: x.text }] } : x)) }
    const file = JSON.parse(JSON.stringify(storedFile(u)))
    expect(file.schemaVersion).toBe(3)
    expect(file.universe.scenes.every((x: object) => !('text' in x))).toBe(true)
    expect(file.universe.scenes[0].versions.map((v: { name: string }) => v.name)).toEqual(['Antes do fim'])
    expect('text' in file.universe.scenes[0].versions[0]).toBe(false)
    const back = migrate(file).universe
    expect(back.scenes.map((x) => x.text)).toEqual(u.scenes.map((x) => docText(x.doc)))
    expect(back.scenes[0].versions[0].text).toBe(docText(s.doc))
  })

  it('um arquivo de antes (formato 2, com o texto) abre igual', async () => {
    const u = await sampleOf('alienista')
    const back = migrate(JSON.parse(JSON.stringify({ schemaVersion: 2, revision: 4, universe: u }))).universe
    expect(back.scenes.map((x) => x.text)).toEqual(u.scenes.map((x) => x.text))
  })
})
