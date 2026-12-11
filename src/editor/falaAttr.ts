import { Extension } from '@tiptap/core'

/**
 * Quem fala num parágrafo, quando o autor corrigiu na novela visual (plano 09, fase 2):
 * o id da ficha ou `ninguem`. Mora no próprio parágrafo, então acompanha o texto quando
 * ele muda de lugar, e juntar fichas troca o id sozinho. O editor só precisa conhecer o
 * atributo para não apagá-lo ao editar; ao partir o parágrafo (Enter), o novo nasce sem.
 */
export const FalaAttr = Extension.create({
  name: 'fala',
  addGlobalAttributes() {
    return [
      {
        types: ['paragraph'],
        attributes: {
          fala: {
            default: null,
            keepOnSplit: false,
            parseHTML: (el) => el.getAttribute('data-fala'),
            renderHTML: (attrs) => (attrs.fala ? { 'data-fala': attrs.fala } : {}),
          },
        },
      },
    ]
  },
})
