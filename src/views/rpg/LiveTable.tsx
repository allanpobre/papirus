import { Copy, ExternalLink, Inbox, Play, Radio, Send, Settings, UserPlus, Users } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Group, Session } from '../../model/schema'
import { patch } from '../../model/universe'
import { draftRecap, partyOf, playedLog, sessionName, sessionSummary } from '../../rpg/sessionLife'
import { autoScenery, beatScenery } from '../../rpg/scenery'
import { roadOf, starsOf } from '../../rpg/road'
import { currentBeat, sceneAhead } from '../../rpg/stage'
import { useTablePresence } from '../../share/presence'
import { useWorkspace } from '../../state/workspace'
import { Field, YearInput } from '../../ui/bits'
import { Cenario } from '../../ui/Cenario'
import { Modal } from '../../ui/Modal'
import { NightNumbers } from '../../ui/NightNumbers'
import { trapFocus } from '../../ui/trapFocus'
import { useBackLayer } from '../../ui/useBackLayer'
import { RecapEditor } from './Journal'
import { PlaceStop, RoadMap, StarsAndWishes } from './Road'
import { AttendanceFaces } from './Attendance'
import { useMesaLink } from './useMesaLink'

/** Os jogadores com o Codex aberto agora, pelo personagem que escolheram. */
export function PresenceList({ groupId, empty }: { groupId: string; empty?: string }) {
  const people = useTablePresence(groupId)
  if (!people.length) return empty ? <p className="muted small presence-empty">{empty}</p> : null
  return (
    <ul className="presence" aria-label="Conectados agora">
      {people.map((p, i) => (
        <li key={p.name ?? `alguem-${i}`} className={`presence-chip${p.name ? '' : ' is-unknown'}`}>
          <span className="presence-dot" aria-hidden="true" />
          {p.name ?? 'Alguém escolhendo o personagem'}
          {p.count > 1 && <span className="muted tiny"> ×{p.count}</span>}
        </li>
      ))}
    </ul>
  )
}

/** O que mostrar para convidar: o link e o QR, ou o caminho para ligar o Codex ao vivo. */
export function InvitePanel({ group, compact = false }: { group: Group; compact?: boolean }) {
  const { go } = useWorkspace()
  const m = useMesaLink(group)
  const canShare = typeof navigator !== 'undefined' && 'share' in navigator
  // O botão de criar some quando o link fica pronto: o foco passa para "Copiar o link".
  const copyButton = useRef<HTMLButtonElement>(null)
  const [created, setCreated] = useState(false)
  useEffect(() => {
    if (created && m.share) copyButton.current?.focus()
  }, [created, m.share])

  if (!m.server)
    return (
      <div className="invite">
        <p className="small">Os jogadores entram por um link no celular, sem conta. Para isso, o Papirus precisa de um servidor (Supabase, plano grátis), configurado uma vez.</p>
        <button type="button" className="btn btn-sm" onClick={() => go('config', 'servidor')}>
          <Settings size={14} /> Configurar o servidor
        </button>
      </div>
    )

  if (!m.share)
    return (
      <div className="invite">
        <p className="small">Crie o link da mesa: cada jogador abre no celular, escolhe o personagem e acompanha a sessão ao vivo. Não precisa de conta.</p>
        <button type="button" className="btn btn-primary" disabled={m.starting} onClick={() => void m.start().then((ok) => ok && setCreated(true))}>
          <Radio size={15} /> {m.starting ? 'Criando o link…' : 'Criar o link do grupo'}
        </button>
        {m.sync?.state === 'erro' && (
          <p className="notice notice-error small" role="alert">
            {m.sync.error}
          </p>
        )}
      </div>
    )

  return (
    <div className={`invite is-on${compact ? ' is-compact' : ''}`}>
      <div className="invite-qr" role="img" aria-label="QR code do link para os jogadores" dangerouslySetInnerHTML={{ __html: m.qr }} />
      <div className="invite-side">
        <p className="small">Aponte a câmera do celular para o código, ou mande o link. Cada jogador escolhe o seu personagem.</p>
        <div className="share-link">
          <label htmlFor={`convite-${group.id}`} className="sr-only">
            Link para os jogadores
          </label>
          <input id={`convite-${group.id}`} className="input input-sm" readOnly value={m.link} onFocus={(e) => e.target.select()} />
        </div>
        <div className="inline-fields">
          <button ref={copyButton} type="button" className="btn btn-sm btn-primary" onClick={() => void m.copy()}>
            <Copy size={14} /> Copiar o link
          </button>
          {canShare && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => void navigator.share({ title: `Grupo: ${group.name}`, text: `Entre no grupo “${group.name}” no Papirus:`, url: m.link }).catch(() => undefined)}
            >
              <Send size={14} /> Enviar
            </button>
          )}
          {!compact && (
            <a className="btn btn-sm btn-ghost" href={m.link} target="_blank" rel="noreferrer">
              <ExternalLink size={14} /> Abrir como jogador
            </a>
          )}
        </div>
      </div>
    </div>
  )
}

