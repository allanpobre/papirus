import { describe, expect, it } from 'vitest'
import { addScene, createUniverse, insert, updateScene } from '../model/universe'
import type { SceneDoc } from '../model/schema'
import { defaultDesign } from './bookDesign'
import { postChapters } from './postText'

const p = (...content: object[]) => ({ type: 'paragraph', content })
const t = (text: string, ...marks: string[]) => ({ type: 'text', text, marks: marks.map((type) => ({ type })) })
const doc = (...content: object[]) => ({ type: 'doc', content }) as unknown as SceneDoc

function livro() {
  const [u0, story] = insert(createUniverse('Maré'), 'stories', { title: 'Maré Baixa', synopsis: '', order: 0 } as never)
  const [u1, a] = addScene(u0, story.id, 'A porta')
  const [u2, b] = addScene(u1, story.id, 'O barco')
  const da = doc(p(t('Ela '), t('abriu', 'italic'), t(' a porta & '), t('saiu', 'bold', 'comment'), t('.')), p(), { type: 'horizontalRule' }, p(t('O mar foi. [segredo]Era o pai.[/segredo]')), { type: 'image', attrs: { src: 'x' } })
  const u3 = updateScene(u2, a.id, { doc: da, text: 'Ela abriu a porta & saiu.\nO mar foi. [segredo]Era o pai.[/segredo]' })
  return updateScene(u3, b.id, { doc: doc(p(t('Fim.'))), text: 'Fim.' })
}

describe('copiar para postar', () => {
  it('um capítulo por cena, com a formatação, as separações e sem segredo', () => {
    const [um, dois] = postChapters(livro(), { ...defaultDesign(), chapterUnit: 'cena' })
    expect(um.title).toContain('A porta')
    expect(um.html).toContain('<p>Ela <em>abriu</em> a porta &amp; <strong>saiu</strong>.</p>')
    expect(um.html).toContain('* * *')
    expect(um.plain).toMatch(/^Ela abriu a porta & saiu\.\n\n\* \* \*\n\nO mar foi\.\s*$/)
    expect(um.html + um.plain).not.toMatch(/segredo|pai/)
    expect(um.images).toBe(1)
    expect(dois.plain).toBe('Fim.')
  })

  it('listas dentro de listas ficam uma por linha, e a cena sem nome não vira título', () => {
    const [u, s] = addScene(createUniverse('Maré'), null)
    const li = (...content: object[]) => ({ type: 'listItem', content })
    const lista = { type: 'bulletList', content: [li(p(t('Armas')), { type: 'bulletList', content: [li(p(t('Espada'))), li(p(t('Arco')))] })] }
    const [um] = postChapters(updateScene(u, s.id, { doc: doc(lista), text: 'Armas Espada Arco' }), defaultDesign())
    expect(um.plain).toBe('• Armas\n\n• Espada\n\n• Arco')
    expect(um.title).not.toContain('Nova cena')
    expect(postChapters(livro(), { ...defaultDesign(), chapterTitles: false })[0].title).not.toContain('A porta')
  })

  it('quando o capítulo é a história inteira, as cenas se separam', () => {
    const [um, ...resto] = postChapters(livro(), { ...defaultDesign(), chapterUnit: 'historia' })
    expect(resto).toHaveLength(0)
    expect(um.plain).toMatch(/\n\n\* \* \*\n\nFim\.$/)
  })
})
