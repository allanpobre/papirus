import { Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Library } from '../persistence/repository'
import type { ServerConfig } from '../share/server'
import { Field } from '../ui/bits'
import { bringHome, canDeleteAccount, deleteAccount } from './deleteAccount'

/** Apagar a conta, na aba Conta. Sem o script do servidor, mostra a quem pedir. */
export function DeleteAccount({ library, server, user, onDone }: { library: Library | null; server: ServerConfig; user: { id: string; email?: string }; onDone: () => void }) {
  const [can, setCan] = useState<boolean | null>(null)
  const [open, setOpen] = useState(false)
  const [keep, setKeep] = useState(true)
  const [typed, setTyped] = useState('')
  const [step, setStep] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let off = false
    void canDeleteAccount(server).then((ok) => !off && setCan(ok))
    return () => {
      off = true
    }
  }, [server])

  if (can === null) return null
  if (!can)
    return (
      <p className="muted tiny">
        Quer apagar a conta?{' '}
        <a href="../privacidade/#contato" target="_blank" rel="noreferrer">
          Peça por aqui
        </a>
        .
      </p>
    )
  if (!open)
    return (
      <button type="button" className="btn btn-ghost btn-sm account-signout" onClick={() => setOpen(true)}>
        <Trash2 size={14} aria-hidden="true" /> Apagar a conta…
      </button>
    )

  // Conta sem e-mail à vista (rara): a palavra no lugar.
  const word = user.email ?? 'apagar'
  const matches = typed.trim().toLowerCase() === word.toLowerCase()
  const run = async () => {
    setError(null)
    try {
      if (keep && library) {
        setStep('Trazendo tudo para este aparelho…')
        await bringHome(library, server, user.id)
      }
      setStep('Apagando a conta…')
      await deleteAccount(server, user.id)
      onDone()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setStep(null)
    }
  }

  return (
    <form
      className="account-delete"
      aria-labelledby="apagar-conta"
      onSubmit={(e) => {
        e.preventDefault()
        if (matches && !step) void run()
      }}
    >
      <h4 id="apagar-conta">Apagar a conta</h4>
      <p className="small">
        <strong>Não tem volta.</strong> Somem da nuvem os seus universos, as imagens, os links, o perfil, os livros da estante, os amigos, os comentários, os desafios que você criou e os treinos. Quem lia pelos seus links deixa de ler, e as
        imagens que você pôs em universos de outras pessoas somem de lá.
      </p>
      <label className="check small">
        <input type="checkbox" checked={keep} disabled={!!step} onChange={(e) => setKeep(e.target.checked)} /> Antes, trazer para este aparelho o que está na conta
      </label>
      <p className="muted small">{keep ? 'Os universos continuam neste aparelho, sem conta.' : 'O que só está na conta some para sempre. O que já está neste aparelho fica.'}</p>
      <Field label={`Para confirmar, escreva ${word}`}>
        {(id) => <input id={id} className="input" autoComplete="off" autoCapitalize="none" spellCheck={false} disabled={!!step} value={typed} onChange={(e) => setTyped(e.target.value)} />}
      </Field>
      {error && (
        <p className="notice notice-error small" role="alert">
          {error}
        </p>
      )}
      <p className="small muted" role="status">
        {step}
      </p>
      <div className="account-delete-actions">
        <button type="submit" className="btn btn-danger" disabled={!matches || !!step}>
          <Trash2 size={16} aria-hidden="true" /> Apagar a conta de vez
        </button>
        <button type="button" className="btn btn-ghost" disabled={!!step} onClick={() => setOpen(false)}>
          Cancelar
        </button>
      </div>
    </form>
  )
}
