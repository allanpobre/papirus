import { CornerDownRight, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { movedHintOn, type MovedId } from '../novidades/moved'
import { remember } from '../state/prefs'

/** A dica de "mudou de lugar" no lugar antigo (o registro e as regras estão em `novidades/moved.ts`). */
export function MovedHint({ id, children, action }: { id: MovedId; children: ReactNode; action?: { label: string; run: () => void } }) {
  const [on, setOn] = useState(() => movedHintOn(id))
  if (!on) return null
  const close = () => {
    remember(`mudou:${id}`, 'visto')
    setOn(false)
  }
  return (
    <p className="moved-hint small" role="note">
      <CornerDownRight size={14} aria-hidden="true" />
      <span className="moved-hint-text">{children}</span>
      {action && (
        <button
          type="button"
          className="link-btn"
          onClick={() => {
            close()
            action.run()
          }}
        >
          {action.label}
        </button>
      )}
      <button type="button" className="btn-icon btn-xs moved-hint-close" aria-label="Fechar a dica" onClick={close}>
        <X size={13} />
      </button>
    </p>
  )
}