/** A janela de convite, aberta pelo botão "Convidar" do alto da mesa. */
export function InviteDialog({ group, onClose }: { group: Group; onClose: () => void }) {
  // Sem servidor, ninguém tem como entrar: a lista de quem está conectado só confundia.
  const { server } = useMesaLink(group)
  return (
    <Modal title="Convidar jogadores" size="md" onClose={onClose} help="convidar">
      <InvitePanel group={group} />
      {server && (
        <section className="invite-who" aria-labelledby="convite-quem">
          <h3 id="convite-quem" className="section-label">
            <Users size={14} aria-hidden="true" /> Conectados agora
          </h3>
          <PresenceList groupId={group.id} empty={group.share ? 'Ninguém entrou ainda. Quem abrir o link aparece aqui.' : 'Quando o link estiver criado, quem entrar aparece aqui.'} />
        </section>
      )}
    </Modal>
  )
}

/** No alto da mesa: quem está online e o botão de convidar, sempre à vista. */
export function MesaPresence({ group, onInvite }: { group: Group; onInvite: () => void }) {
  const people = useTablePresence(group.id)
  return (
    <div className="mesa-presence">
      {people.length > 0 && (
        <span className="mesa-presence-who">
          <Users size={14} aria-hidden="true" />
          {/* No alto do celular cabe só o número; os nomes seguem para leitores de tela e em Convidar. */}
          <span className="mesa-presence-count" aria-hidden="true">
            {people.length}
          </span>
          <ul className="mesa-presence-list" aria-label="Conectados agora">
            {people.slice(0, 4).map((p, i) => (
              <li key={p.name ?? `alguem-${i}`} className="mesa-presence-chip">
                <span className="presence-dot" aria-hidden="true" />
                {p.name ?? 'alguém'}
              </li>
            ))}
            {people.length > 4 && <li className="mesa-presence-more">e mais {people.length - 4}</li>}
          </ul>
        </span>
      )}
      <button type="button" className={`btn btn-sm mesa-invite${people.length ? ' btn-ghost' : ' btn-primary'}`} aria-label={people.length ? 'Convidar' : 'Convidar jogadores'} onClick={onInvite}>
        <UserPlus size={15} /> <span className="mesa-invite-label">{people.length ? 'Convidar' : 'Convidar jogadores'}</span>
      </button>
    </div>
  )
}

const ago = (iso: string | null, now: number) => {
  if (!iso) return ''
  const min = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000))
  return min < 1 ? 'agora' : min < 60 ? `há ${min} min` : `há ${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}`
}

/** "Sessão 2 · A Torre · há 25 min", no alto da mesa enquanto a sessão está em andamento. */
export function LiveSessionPill({ session }: { session: Session }) {
  const name = sessionName(session.number, session.title)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [])
  return (
    <span className="mesa-live" role="status">
      <span className="mesa-live-dot" aria-hidden="true" />
      <span>
        Sessão {session.number} ao vivo{name ? ` · ${name}` : ''}
        {session.startedAt && <span className="mesa-live-time"> · começou {ago(session.startedAt, now)}</span>}
      </span>
    </span>
  )
}

