import { Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { authClient, useAccount } from '../account/auth'
import { auRequests, isMissing, openWorldsOf, setWorldOpen, type AURequest } from '../social/community'
import { profilesByIds, type Profile } from '../social/social'
import { useCommunityAge } from '../social/useCommunityAge'
import { useWorkspace } from '../state/workspace'
import { ShareSection } from './ShareSection'

/**
 * Pedidos de AU pelo perfil: o autor abre este mundo a pedidos (aparece em "Mundos abertos a AU"
 * no perfil dele) e responde a quem pediu. Aceitar convida a pessoa com "Pode ver e criar um AU".
 */
export function AURequests({
  busy,
  onPending,
  beforeOpen,
  onAccept,
  onDecline,
}: {
  busy: boolean
  /** Quantos pedidos esperam resposta (a janela mostra o número na aba). */
  onPending: (n: number) => void
  /** Antes de abrir o mundo a pedidos: ele precisa estar na nuvem. */
  beforeOpen: () => Promise<void>
  onAccept: (r: AURequest) => void
  onDecline: (r: AURequest) => void
}) {
  const { universe } = useWorkspace()
  const { user, server } = useAccount()
  const [open, setOpen] = useState<boolean | null>(null)
  const [pending, setPending] = useState<AURequest[]>([])
  const [people, setPeople] = useState<Map<string, Profile>>(new Map())
  const [missing, setMissing] = useState(false)
  const [nonce, setNonce] = useState(0)
  const userId = user?.id
  const allowed = useCommunityAge().answer === 'pode'

  useEffect(() => {
    if (!userId || !server) return
    let off = false
    void (async () => {
      try {
        const sb = await authClient(server)
        const [worlds, reqs] = await Promise.all([openWorldsOf(sb, userId), auRequests(sb, userId)])
        const list = reqs.toMe.filter((r) => r.universe_id === universe.id && r.status === 'pendente')
        const who = await profilesByIds(sb, list.map((r) => r.requester))
        if (off) return
        setOpen(worlds.some((w) => w.universe_id === universe.id))
        setPending(list)
        onPending(list.length)
        setPeople(who)
      } catch (err) {
        if (!off) setMissing(isMissing(err))
      }
    })()
    return () => {
      off = true
    }
  }, [userId, server, universe.id, nonce, busy, onPending])

  // Pelo perfil é pela Comunidade, que tem idade mínima; o que já estava aberto continua à mão, para poder fechar.
  if (missing || open === null || !userId || !server || (!allowed && !open && !pending.length)) return null
  return (
    <ShareSection
      id="share-au-pedidos"
      title="Pedidos de AU pelo perfil"
      icon={<Sparkles size={14} aria-hidden="true" />}
      summary={pending.length ? `${pending.length} ${pending.length === 1 ? 'pedido esperando' : 'pedidos esperando'}` : open ? 'Aceitando pedidos' : 'Desligado'}
      openOnPhone={pending.length > 0}
    >
      <label className="toggle small">
        <input
          type="checkbox"
          role="switch"
          checked={open}
          onChange={(e) => {
            const on = e.target.checked
            setOpen(on)
            void (on ? beforeOpen() : Promise.resolve())
              .then(() => authClient(server))
              .then((sb) => setWorldOpen(sb, userId, universe, on))
              .then(() => setNonce((n) => n + 1))
              .catch(() => setOpen(!on))
          }}
        />
        <span className="toggle-track" aria-hidden="true" />
        <span>Aceitar pedidos de AU pelo meu perfil</span>
      </label>
      <p className="muted tiny">
        {open
          ? `“${universe.name}” aparece em “Mundos abertos a AU” no seu perfil. Quem tem conta pede; você aceita ou não. Os segredos nunca vão.`
          : 'Ligado, o mundo aparece no seu perfil e qualquer pessoa com conta pode pedir para criar um AU, sem você precisar saber o e-mail dela.'}
      </p>
      {pending.length > 0 && (
        <ul className="au-list" aria-label="Pedidos esperando resposta">
          {pending.map((r) => {
            const who = people.get(r.requester)
            return (
              <li key={r.requester}>
                <span>
                  <strong>{who ? who.name || `@${who.handle}` : r.requester_email}</strong>
                  {r.message && <span className="small muted"> “{r.message}”</span>}
                </span>
                <span className="inline-fields">
                  <button type="button" className="btn btn-sm btn-primary" disabled={busy} onClick={() => onAccept(r)}>
                    Aceitar
                  </button>
                  <button type="button" className="btn btn-sm btn-ghost" disabled={busy} onClick={() => onDecline(r)}>
                    Recusar
                  </button>
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </ShareSection>
  )
}
