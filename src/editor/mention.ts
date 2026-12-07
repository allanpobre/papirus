import { Extension, Mark, mergeAttributes } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import type { Mapping } from '@tiptap/pm/transform'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import type { Node as PMNode } from '@tiptap/pm/model'
import { MentionMatcher } from '../logic/detection'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    mention: {
      /** Liga a seleção atual a uma ficha. */
      setMention: (entityId: string) => ReturnType
      unsetMention: () => ReturnType
    }
    detection: {
      setMatcher: (matcher: MentionMatcher | null) => ReturnType
    }
  }
}

/**
 * Menção confirmada pelo autor: um trecho do texto ligado a uma ficha.
 * Fica salva no documento e acompanha o texto quando ele muda.
 */
export const Mention = Mark.create({
  name: 'mention',
  inclusive: false,
  excludes: '',

  addAttributes() {
    return {
      entityId: {
        default: null,
        parseHTML: (el) => el.getAttribute('data-entity'),
        renderHTML: (attrs) => ({ 'data-entity': attrs.entityId }),
      },
    }
  },

  parseHTML() {
    return [{ tag: 'span[data-entity].mention' }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes({ class: 'mention' }, HTMLAttributes), 0]
  },

  addCommands() {
    return {
      setMention:
        (entityId) =>
        ({ commands }) =>
          commands.setMark(this.name, { entityId }),
      unsetMention:
        () =>
        ({ commands }) =>
          commands.unsetMark(this.name),
    }
  },
})

export interface DetectionState {
  matcher: MentionMatcher | null
  decorations: DecorationSet
}

const detectionKey = new PluginKey<DetectionState>('detection')

/**
 * Destaca discretamente os nomes de fichas conhecidas. É só visual: nada é
 * salvo no texto e nada vira fato. O autor pode desligar nas configurações.
 */
export const Detection = Extension.create({
  name: 'detection',

  addCommands() {
    return {
      setMatcher:
        (matcher) =>
        ({ tr, dispatch }) => {
          if (dispatch) dispatch(tr.setMeta(detectionKey, matcher))
          return true
        },
    }
  },

  addProseMirrorPlugins() {
    return [
      new Plugin<DetectionState>({
        key: detectionKey,
        state: {
          init: (): DetectionState => ({ matcher: null, decorations: DecorationSet.empty }),
          apply(tr, value, old, state) {
            const meta = tr.getMeta(detectionKey) as MentionMatcher | null | undefined
            if (meta !== undefined) return { matcher: meta, decorations: decorateDoc(state.doc, meta) }
            if (!tr.docChanged) return value
            return { matcher: value.matcher, decorations: redecorate(old.doc, state.doc, tr.mapping, value) }
          },
        },
        props: {
          decorations: (state) => detectionKey.getState(state)?.decorations,
        },
      }),
    ]
  },
})

/** Os destaques do documento inteiro (ao abrir a cena ou quando os nomes das fichas mudam). */
export function decorateDoc(doc: PMNode, matcher: MentionMatcher | null): DecorationSet {
  if (!matcher || matcher.isEmpty) return DecorationSet.empty
  const decorations: Decoration[] = []
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true
    decorations.push(...blockDecorations(node, pos, matcher))
    return false
  })
  return DecorationSet.create(doc, decorations)
}

function blockDecorations(node: PMNode, pos: number, matcher: MentionMatcher): Decoration[] {
  const { text, positions } = blockText(node, pos + 1)
  return matcher.find(text).map((m) =>
    Decoration.inline(positions[m.from], positions[m.to - 1] + 1, {
      class: 'detected',
      'data-entity': m.entityId,
    }),
  )
}

/**
 * A cada tecla, só os parágrafos que mudaram são lidos de novo; o resto dos destaques só anda junto com o texto.
 * Antes, o capítulo inteiro era relido a cada letra (num capítulo longo, no celular, pesava em cada tecla).
 */
export function redecorate(before: PMNode, doc: PMNode, mapping: Mapping, value: DetectionState): DecorationSet {
  const matcher = value.matcher
  if (!matcher || matcher.isEmpty) return DecorationSet.empty
  const start = before.content.findDiffStart(doc.content)
  if (start === null) return value.decorations.map(mapping, doc)
  const end = before.content.findDiffEnd(doc.content)
  // O trecho mudado no texto novo (com folga quando o começo e o fim se cruzam, como ao repetir uma letra).
  const from = Math.max(0, Math.min(start, end?.b ?? start))
  const to = Math.min(doc.content.size, Math.max(start, end?.b ?? start, from + 1))
  let set = value.decorations.map(mapping, doc)
  const fresh: Decoration[] = []
  doc.nodesBetween(from, to, (node, pos) => {
    if (!node.isTextblock) return true
    set = set.remove(set.find(pos, pos + node.nodeSize))
    fresh.push(...blockDecorations(node, pos, matcher))
    return false
  })
  return set.add(doc, fresh)
}

/** Texto de um bloco e a posição no documento de cada caractere. */
export function blockText(node: PMNode, start: number) {
  let text = ''
  const positions: number[] = []
  node.forEach((child, offset) => {
    if (child.isText) {
      for (let i = 0; i < child.text!.length; i++) positions.push(start + offset + i)
      text += child.text
    } else {
      positions.push(start + offset)
      text += '\n'
    }
  })
  return { text, positions }
}
