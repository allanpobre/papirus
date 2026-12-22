import { ChevronRight } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Modal } from '../ui/Modal'
import { useMediaQuery } from '../ui/useMediaQuery'

interface Props {
  /** O nome do cartão ("Pergunta do dia"): na linha do celular, no alto da folha e para quem ouve a tela. */
  title: string
  /** O que se lê na linha do celular, antes de abrir. */
  hint: string
  className: string
  /** Já respondido: no celular a folha fecha e a linha só conta o que ficou. */
  done?: boolean
  children: ReactNode
}

/**
 * A sugestão do dia, no Início. No computador, o cartão inteiro; no celular, uma linha que abre o cartão numa folha,
 * para o Início caber numa tela (plano 12).
 */
export function DayCard({ title, hint, className, done, children }: Props) {
  const narrow = useMediaQuery('(max-width: 760px)')
  const [open, setOpen] = useState(false)
  if (!narrow) {
    return (
      <section className={className} aria-label={title}>
        {children}
      </section>
    )
  }
  if (done) {
    return (
      <section className="day-line" aria-label={title}>
        <p className="day-line-done" role="status">
          {hint}
        </p>
      </section>
    )
  }
  return (
    <section className="day-line" aria-label={title}>
      <DayLine title={title} hint={hint} opens onClick={() => setOpen(true)} />
      {open && (
        <Modal title={title} size="sm" className="day-sheet" onClose={() => setOpen(false)}>
          <div className={className}>{children}</div>
        </Modal>
      )}
    </section>
  )
}

/** A linha tocável da sugestão, no celular. */
export function DayLine({ title, hint, opens, onClick }: { title: string; hint: string; opens?: boolean; onClick: () => void }) {
  return (
    <button type="button" className="day-line-btn" aria-haspopup={opens ? 'dialog' : undefined} onClick={onClick}>
      <span className="day-line-text">
        <strong>{title}</strong>
        <span>{hint}</span>
      </span>
      <ChevronRight size={18} aria-hidden="true" />
    </button>
  )
}
