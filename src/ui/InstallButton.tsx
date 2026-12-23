import { Download, Share } from 'lucide-react'
import { useState, useSyncExternalStore } from 'react'
import { useAccount } from '../account/auth'
import { canInstall, install, isInstalled, isIos, subscribeInstall } from '../pwa'

/**
 * "Instalar o app": aparece só quando o navegador oferece (Chrome, Edge, Android).
 * No iPhone/iPad, explica o caminho pelo menu Compartilhar e, se já há o que perder (`hasData`), manda guardar antes:
 * lá o app instalado começa vazio. Já instalado, some.
 */
export function InstallButton({ className = 'btn btn-ghost btn-sm', hasData = false }: { className?: string; hasData?: boolean }) {
  const { user } = useAccount()
  const available = useSyncExternalStore(subscribeInstall, canInstall)
  const [iosHelp, setIosHelp] = useState(false)
  if (isInstalled()) return null
  if (available)
    return (
      <button type="button" className={className} onClick={() => void install()}>
        <Download size={15} /> Instalar o app
      </button>
    )
  if (!isIos()) return null
  return (
    <>
      <button type="button" className={className} aria-expanded={iosHelp} onClick={() => setIosHelp(!iosHelp)}>
        <Download size={15} /> Instalar o app
      </button>
      {iosHelp && (
        <p className="small muted install-help">
          {hasData && !user && (
            <>
              <strong>Antes, entre com uma conta ou baixe uma cópia de cada universo:</strong> na Tela de Início o app começa vazio e não enxerga o que está no Safari.{' '}
            </>
          )}
          No Safari, toque em <Share size={13} aria-label="Compartilhar" /> e depois em “Adicionar à Tela de Início”.{user && ' Lá, entre com a mesma conta: o app instalado começa vazio.'}
        </p>
      )}
    </>
  )
}
