import { describe, expect, it } from 'vitest'
import { Schema, type Node as PMNode } from '@tiptap/pm/model'
import { EditorState, TextSelection } from '@tiptap/pm/state'
import { draftEntity } from '../model/universe'
import type { Entity } from '../model/schema'
import { MentionMatcher } from '../logic/detection'
import { decorateDoc, redecorate, type DetectionState } from './mention'

const schema = new Schema({
  nodes: {
    doc: { content: 'paragraph+' },
    paragraph: { content: 'text*', toDOM: () => ['p', 0] },
    text: {},
  },
})

const entity = (id: string, name: string): Entity => ({ ...draftEntity('personagem', name), id, createdAt: '', updatedAt: '' })
const matcher = new MentionMatcher([entity('d', 'Dorothy'), entity('t', 'Totó'), entity('e', 'Cidade das Esmeraldas')])

const doc = (...paras: string[]) => schema.node('doc', null, paras.map((p) => schema.node('paragraph', null, p ? [schema.text(p)] : [])))
const spans = (state: DetectionState, d: PMNode) =>
  state.decorations
    .find(0, d.content.size)
    .map((x) => `${x.from}-${x.to}:${(x as unknown as { type: { attrs: Record<string, string> } }).type.attrs['data-entity']}`)
    .sort()

/** Aplica uma edição e confere que o resultado incremental é igual ao de reler o documento inteiro. */
function check(start: PMNode, edit: (s: EditorState) => EditorState['tr']) {
  const before = EditorState.create({ schema, doc: start })
  const value: DetectionState = { matcher, decorations: decorateDoc(start, matcher) }
  const tr = edit(before)
  const after = before.apply(tr)
  const inc: DetectionState = { matcher, decorations: redecorate(before.doc, after.doc, tr.mapping, value) }
  const full: DetectionState = { matcher, decorations: decorateDoc(after.doc, matcher) }
  expect(spans(inc, after.doc)).toEqual(spans(full, after.doc))
  return spans(inc, after.doc)
}

describe('destaques dos nomes, só nos parágrafos que mudaram', () => {
  const base = doc('Dorothy morava no Kansas.', 'Totó latia.', 'Longe dali, a Cidade das Esmeraldas.')

  it('digitar uma letra no meio de um parágrafo', () => {
    check(base, (s) => s.tr.insertText('x', 3))
  })

  it('completar um nome digitando (o destaque aparece)', () => {
    const found = check(doc('Tot', 'Dorothy.'), (s) => s.tr.insertText('ó', 4))
    expect(found.some((f) => f.endsWith(':t'))).toBe(true)
  })

  it('apagar parte de um nome (o destaque some)', () => {
    const found = check(base, (s) => s.tr.delete(1, 3))
    expect(found.some((f) => f.endsWith(':d'))).toBe(false)
  })

  it('repetir uma letra igual à do lado (começo e fim do trecho se cruzam)', () => {
    check(doc('Dorothy viu Totó.'), (s) => s.tr.insertText('o', 3))
  })

  it('juntar e dividir parágrafos, colar texto com nomes', () => {
    const end1 = base.child(0).nodeSize
    check(base, (s) => s.tr.join(end1))
    check(base, (s) => s.tr.split(5))
    check(base, (s) => s.tr.insertText(' Dorothy e Totó chegaram à Cidade das Esmeraldas', end1 + 3))
  })

  it('trocar tudo (selecionar tudo e digitar)', () => {
    check(base, (s) => s.tr.setSelection(TextSelection.create(s.doc, 1, s.doc.content.size - 1)).insertText('Totó'))
  })

  it('várias edições seguidas continuam iguais a reler tudo', () => {
    let state = EditorState.create({ schema, doc: base })
    let value: DetectionState = { matcher, decorations: decorateDoc(base, matcher) }
    const edits = [(s: EditorState) => s.tr.insertText('Doro', 2), (s: EditorState) => s.tr.insertText('thy ', 6), (s: EditorState) => s.tr.delete(10, 14), (s: EditorState) => s.tr.split(4)]
    for (const edit of edits) {
      const tr = edit(state)
      const next = state.apply(tr)
      value = { matcher, decorations: redecorate(state.doc, next.doc, tr.mapping, value) }
      state = next
      expect(spans(value, state.doc)).toEqual(spans({ matcher, decorations: decorateDoc(state.doc, matcher) }, state.doc))
    }
  })
})