/** A cortina da abertura e do fim: a tela inteira no clima da mesa, com o foco preso nela. */
function Curtain({ labelledBy, end = false, stage, onClose, children }: { labelledBy: string; end?: boolean; /** O cenário atrás da abertura. */ stage?: ReactNode; onClose: () => void; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null)
  useBackLayer(onClose)
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    // O foco vai para o botão principal sem rolar: o título, lá em cima, é o primeiro que se vê.
    root.current?.querySelector<HTMLElement>('[data-curtain-go]')?.focus({ preventScroll: true })
    return () => previous?.focus?.()
  }, [])
  return (
    <div
      ref={root}
      className={`session-opening${end ? ' is-end' : ''}${stage ? ' is-palco' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          onClose()
        }
        if (e.key === 'Tab') trapFocus(e, root.current)
      }}
    >
      {stage}
      <div className="session-opening-inner">{children}</div>
    </div>
  )
}

const customTitle = (s: Session) => sessionName(s.number, s.title)

/** O que dá para contar da última vez: o resumo que o mestre escreveu ou as últimas notas. Nunca o preparo, que é segredo dele. */
function lastTime(previous: Session | undefined): string {
  if (!previous) return ''
  const notes = draftRecap(previous).split('\n').filter((l) => !/^(Cena: |Relógio )/.test(l))
  return previous.recap.trim() || notes.slice(-3).join('\n')
}

/**
 * A abertura da sessão (protótipo "A sessão como palco"): "Da última vez…" em tela cheia, para ler em voz alta, com
 * os rostos do grupo. Fecha com "Começar a jogar".
 */
export function SessionOpening({ group, session, previous, onClose }: { group: Group; session: Session; previous: Session | undefined; onClose: () => void }) {
  const { universe } = useWorkspace()
  const people = useTablePresence(group.id).length
  const title = customTitle(session)
  const told = lastTime(previous)
  const first = sceneAhead(session)
  const back = first ? beatScenery(universe, first) : { scenery: autoScenery(title ?? '', session.strongStart), image: null }

  return (
    <Curtain labelledBy="abertura-titulo" onClose={onClose} stage={<Cenario scenery={back.scenery} image={back.image} className="palco-fundo is-abertura" />}>
      <div className="abre-alto">
        <p className="session-opening-kicker">
          {group.name} · Sessão {session.number}
        </p>
        <h2 id="abertura-titulo" className={told ? 'abre-nome' : 'palco-titulo'}>
          {title ?? 'A sessão começou'}
        </h2>
      </div>
      {told && (
        <section className="abre-antes" aria-labelledby="abertura-antes">
          <h3 id="abertura-antes" className="palco-titulo">
            Da última vez…
          </h3>
          <p className="abre-texto" tabIndex={0}>
            {told}
          </p>
        </section>
      )}
      {partyOf(universe, group.id).length > 0 && (
        <>
          <AttendanceFaces session={session} group={group} />
          <p className="abre-dica">Alguém não veio? Toque no rosto.</p>
        </>
      )}
      <details className="abre-celulares">
        <summary>
          <Users size={16} aria-hidden="true" /> {people ? `${people} ${people === 1 ? 'celular' : 'celulares'} na mesa` : 'Chamar os jogadores para o celular'}
        </summary>
        <PresenceList groupId={group.id} empty={group.share ? 'Ninguém entrou ainda. Mostre o código para o grupo:' : undefined} />
        <InvitePanel group={group} compact />
      </details>
      <button type="button" data-curtain-go className="btn btn-primary btn-lg session-opening-go" onClick={onClose}>
        <Play size={18} /> Começar a jogar
      </button>
    </Curtain>
  )
}

/** O fim da sessão: quanto durou, o que rolou e para onde foi o registro. */
export function SessionClosing({ group, session, onClose }: { group: Group; session: Session; onClose: () => void }) {
  const { universe, go, readOnly, update } = useWorkspace()
  const [now] = useState(() => Date.now())
  const sum = sessionSummary(universe, session, now)
  const sent = playedLog(session).length > 0
  const title = customTitle(session)
  const road = roadOf(universe, group.id).map
  const moment = starsOf(session)[0]
  const beat = currentBeat(session) ?? session.beats.at(-1)
  const back = beat ? beatScenery(universe, beat) : { scenery: autoScenery(title ?? '', session.strongStart), image: null }
  const count = (n: number, one: string, many: string) => (n ? [`${n} ${n === 1 ? one : many}`] : [])
  const kept = [...count(sum.notes, 'nota', 'notas'), ...count(sum.rolls, 'rolagem', 'rolagens')].join(' e ')

  return (
    <Curtain labelledBy="fim-titulo" end onClose={onClose} stage={<Cenario scenery={back.scenery} image={back.image} className="palco-fundo is-abertura is-fim" />}>
      <p id="fim-titulo" className="session-opening-kicker">
        Fim da sessão {session.number}
        {title && ` · ${title}`}
      </p>
      <h2 className="palco-titulo">Até a próxima.</h2>
      {road && <RoadMap map={road.map} points={road.points} last={session.number} />}
      <NightNumbers minutes={sum.minutes} scenes={sum.scenes} found={sum.revelations} />
      {moment && (
        <figure className="noite-momento">
          <figcaption>O momento da noite</figcaption>
          <blockquote>“{moment.text}”</blockquote>
        </figure>
      )}
      <p className="session-opening-note">
        {sent ? `O registro inteiro${kept ? ` (${kept})` : ''} foi para Ideias: revise com calma e transforme o que aconteceu em fatos do mundo.` : 'Nada foi anotado nesta sessão.'}
        {group.share && ' Os celulares do grupo já sabem que a sessão terminou.'}
      </p>
      {/* A sessão fecha pelo que foi bom: as estrelas e os desejos vêm antes do registro (plano 11, 12.4). */}
      <StarsAndWishes session={session} />
      {/* O que aconteceu: fica na sessão, entra na Linha do tempo e no "Aparece em" das fichas citadas. */}
      {!readOnly && (
        <section className="session-opening-card session-what" aria-labelledby="fim-o-que">
          <h3 id="fim-o-que" className="session-what-title">
            O que aconteceu?
          </h3>
          <p className="muted small">Em poucas linhas. Entra no “Aparece em” das fichas citadas e, com o ano no mundo, na Linha do tempo. Os jogadores só veem se você publicar.</p>
          <RecapEditor session={session} />
          <PlaceStop session={session} />
          <Field label="Ano no mundo">{(id) => <YearInput id={id} value={session.worldYear} onChange={(v) => update((u) => patch(u, 'sessions', session.id, { worldYear: v }))} />}</Field>
        </section>
      )}
      <div className="session-opening-actions">
        {sent && (
          <button
            type="button"
            data-curtain-go
            className="btn btn-primary btn-lg"
            onClick={() => {
              onClose()
              go('inbox')
            }}
          >
            <Inbox size={18} /> Revisar em Ideias
          </button>
        )}
        <button type="button" data-curtain-go={sent ? undefined : true} className={`btn btn-lg${sent ? ' btn-ghost' : ' btn-primary'}`} onClick={onClose}>
          Fechar
        </button>
      </div>
    </Curtain>
  )
}
