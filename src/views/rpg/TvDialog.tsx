import { Copy, Radio, Send, Settings, Tv } from 'lucide-react'
import type { Group } from '../../model/schema'
import { tvLink, tvWindowUrl } from '../../share/server'
import { canOpenTvWindow, tvSender } from '../../share/tvWindow'
import { useWorkspace } from '../../state/workspace'
import { Modal } from '../../ui/Modal'
import { useMediaQuery } from '../../ui/useMediaQuery'
import { useMesaLink } from './useMesaLink'

/** Pôr a sessão na TV: uma janela neste computador, ou o link em outro aparelho ligado a ela. */
export function TvDialog({ group, onClose }: { group: Group; onClose: () => void }) {
  const { go, toast } = useWorkspace()
  const m = useMesaLink(group)
  const phone = useMediaQuery('(max-width: 760px)')
  const link = m.link ? tvLink(m.link) : ''
  const canShare = typeof navigator !== 'undefined' && 'share' in navigator

  const open = () => {
    const w = window.open(tvWindowUrl(location.href, group.id, tvSender(), m.link || undefined), 'papirus-tv', 'popup,width=1280,height=720')
    if (!w) return toast('O navegador não deixou abrir a janela. Permita janelas do Papirus e tente de novo.', { tone: 'erro' })
    w.focus()
    onClose()
  }
  const copy = () =>
    navigator.clipboard.writeText(link).then(
      () => toast('Link da TV copiado'),
      () => toast('Não deu para copiar. Selecione o link e copie.', { tone: 'erro' }),
    )

  return (
    <Modal title="Mostrar na TV" size="md" onClose={onClose}>
      <p>A cena, o grupo, a luta e as cartas reveladas, bem grandes, para a mesa inteira ver. A TV mostra só o que os jogadores podem saber: o roteiro, as notas e os segredos ficam com você.</p>
      {!phone && canOpenTvWindow() && (
        <section className="tv-jeito" aria-labelledby="tv-aqui">
          <h3 id="tv-aqui">TV ligada neste computador</h3>
          <p className="small">Abra a janela, arraste para a TV e clique em “Tela cheia”. Deixe o Papirus aberto aqui. Funciona sem internet.</p>
          <button type="button" className="btn btn-primary" onClick={open}>
            <Tv size={16} /> Abrir a janela da TV
          </button>
        </section>
      )}
      <section className="tv-jeito" aria-labelledby="tv-fora">
        <h3 id="tv-fora">{phone ? 'No navegador da TV ou de um computador ligado a ela' : 'TV em outro aparelho'}</h3>
        {!m.server ? (
          <>
            <p className="small">
              {phone ? 'Do celular, a TV abre por um link, e o Papirus precisa de um servidor (Supabase, plano grátis), configurado uma vez. Sem ele, use um computador ligado à TV.' : 'Para abrir em outro aparelho, o Papirus precisa de um servidor (Supabase, plano grátis), configurado uma vez.'}
            </p>
            <button type="button" className="btn btn-sm" onClick={() => go('config', 'servidor')}>
              <Settings size={14} /> Configurar o servidor
            </button>
          </>
        ) : !m.share ? (
          <>
            <p className="small">A TV abre por um link, como o celular dos jogadores.</p>
            <button type="button" className="btn btn-sm" disabled={m.starting} onClick={() => void m.start()}>
              <Radio size={15} /> {m.starting ? 'Criando o link…' : 'Criar o link do grupo'}
            </button>
            {m.sync?.state === 'erro' && (
              <p className="notice notice-error small" role="alert">
                {m.sync.error}
              </p>
            )}
          </>
        ) : (
          <>
            <p className="small">Abra este link no navegador da TV, ou num computador ligado a ela. Ninguém precisa entrar em conta nenhuma.</p>
            <label htmlFor="tv-link" className="sr-only">
              Link da TV
            </label>
            <input id="tv-link" className="input input-sm" readOnly value={link} onFocus={(e) => e.target.select()} />
            <div className="inline-fields">
              <button type="button" className="btn btn-sm" onClick={() => void copy()}>
                <Copy size={14} /> Copiar o link
              </button>
              {canShare && (
                <button type="button" className="btn btn-sm" onClick={() => void navigator.share({ title: `TV: ${group.name}`, url: link }).catch(() => undefined)}>
                  <Send size={14} /> Enviar
                </button>
              )}
            </div>
          </>
        )}
      </section>
    </Modal>
  )
}
