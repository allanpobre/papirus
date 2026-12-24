import { Check, Copy } from 'lucide-react'
import { useEffect, useState } from 'react'

/** Copia a rolagem para colar no chat do grupo. O próprio botão diz se deu certo (o celular do jogador não tem avisos). */
export function CopyRoll({ text, what, className = '' }: { text: string; /** Para quem ouve a tela: qual rolagem. */ what: string; className?: string }) {
  const [state, setState] = useState<'copiado' | 'erro' | null>(null)
  useEffect(() => {
    if (!state) return
    const t = setTimeout(() => setState(null), 2500)
    return () => clearTimeout(t)
  }, [state])
  const label = state === 'copiado' ? 'Copiado' : state === 'erro' ? 'Não deu para copiar' : `Copiar para o chat: ${what}`
  return (
    <button
      type="button"
      className={`btn-icon btn-sm copy-roll ${className}`}
      aria-label={label}
      title={state ? label : 'Copiar para o chat (Discord, WhatsApp)'}
      onClick={() => {
        // Sem conexão segura, o navegador não oferece a área de transferência.
        void Promise.resolve()
          .then(() => navigator.clipboard.writeText(text))
          .then(
            () => setState('copiado'),
            () => setState('erro'),
          )
      }}
    >
      {state === 'copiado' ? <Check size={15} /> : <Copy size={15} />}
    </button>
  )
}
