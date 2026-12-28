import { MoreHorizontal } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

/**
 * Botão "⋯" com ações menos usadas, para a barra não ficar cheia de ícones.
 * Fecha ao clicar fora ou com Esc. `children` recebe uma função para fechar.
 */
export function MoreMenu({
  label,
  children,
  button,
  buttonClass = 'btn-icon',
  popClass,
}: {
  label: string
  children: (close: () => void) => ReactNode
  /** O que o botão mostra (padrão: "⋯", só com o rótulo para leitores de tela). */
  button?: ReactNode
  buttonClass?: string
  /** Classe extra do painel (ex.: um painel mais largo, com controles). */
  popClass?: string
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const pop = useRef<HTMLDivElement>(null)
  // No celular, um botão perto da borda abria o painel para fora da tela (o "Baixar" do livro): empurra de volta.
  useLayoutEffect(() => {
    const el = pop.current
    if (!open || !el) return
    el.style.translate = ''
    const { left, right } = el.getBoundingClientRect()
    const width = document.documentElement.clientWidth
    const shift = left < 8 ? 8 - left : right > width - 8 ? width - 8 - right : 0
    if (shift) el.style.translate = `${shift}px 0`
  }, [open])
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])
  return (
    <div className="more-menu" ref={ref}>
      <button type="button" className={buttonClass} aria-label={button ? undefined : label} title={label} aria-expanded={open} onClick={() => setOpen(!open)}>
        {button ?? <MoreHorizontal size={18} />}
      </button>
      {open && (
        <div ref={pop} className={`more-menu-pop${popClass ? ` ${popClass}` : ''}`} role="group" aria-label={label}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  )
}
