import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { autoScrollSpeed } from '../logic/autoScroll'
import { moveScene, placeScene } from '../model/universe'
import { useWorkspace } from '../state/workspace'

export interface SceneDrag {
  id: string
  story: string | null
  before: string | null
}

/**
 * Arrastar uma cena pela alça (mouse ou dedo): diz onde ela vai cair e solta lá. Serve ao Mural (cartões em grade) e à
 * Lista (`axis: 'y'`). Os grupos são `[data-group]`, as cenas `[data-scene]`, e o quadro que rola tem `.scene-board`.
 */
export function useSceneDrag(axis: 'x' | 'y') {
  const { update } = useWorkspace()
  const [drag, setDrag] = useState<SceneDrag | null>(null)
  const target = (x: number, y: number): { story: string | null; before: string | null } | null => {
    const el = document.elementFromPoint(x, y)
    const card = el?.closest<HTMLElement>('[data-scene]')
    const group = el?.closest<HTMLElement>('[data-group]')
    if (!group) return null
    const story = group.dataset.group === '' ? null : group.dataset.group!
    if (!card) {
      if (axis === 'x') return { story, before: null }
      // Na Lista, o vão entre as linhas (e o título do livro) vale pela próxima cena abaixo do dedo; sem nenhuma, é o fim.
      const below = [...group.querySelectorAll<HTMLElement>('[data-scene]')].find((c) => {
        const b = c.getBoundingClientRect()
        return y < b.top + b.height / 2
      })
      return { story, before: below?.dataset.scene ?? null }
    }
    const box = card.getBoundingClientRect()
    const after = axis === 'x' ? x > box.left + box.width / 2 : y > box.top + box.height / 2
    // A próxima cena na ordem da história (os atos podem estar em colunas separadas).
    const cards = [...group.querySelectorAll<HTMLElement>('[data-scene]')]
    const sib = cards[cards.indexOf(card) + 1]
    const next = after ? (sib?.dataset.scene ?? null) : card.dataset.scene!
    return { story, before: next }
  }
  const end = () => {
    setDrag(null)
    point.current = null
  }
  // Perto da borda de cima ou de baixo, a tela rola sozinha enquanto o dedo segura o cartão (senão, no celular, não dá para
  // levar uma cena para longe: arrastando, a página não rola). O alvo é refeito a cada quadro, com o dedo parado.
  const point = useRef<{ x: number; y: number } | null>(null)
  const start = useRef({ x: 0, y: 0 })
  const targetRef = useRef(target)
  useEffect(() => {
    targetRef.current = target
  })
  const dragging = drag !== null
  useEffect(() => {
    if (!dragging) return
    let frame = 0
    const tick = () => {
      const p = point.current
      if (p) {
        const board = document.querySelector<HTMLElement>('.scene-board')
        const scroller = board ? scrollParent(board) : null
        if (scroller) {
          const box = scroller === document.scrollingElement ? { top: 0, bottom: innerHeight } : scroller.getBoundingClientRect()
          // Em cima, o começo da área; embaixo, o que sobra acima da barra do celular.
          const top = Math.max(box.top, 0)
          const bottom = Math.min(box.bottom, document.querySelector('.rail-phone')?.getBoundingClientRect().top ?? innerHeight)
          const speed = autoScrollSpeed(p.y, top, bottom)
          if (speed) {
            scroller.scrollBy(0, speed)
            const t = targetRef.current(p.x, p.y)
            if (t) setDrag((d) => (d && (t.story !== d.story || t.before !== d.before) ? { ...d, ...t } : d))
          }
        }
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [dragging])

  /** O que a alça de uma cena precisa: `next` é a cena seguinte (onde ela já está). No teclado, as setas movem. */
  const handle = (id: string, story: string | null, next: string | null) => ({
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
      point.current = { x: e.clientX, y: e.clientY }
      start.current = point.current
      setDrag({ id, story, before: next })
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (!drag) return
      point.current = { x: e.clientX, y: e.clientY }
      const t = target(e.clientX, e.clientY)
      if (t && (t.story !== drag.story || t.before !== drag.before)) setDrag({ ...drag, ...t })
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      if (drag) {
        // Onde o dedo saiu, e não onde a tela tinha desenhado: soltando rápido, o último movimento ainda não apareceu.
        const moved = point.current && (point.current.x !== start.current.x || point.current.y !== start.current.y)
        const to = { ...drag, ...(moved ? target(e.clientX, e.clientY) : null) }
        update((u) => placeScene(u, to.id, to.story, to.before))
      }
      end()
    },
    onPointerCancel: end,
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      const by = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : 0
      if (!by) return
      e.preventDefault()
      update((u) => moveScene(u, id, by))
    },
  })
  return { drag, handle }
}

/** O elemento que rola com a página (o primeiro pai com rolagem; senão, a própria página). */
function scrollParent(el: HTMLElement): HTMLElement {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY
    if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight) return p
  }
  return (document.scrollingElement as HTMLElement) ?? document.documentElement
}
