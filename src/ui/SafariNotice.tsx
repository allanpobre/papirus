import { FileUp, LogIn, X } from 'lucide-react'
import { useState } from 'react'
import { useAccount } from '../account/auth'
import { isInstalled, isIos } from '../pwa'
import { isLocalOnly } from '../model/sample'
import type { Universe } from '../model/schema'
import { recall, remember } from '../state/prefs'
import { useWorkspace } from '../state/workspace'

/*
 * No iPhone e no iPad, o Safari apaga o que um site guardou se ele passar 7 dias sem ser aberto. O app instalado na
 * Tela de Início fica livre disso, mas tem um espaço só dele: começa vazio e não enxerga o que está no Safari.
 * Por isso a ordem é: primeiro guardar (conta ou cópia), depois instalar. O aviso antigo mandava instalar direto, e
 * a pessoa podia achar que perdeu tudo; a chave é nova para quem viu aquele aviso ler este também.
 */
// Um aviso por universo: a cópia de um não guarda os outros.
const key = (id: string) => `aviso-safari-guardar:${id}`
const EMPTY_KEY = 'aviso-app-vazio'

const device = () => (/ipad/i.test(navigator.userAgent) || navigator.platform === 'MacIntel' ? 'iPad' : 'iPhone')

/** O aviso do Safari ainda não foi visto (o convite da nuvem, com os mesmos botões, espera a vez dele). */
export const safariNoticePending = (id: string) => isIos() && !isInstalled() && recall(key(id)) !== 'visto'

/** Já há o que perder: uma cena escrita, uma ficha do mundo, uma ficha de jogo ou uma sessão preparada. */
const hasContent = (u: Universe) => u.scenes.some((s) => s.text.trim()) || u.entities.length > 0 || u.sheets.length > 0 || u.sessions.some((s) => s.prep.trim() || s.log.length > 0)

/** No Safari, no Início (da escrita, do Mundo ou da Mesa) de um universo com conteúdo e sem conta: guardar antes de instalar. Aparece uma vez em cada universo. */
export function SafariNotice() {
  const { user } = useAccount()
  const { universe, readOnly, downloadBackup, openAccount } = useWorkspace()
  const [open, setOpen] = useState(() => safariNoticePending(universe.id))
  if (!open || user || readOnly || isLocalOnly(universe) || !hasContent(universe)) return null
  const close = () => {
    remember(key(universe.id), 'visto')
    setOpen(false)
  }
  return (
    <div className="notice safari-notice" role="note" aria-label={`Seu texto no ${device()}`}>
      <p>
        <strong>Neste {device()}, o Safari pode apagar o que fica só aqui</strong> se você passar 7 dias sem abrir o Papirus. Guarde na sua conta ou baixe uma cópia.
      </p>
      <p className="small">Vai pôr o Papirus na Tela de Início? Guarde antes: lá o app começa vazio e não enxerga o que está no Safari.</p>
      <span className="safari-notice-actions">
        <button type="button" className="btn btn-sm btn-primary" onClick={openAccount}>
          Guardar na minha conta
        </button>
        <button
          type="button"
          className="btn btn-sm"
          onClick={async () => {
            // Só some com a cópia feita: se falhar, o aviso continua (e a tela diz que não deu).
            if (await downloadBackup()) close()
          }}
        >
          Baixar uma cópia
        </button>
      </span>
      <button type="button" className="btn-icon btn-sm safari-notice-x" aria-label="Fechar o aviso" onClick={close}>
        <X size={14} />
      </button>
    </div>
  )
}

/** No app instalado, ainda sem nada: de onde vem o vazio, e como trazer o que ficou no Safari. */
export function InstalledEmptyNotice({ onAccount, onImport }: { onAccount: () => void; onImport: () => void }) {
  const { user } = useAccount()
  const [closed, setClosed] = useState(() => recall(EMPTY_KEY) === 'visto')
  if (closed || user || !isIos() || !isInstalled()) return null
  return (
    <div className="notice safari-notice" role="note" aria-label="Já escrevia no Safari?">
      <p>
        <strong>Já escrevia no Safari? O seu texto não sumiu.</strong> Este app começa vazio porque não enxerga o que ficou lá.
      </p>
      <p className="small">Abra o Papirus no Safari e, lá, entre com uma conta ou baixe uma cópia de cada universo (em Ajustes e dados). Depois, volte aqui:</p>
      <span className="safari-notice-actions">
        <button type="button" className="btn btn-sm btn-primary" onClick={onAccount}>
          <LogIn size={14} aria-hidden="true" /> Entrar na minha conta
        </button>
        <button type="button" className="btn btn-sm" onClick={onImport}>
          <FileUp size={14} aria-hidden="true" /> Trazer a cópia
        </button>
      </span>
      <button
        type="button"
        className="btn-icon btn-sm safari-notice-x"
        aria-label="Fechar o aviso"
        onClick={() => {
          remember(EMPTY_KEY, 'visto')
          setClosed(true)
        }}
      >
        <X size={14} />
      </button>
    </div>
  )
}
