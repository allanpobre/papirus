// @vitest-environment jsdom
import { Editor } from '@tiptap/core'
import { describe, expect, it } from 'vitest'
import { baseExtensions } from './extensions'
import { semFalaVazia } from '../logic/novela'

describe('quem fala no editor', () => {
  it('a marca sobrevive a editar o parágrafo; o parágrafo novo (Enter) nasce sem', () => {
    const content = { type: 'doc', content: [{ type: 'paragraph', attrs: { fala: 'lia' }, content: [{ type: 'text', text: '— Vem.' }] }] }
    const editor = new Editor({ extensions: baseExtensions, content })
    editor.commands.setTextSelection(4)
    editor.commands.insertContent('ha')
    editor.commands.setTextSelection(editor.state.doc.content.size - 1)
    editor.commands.splitBlock()
    editor.commands.insertContent('Outro.')
    const doc = semFalaVazia(editor.getJSON() as never) as unknown as { content: { attrs?: Record<string, unknown>; content?: { text: string }[] }[] }
    editor.destroy()
    expect(doc.content[0].attrs).toEqual({ fala: 'lia' })
    expect(doc.content[0].content?.[0].text).toContain('ha')
    expect(doc.content[1].attrs).toBeUndefined()
  })
})
