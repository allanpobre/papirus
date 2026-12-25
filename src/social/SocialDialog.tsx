import { AgeGate } from './AgeGate'
import { Avatar } from './Avatar'
import type { SupabaseClient } from '@supabase/supabase-js'
import { leavePage } from '../shell/backStack'
import { ArrowLeft, BookOpen, Camera, Check, Cloud, Copy, LogIn, LogOut, Pencil, RefreshCw, Search, Trash2, Trophy, UserMinus, UserPlus, Users, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { authClient, refreshAccount, signOut, useAccount } from '../account/auth'
import { DeleteAccount } from '../account/DeleteAccount'
import { syncLibrary, useCloudStatus } from '../account/useCloud'
import type { Library } from '../persistence/repository'
import { anonClient } from '../share/server'
import { ConfirmButton } from '../ui/ConfirmButton'
import { Modal } from '../ui/Modal'
import { MovedHint } from '../ui/MovedHint'
import { ChallengesTab } from './ChallengesTab'
import { Discover, MyBooksTab, PeopleLists, PersonExtras, ReadingTab } from './CommunityParts'
import { myBlocks } from './community'
import { useCommunityAge } from './useCommunityAge'
import type { PageTourId } from '../shell/pageTours'
import { OwnerShelf } from './ShelfBook'
import {
  acceptFriend,
  cleanHandle,
  draftFromMetadata,
  getMyProfileCache,
  getNoticeCount,
  loadNotices,
  markNoticesSeen,
  noticesSeenAt,
  unseenCount,
  type Notice,
  isHandle,
  myFriends,
  myProfile,
  profileLink,
  profileByHandle,
  removeFriend,
  requestFriend,
  saveProfile,
  setMyProfileCache,
  shrinkAvatar,
  suggestHandle,
  type FriendEntry,
  type Profile,
  type ProfileDraft,
} from './social'

export type SocialTab = 'avisos' | 'perfil' | 'amigos' | 'desafios' | 'conta' | 'lendo' | 'livros'

interface Props {
  onClose: () => void
  /** Na página da Comunidade (início do app), sem janela por cima. */
  inline?: boolean
  /** Abrir um universo deste aparelho (para responder a um pedido de AU no Compartilhar dele). */
  onOpenUniverse?: (universeId: string) => void
  /** Abre a janela de entrar (quando não há conta). */
  onAccount?: () => void
  /** Abre direto o perfil de alguém (link `?perfil=`). */
  initialHandle?: string
  /** Endereço público do app (para o link do perfil). */
  publicUrl?: string
  initialTab?: SocialTab
  /** Biblioteca deste navegador (para "Sincronizar agora"). */
  library?: Library | null
  onSynced?: () => void
  /** Em Seus universos, sem universo aberto: só ali dá para apagar a conta. */
  atHome?: boolean
  /** Contar aos amigos quando bater a meta (fica nas preferências deste aparelho). */
  shareProgress?: { on: boolean; set: (on: boolean) => void }
}

/**
 * A conta num lugar só: perfil, amigos (e a estante de cada um) e a sincronização.
 * Tudo opcional: cada livro só vai para a estante se o autor escolher.
 */
export function SocialDialog({ onClose, onAccount, initialHandle, publicUrl = '', initialTab, library = null, onSynced, shareProgress, inline = false, atHome = false, onOpenUniverse }: Props) {
  const { user, server, loading } = useAccount()
  // Com avisos novos, abre neles.
  const [tab, setTabState] = useState<SocialTab>(() => initialTab ?? (inline || getNoticeCount() > 0 ? 'avisos' : 'perfil'))
  const [notices, setNotices] = useState<Notice[] | null>(null)
  const [seenAt] = useState(() => (user ? noticesSeenAt(user.id) : ''))
  const [focusBook, setFocusBook] = useState<string | undefined>()
  // A aba Perfil mostra o perfil como os outros veem; "Editar perfil" abre o formulário (trocar de aba fecha).
  const [editingProfile, setEditingProfile] = useState(false)
  const setTab = (t: SocialTab) => {
    setTabState(t)
    setEditingProfile(false)
    if (t === 'avisos' && user) markNoticesSeen(user.id)
  }
  useEffect(() => {
    if (tab === 'avisos' && user) markNoticesSeen(user.id)
    // Só ao abrir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [me, setMe] = useState<Profile | null>(null)
  const [draft, setDraft] = useState<ProfileDraft | null>(null)
  // De quem já carregou: a conta pode chegar depois da primeira volta (sem isso, pisca o "Sem perfil ainda").
  const [loadedFor, setLoadedFor] = useState<string | null>(null)
  const [friends, setFriends] = useState<FriendEntry[]>([])
  const [viewing, setViewing] = useState<Profile | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [nonce, setNonce] = useState(0)
  const userId = user?.id
  // A Comunidade tem idade mínima: antes da resposta, nada dela é pedido ao servidor nem o perfil é criado.
  const { answer } = useCommunityAge()
  const allowed = answer === 'pode'
  /** Em "Sua conta", quem ainda não tem perfil só vê a pergunta se quiser entrar na Comunidade. */
  const [asking, setAsking] = useState(() => (initialTab !== undefined && initialTab !== 'conta') || !!getMyProfileCache()?.profile)
  useEffect(() => {
    if (server && userId && !allowed) void refreshAccount(server)
    // Só ao abrir ou ao trocar de conta: depois, quem muda a resposta é a própria pergunta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [server, userId])

  const client = useCallback((): Promise<SupabaseClient> => {
    if (!server) throw new Error('Sem servidor configurado.')
    return user ? authClient(server) : anonClient(server)
  }, [server, user])

  useEffect(() => {
    if (!server || !allowed) return
    let off = false
    void (async () => {
      try {
        const sb = await client()
        let [p, list, start] = await Promise.all([
          userId ? myProfile(sb, userId) : null,
          userId ? myFriends(sb, userId) : [],
          initialHandle && nonce === 0 ? profileByHandle(sb, initialHandle) : null,
        ])
        // Perfil preenchido ao criar a conta (antes de confirmar o e-mail): vira perfil agora.
        if (userId && !p) {
          const { data } = await sb.auth.getUser()
          const d = draftFromMetadata(data.user?.user_metadata)
          if (d) {
            try {
              p = await saveProfile(sb, userId, { ...d, avatar: null })
            } catch {
              if (!off) setDraft(d)
            }
          }
        }
        const ns = userId && p ? await loadNotices(sb, userId).catch(() => []) : []
        if (off) return
        setMe(p)
        setNotices(ns)
        if (userId) setMyProfileCache(userId, p)
        setFriends(list)
        if (start) setViewing(start)
        else if (initialHandle && nonce === 0) setError(`Não achei @${cleanHandle(initialHandle)}, ou a estante não está aberta para você.`)
      } catch (err) {
        if (!off) setError(err instanceof Error ? err.message : String(err))
      } finally {
        if (!off) setLoadedFor(userId ?? '')
      }
    })()
    return () => {
      off = true
    }
  }, [server, userId, client, initialHandle, nonce, allowed])

  const act = async (fn: (sb: SupabaseClient) => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await fn(await client())
      setNonce((n) => n + 1)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  const relation = (p: Profile): FriendEntry | undefined => friends.find((f) => f.other.user_id === p.user_id)

  if (!server) {
    return (
      <Frame inline={inline} title={inline ? 'Comunidade' : 'Perfil e amigos'} size="sm" onClose={onClose}>
        {inline ? (
          // Como no desenho: a estante dos amigos, ainda vazia, e o que falta para ela encher.
          <div className="community-empty">
            <p className="eyebrow">Comunidade</p>
            <h2 className="community-empty-title">A estante dos amigos</h2>
            <div className="community-empty-shelf" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <p className="small">Aqui aparecem os livros de quem você segue, o que você está lendo e quantas pessoas leram os seus (só números, nunca quem).</p>
            <p className="small muted">Perfis e amigos precisam de um servidor. Configure em Ajustes → Servidor.</p>
          </div>
        ) : (
          <p className="small">Perfis e amigos precisam de um servidor. Configure em Ajustes → Servidor.</p>
        )}
      </Frame>
    )
  }

  // Sem conta e em janela, o que aparece é só o convite para entrar.
  if (!allowed && (user || inline)) {
    // A conta ainda está chegando: a resposta pode vir com ela.
    if (loading)
      return (
        <Frame inline={inline} title="Comunidade" size="sm" onClose={onClose}>
          <p className="muted small">Carregando…</p>
        </Frame>
      )
    if (inline || !user)
      return (
        <Frame inline={inline} title="Comunidade" size="sm" onClose={onClose}>
          <AgeGate />
        </Frame>
      )
    // A conta (nuvem, sair, apagar) é de todo mundo.
    return (
      <Frame inline={false} title="Sua conta" size="lg" onClose={onClose}>
        <div className="social">
          <header className="social-me">
            <Avatar p={{ avatar: null, name: '', handle: user.email ?? '?' }} size={48} />
            <div className="social-me-text">
              <strong>{user.email}</strong>
            </div>
          </header>
          {asking || answer === 'nao' ? (
            <AgeGate />
          ) : (
            <div className="community-invite">
              <p className="small">Na Comunidade, você tem um perfil, segue quem escreve, põe livros na estante e entra em desafios. É opcional.</p>
              <button type="button" className="btn" onClick={() => setAsking(true)}>
                <Users size={15} aria-hidden="true" /> Entrar na Comunidade
              </button>
            </div>
          )}
          <AccountPanel library={library} onSynced={onSynced} onClose={onClose} atHome={atHome} />
        </div>
      </Frame>
    )
  }

  if (viewing) {
    return (
      <Frame inline={inline} title={viewing.name || `@${viewing.handle}`} size="lg" onClose={onClose} help="perfil">
        <div className="social">
          {(user || !initialHandle) && (
            <button
              type="button"
              className="btn btn-ghost btn-sm social-back"
              onClick={() => {
                setViewing(null)
                setFocusBook(undefined)
              }}
            >
              <ArrowLeft size={15} /> Voltar
            </button>
          )}
          {error && <p className="notice notice-error small" role="alert">{error}</p>}
          <PersonView
            person={viewing}
            isMe={viewing.user_id === userId}
            relation={relation(viewing)}
            signedIn={!!user}
            busy={busy}
            client={client}
            onAdd={() => void act((sb) => requestFriend(sb, userId!, viewing.user_id))}
            onAccept={() => void act((sb) => acceptFriend(sb, userId!, viewing.user_id))}
            onRemove={() => void act((sb) => removeFriend(sb, userId!, viewing.user_id))}
            onAccount={onAccount}
            myId={userId ?? null}
            focusBook={focusBook}
            onChanged={() => setNonce((n) => n + 1)}
          />
        </div>
      </Frame>
    )
  }

  if (!user) {
    return (
      <Frame inline={inline} title={inline ? 'Comunidade' : 'Perfil e amigos'} size={inline ? 'lg' : 'sm'} onClose={onClose}>
        <div className="social">
          {error && <p className="notice notice-error small" role="alert">{error}</p>}
          <div className="community-invite">
            <p className="small">
              {inline
                ? 'Entre para seguir quem você gosta, continuar lendo de qualquer aparelho e mostrar os seus livros. Os seus livros só aparecem se você escolher, um por um.'
                : 'Com uma conta, você tem um perfil com @, adiciona amigos e vê a estante deles. Os seus livros só aparecem lá se você escolher, um por um.'}
            </p>
            {onAccount && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  onClose()
                  onAccount()
                }}
              >
                <LogIn size={15} /> Entrar ou criar conta
              </button>
            )}
          </div>
          {/* Sem conta, a Comunidade já mostra o que ler e quem escreve (a estante pública). */}
          {inline && (
            <Discover
              myId={null}
              client={client}
              onRead={(owner, bookId) => {
                setFocusBook(bookId)
                setViewing(owner)
              }}
              onPerson={setViewing}
            />
          )}
        </div>
      </Frame>
    )
  }

  const incoming = friends.filter((f) => f.status === 'pendente' && !f.outgoing)
  const newNotices = notices ? unseenCount(notices, seenAt) : 0
  const tabs: [SocialTab, string][] = inline
    ? [
        ['avisos', 'Atividade'],
        ['lendo', 'Lendo'],
        ['amigos', 'Pessoas'],
        ['livros', 'Seus leitores'],
        ['desafios', 'Desafios'],
        ['perfil', 'Perfil'],
      ]
    : [
        ['avisos', 'Atividade'],
        ['perfil', 'Perfil'],
        ['amigos', 'Amigos'],
        ['desafios', 'Desafios'],
        ['conta', 'Conta'],
      ]

  return (
    <Frame inline={inline} title={inline ? 'Comunidade' : 'Sua conta'} size="lg" onClose={onClose} help="conta">
      <div className="social">
        <header className="social-me">
          <Avatar p={me ?? { avatar: null, name: draft?.name ?? '', handle: user.email ?? '?' }} size={48} />
          <div className="social-me-text">
            <strong>{me ? me.name || `@${me.handle}` : loadedFor === (userId ?? '') ? 'Sem perfil ainda' : 'Carregando…'}</strong>
            <span className="muted tiny">
              {me?.name && `@${me.handle} · `}
              {user.email}
            </span>
          </div>
        </header>
        <div className="segmented social-tabs" role="tablist" aria-label="Seções da conta">
          {tabs.map(([t, label]) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} aria-checked={tab === t} onClick={() => setTab(t)}>
              {label}
              {t === 'avisos' && newNotices > 0 && (
                <span className="social-badge" aria-label={`${newNotices} novos`}>
                  {newNotices}
                </span>
              )}
              {t === 'amigos' && incoming.length > 0 && (
                <span className="social-badge" aria-label={`${incoming.length} pedidos`}>
                  {incoming.length}
                </span>
              )}
            </button>
          ))}
        </div>
        <MovedHint id="comunidade-nomes">{inline ? '“Novidades” agora se chama “Atividade”, e “Seus livros” virou “Seus leitores”.' : '“Novidades” agora se chama “Atividade”.'}</MovedHint>
        {error && <p className="notice notice-error small" role="alert">{error}</p>}

        {tab === 'conta' ? (
          <AccountPanel library={library} onSynced={onSynced} onClose={onClose} atHome={atHome} />
        ) : tab === 'desafios' && me ? (
          <ChallengesTab myId={user.id} client={client} />
        ) : tab === 'lendo' && me ? (
          <ReadingTab
            myId={user.id}
            client={client}
            onRead={(owner, bookId) => {
              if (!owner) return
              setFocusBook(bookId)
              setViewing(owner)
            }}
            discover={
              <Discover
                myId={user.id}
                client={client}
                show="livros"
                onRead={(owner, bookId) => {
                  setFocusBook(bookId)
                  setViewing(owner)
                }}
                onPerson={setViewing}
              />
            }
          />
        ) : tab === 'livros' && me ? (
          <MyBooksTab myId={user.id} client={client} />
        ) : tab === 'avisos' && me ? (
          <>
            <NoticeList
            notices={notices}
            seenAt={seenAt}
            onOpen={(n) => {
              if (n.kind === 'pedido') return setTab('amigos')
              // Pedido de AU: responde-se no Compartilhar do universo (abre o universo, se ele está neste aparelho).
              if (n.kind === 'pedido-au') return n.book && onOpenUniverse?.(n.book.id)
              if (n.kind === 'au-resposta') return
              setFocusBook(n.book?.id)
              setViewing(n.kind === 'comentario' || n.kind === 'quero-ler' || n.kind === 'reacao' ? me : n.who)
            }}
          />
            {notices && !notices.length && (
              <div className="open-books-start">
                <Discover
                  myId={user.id}
                  client={client}
                  onRead={(owner, bookId) => {
                    setFocusBook(bookId)
                    setViewing(owner)
                  }}
                  onPerson={setViewing}
                />
                <button type="button" className="btn btn-sm open-books-challenges" onClick={() => setTab('desafios')}>
                  <Trophy size={16} aria-hidden="true" /> Ver os desafios da semana
                </button>
              </div>
            )}
          </>
        ) : loadedFor !== (userId ?? '') ? (
          <p className="muted small">Carregando…</p>
        ) : !me ? (
          <>
            <p className="small">
              {tab === 'amigos' ? 'Para adicionar amigos, crie seu perfil primeiro. ' : ''}Só o @ é obrigatório: é como as pessoas te acham. Nome, foto e o resto, se quiser.
            </p>
            <ProfileForm
              initial={{ handle: draft?.handle ?? suggestHandle(user.email ?? ''), name: draft?.name ?? '', bio: draft?.bio ?? '', avatar: null }}
              busy={busy}
              submitLabel="Criar perfil"
              onSave={(p) => void act(async (sb) => void (await saveProfile(sb, user.id, p)))}
            />
          </>
        ) : tab === 'perfil' && editingProfile ? (
          <>
            <ProfileForm
              key={me.handle + me.name + me.bio + (me.avatar?.length ?? 0)}
              initial={me}
              busy={busy}
              submitLabel="Salvar perfil"
              onSave={(p) =>
                void act(async (sb) => {
                  await saveProfile(sb, user.id, p)
                  setEditingProfile(false)
                })
              }
            />
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditingProfile(false)}>
              Cancelar
            </button>
          </>
        ) : tab === 'perfil' ? (
          <>
            {/* O perfil como os outros veem (foto, nome, quem segue, a estante), com o Editar no lugar do "Você". */}
            <PersonView
              person={me}
              isMe
              relation={undefined}
              signedIn
              busy={busy}
              client={client}
              onAdd={() => undefined}
              onAccept={() => undefined}
              onRemove={() => undefined}
              myId={user.id}
              onEdit={() => setEditingProfile(true)}
              onChanged={() => setNonce((n) => n + 1)}
            />
            <div className="social-row">
              <CopyLink url={profileLink(publicUrl, me.handle)} />
            </div>
            <p className="muted tiny">
              Seus livros entram na estante em Publicar, em cada universo: “Só eu”, “Amigos” ou “Todo mundo”. O link do perfil sem conta só mostra o que for “Todo mundo”.
            </p>
            {shareProgress && (
              <label className="toggle small">
                <input type="checkbox" role="switch" checked={shareProgress.on} onChange={(e) => shareProgress.set(e.target.checked)} />
                <span className="toggle-track" aria-hidden="true" />
                <span>Contar aos amigos quando eu bater a meta do dia</span>
              </label>
            )}
          </>
        ) : (
          <FriendsTab
            friends={friends}
            busy={busy}
            onFind={async (handle) => {
              setError(null)
              try {
                const p = await profileByHandle(await client(), handle)
                if (p) setViewing(p)
                else setError(`Não achei ninguém com @${cleanHandle(handle)}. Confira se o @ está certo.`)
              } catch (err) {
                setError(err instanceof Error ? err.message : String(err))
              }
            }}
            onOpen={setViewing}
            onAccept={(f) => void act((sb) => acceptFriend(sb, user.id, f.other.user_id))}
            onRemove={(f) => void act((sb) => removeFriend(sb, user.id, f.other.user_id))}
          />
        )}
        {tab === 'amigos' && me && <PeopleLists key={nonce} myId={user.id} client={client} onOpen={setViewing} />}
        {tab === 'amigos' && me && !friends.some((f) => f.status === 'aceita') && (
          <Discover
            myId={user.id}
            client={client}
            show="pessoas"
            onRead={(owner, bookId) => {
              setFocusBook(bookId)
              setViewing(owner)
            }}
            onPerson={setViewing}
          />
        )}
      </div>
    </Frame>
  )
}

const NOTICE_TEXT: Record<Notice['kind'], (n: Notice) => string> = {
  pedido: () => 'quer ser seu amigo no Papirus.',
  comentario: (n) => `comentou em “${n.book?.title}”.`,
  'quero-ler': (n) => `quer ler “${n.book?.title}”.`,
  'livro-amigo': (n) => `pôs “${n.book?.title}” na estante.`,
  'capitulo-novo': (n) => `publicou ${n.text} de “${n.book?.title}”.`,
  capitulos: (n) => `publicou ${n.n === 1 ? '1 capítulo novo' : `${n.n} capítulos novos`} de “${n.book?.title}”.`,
  meta: (n) => `bateu a meta do dia: ${(n.n ?? 0).toLocaleString('pt-BR')} palavras.`,
  sequencia: (n) => `está há ${n.n} dias seguidos batendo a meta.`,
  reacao: (n) => `reagiu ${n.text} a um capítulo de “${n.book?.title}”.`,
  'pedido-au': (n) => `pediu para criar um AU de “${n.book?.title}”. Responda no Compartilhar do universo.`,
  'au-resposta': (n) =>
    n.text === 'aceito' ? `aceitou seu pedido de AU de “${n.book?.title}”: ele está em “Compartilhados com você”, com “Criar um AU”.` : `não aceitou seu pedido de AU de “${n.book?.title}”.`,
}
const ago = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' })
const when = (iso: string) => {
  const days = Math.round((Date.parse(iso) - Date.now()) / 86400_000)
  if (days === 0) {
    const hours = Math.round((Date.parse(iso) - Date.now()) / 3600_000)
    return hours === 0 ? 'agora' : ago.format(hours, 'hour')
  }
  return ago.format(days, 'day')
}

function NoticeList({ notices, seenAt, onOpen }: { notices: Notice[] | null; seenAt: string; onOpen: (n: Notice) => void }) {
  if (!notices) return <p className="muted small">Carregando…</p>
  if (!notices.length) return <p className="muted small">Nada de novo nos últimos 30 dias. Aqui aparecem os pedidos de amizade, o que dizem dos seus livros (comentários, “quero ler”, reações) e o que os amigos andam fazendo: livros e capítulos novos, metas batidas.</p>
  return (
    <ul className="social-list social-notices" aria-label="Atividade">
      {notices.map((n, i) => {
        const fresh = n.kind === 'pedido' || n.kind === 'pedido-au' || n.at > seenAt
        return (
          <li key={i}>
            <button type="button" className={`social-notice${fresh ? ' is-new' : ''}`} onClick={() => onOpen(n)}>
              <Avatar p={n.who} size={36} />
              <span className="social-notice-text">
                <span className="small">
                  <strong>{n.who.name || `@${n.who.handle}`}</strong> {NOTICE_TEXT[n.kind](n)}
                </span>
                {n.kind === 'comentario' && n.text && <span className="small muted social-notice-quote">“{n.text}”</span>}
                <span className="tiny muted">{n.kind === 'pedido' ? 'Esperando sua resposta' : when(n.at)}</span>
              </span>
              {fresh && <span className="social-dot" aria-label="novo" />}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

const timeFmt = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })

/** Janela por cima (Sua conta) ou a página da Comunidade, com o mesmo conteúdo. */
function Frame({ inline, title, size, help, onClose, children }: { inline: boolean; title: string; size: 'sm' | 'md' | 'lg'; help?: PageTourId; onClose: () => void; children: React.ReactNode }) {
  if (inline)
    return (
      <section className="community-page" aria-label="Comunidade">
        {children}
      </section>
    )
  return (
    <Modal title={title} size={size} onClose={onClose} help={help}>
      {children}
    </Modal>
  )
}

/** Nuvem e sair. */
function AccountPanel({ library, onSynced, onClose, atHome }: { library: Library | null; onSynced?: () => void; onClose: () => void; atHome: boolean }) {
  const { user, server } = useAccount()
  const cloud = useCloudStatus()
  const [error, setError] = useState<string | null>(null)
  if (!user || !server) return null
  return (
    <div className="account">
      <p className="small">Seus universos são salvos neste navegador e na sua conta. Ao entrar em outro aparelho, eles aparecem lá.</p>
      <p className="small muted" role="status">
        <Cloud size={14} aria-hidden="true" />{' '}
        {cloud.state === 'sincronizando'
          ? 'Sincronizando…'
          : cloud.state === 'erro'
            ? `Não sincronizou: ${cloud.error}`
            : cloud.at
              ? `Sincronizado às ${timeFmt.format(new Date(cloud.at))}${cloud.report?.conflicts ? `. ${cloud.report.conflicts === 1 ? '1 universo mudou' : `${cloud.report.conflicts} universos mudaram`} no mesmo lugar nos dois aparelhos e ${cloud.report.conflicts === 1 ? 'ficou' : 'ficaram'} sem sincronizar: escolha na lista de universos qual fica.` : '.'}`
              : 'Ainda não sincronizou nesta visita.'}
      </p>
      {library && (
        <button type="button" className="btn btn-ghost btn-sm account-signout" disabled={cloud.state === 'sincronizando'} onClick={() => void syncLibrary(library, server, user.id).then(() => onSynced?.())}>
          <RefreshCw size={14} /> Sincronizar agora
        </button>
      )}
      <button
        type="button"
        className="btn account-signout"
        onClick={async () => {
          try {
            await signOut(server)
            onClose()
            goToLanding()
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          }
        }}
      >
        <LogOut size={16} /> Sair da conta
      </button>
      {error && <p className="notice notice-error small" role="alert">{error}</p>}
      <p className="muted tiny">Ao sair, você volta para a apresentação do Papirus. Os universos continuam neste navegador; nada é apagado.</p>
      <DeleteAccount
        library={atHome ? library : null}
        server={server}
        user={user}
        onDone={() => {
          onSynced?.()
          onClose()
        }}
      />
    </div>
  )
}

/** Volta para a página de apresentação (quando o app está em …/app/). */
function goToLanding() {
  if (/\/app\/?$/.test(location.pathname)) leavePage(new URL('../', location.href).toString())
}


function ProfileForm({
  initial,
  busy,
  submitLabel,
  onSave,
}: {
  initial: Pick<Profile, 'handle' | 'name' | 'bio' | 'avatar'>
  busy: boolean
  submitLabel: string
  onSave: (p: Pick<Profile, 'handle' | 'name' | 'bio' | 'avatar'>) => void
}) {
  const [handle, setHandle] = useState(initial.handle)
  const [name, setName] = useState(initial.name)
  const [bio, setBio] = useState(initial.bio)
  const [avatar, setAvatar] = useState(initial.avatar)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const clean = cleanHandle(handle)
  const valid = isHandle(clean)

  return (
    <form
      className="social-form"
      onSubmit={(e) => {
        e.preventDefault()
        if (valid) onSave({ handle: clean, name, bio, avatar })
      }}
    >
      <div className="social-photo">
        <Avatar p={{ avatar, name, handle: clean }} size={72} />
        <label className="btn btn-ghost btn-sm">
          <Camera size={15} /> {avatar ? 'Trocar foto' : 'Pôr foto'}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (!file) return
              try {
                setPhotoError(null)
                setAvatar(await shrinkAvatar(file))
              } catch (err) {
                setPhotoError(err instanceof Error ? err.message : String(err))
              }
            }}
          />
        </label>
        {avatar && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAvatar(null)}>
            <Trash2 size={15} /> Tirar foto
          </button>
        )}
        {photoError && <span className="social-invalid small">{photoError}</span>}
      </div>
      <label className="social-field">
        <span className="field-label">@ (como te acham)</span>
        <span className="social-handle-input">
          <span aria-hidden="true">@</span>
          <input className="input" value={handle} maxLength={30} autoCapitalize="off" autoCorrect="off" spellCheck={false} aria-invalid={!valid} onChange={(e) => setHandle(e.target.value)} />
        </span>
        <span className={`tiny ${valid ? 'muted' : 'social-invalid'}`}>{valid ? `Fica @${clean}.` : 'De 3 a 24 caracteres: letras minúsculas, números, "." ou "_".'}</span>
      </label>
      <label className="social-field">
        <span className="field-label">Nome</span>
        <input className="input" value={name} maxLength={80} placeholder="Como quer aparecer" onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="social-field">
        <span className="field-label">Sobre você</span>
        <textarea className="input" rows={3} value={bio} maxLength={600} placeholder="O que você escreve, o que joga, o que lê…" onChange={(e) => setBio(e.target.value)} />
      </label>
      <button type="submit" className="btn btn-primary" disabled={busy || !valid}>
        <Check size={15} /> {submitLabel}
      </button>
    </form>
  )
}

function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className="btn btn-ghost btn-sm"
      title={url}
      onClick={() => {
        void navigator.clipboard?.writeText(url).then(() => {
          setCopied(true)
          setTimeout(() => setCopied(false), 2000)
        })
      }}
    >
      {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? 'Copiado' : 'Copiar link do perfil'}
    </button>
  )
}

function FriendsTab({
  friends,
  busy,
  onFind,
  onOpen,
  onAccept,
  onRemove,
}: {
  friends: FriendEntry[]
  busy: boolean
  onFind: (handle: string) => Promise<void>
  onOpen: (p: Profile) => void
  onAccept: (f: FriendEntry) => void
  onRemove: (f: FriendEntry) => void
}) {
  const [q, setQ] = useState('')
  const incoming = friends.filter((f) => f.status === 'pendente' && !f.outgoing)
  const outgoing = friends.filter((f) => f.status === 'pendente' && f.outgoing)
  const accepted = friends.filter((f) => f.status === 'aceita')

  const row = (f: FriendEntry, actions: React.ReactNode) => (
    <li key={f.other.user_id} className="social-person">
      <button type="button" className="social-person-open" onClick={() => onOpen(f.other)}>
        <Avatar p={f.other} />
        <span className="social-person-name">
          <strong>{f.other.name || `@${f.other.handle}`}</strong>
          <span className="muted tiny">@{f.other.handle}</span>
        </span>
      </button>
      <span className="social-person-actions">{actions}</span>
    </li>
  )

  return (
    <div className="social-friends">
      <form
        className="social-find"
        onSubmit={(e) => {
          e.preventDefault()
          if (q.trim()) void onFind(q)
        }}
      >
        <label htmlFor="achar-amigo" className="sr-only">
          @ da pessoa
        </label>
        <input id="achar-amigo" className="input" placeholder="@ de quem você quer adicionar" value={q} autoCapitalize="off" autoCorrect="off" spellCheck={false} onChange={(e) => setQ(e.target.value)} />
        <button type="submit" className="btn btn-sm" disabled={!q.trim()}>
          <Search size={15} /> Procurar
        </button>
      </form>

      {incoming.length > 0 && (
        <section aria-labelledby="pedidos">
          <h3 id="pedidos" className="social-h">
            Pedidos para você
          </h3>
          <ul className="social-list">
            {incoming.map((f) =>
              row(
                f,
                <>
                  <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => onAccept(f)}>
                    <Check size={15} /> Aceitar
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => onRemove(f)} aria-label={`Recusar @${f.other.handle}`}>
                    <X size={15} /> Recusar
                  </button>
                </>,
              ),
            )}
          </ul>
        </section>
      )}

      <section aria-labelledby="amigos">
        <h3 id="amigos" className="social-h">
          <Users size={15} aria-hidden="true" /> Amigos
        </h3>
        {accepted.length ? (
          <ul className="social-list">
            {accepted.map((f) =>
              row(
                f,
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => onOpen(f.other)}>
                  <BookOpen size={15} /> Estante
                </button>,
              ),
            )}
          </ul>
        ) : (
          <p className="muted small">Você ainda não tem amigos por aqui. Procure o @ de alguém acima, ou mande o link do seu perfil (na aba Perfil).</p>
        )}
      </section>

      {outgoing.length > 0 && (
        <section aria-labelledby="enviados">
          <h3 id="enviados" className="social-h">
            Esperando resposta
          </h3>
          <ul className="social-list">
            {outgoing.map((f) =>
              row(
                f,
                <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => onRemove(f)}>
                  <X size={15} /> Cancelar
                </button>,
              ),
            )}
          </ul>
        </section>
      )}
    </div>
  )
}

function PersonView({
  person,
  isMe,
  relation,
  signedIn,
  busy,
  client,
  onAdd,
  onAccept,
  onRemove,
  onAccount,
  myId,
  focusBook,
  onChanged,
  onEdit,
}: {
  person: Profile
  myId: string | null
  /** O próprio perfil: "Editar perfil" no lugar do "Você". */
  onEdit?: () => void
  focusBook?: string
  isMe: boolean
  relation: FriendEntry | undefined
  signedIn: boolean
  busy: boolean
  client: () => Promise<SupabaseClient>
  onAdd: () => void
  onAccept: () => void
  onRemove: () => void
  onAccount?: () => void
  onChanged?: () => void
}) {
  // A estante muda de acordo com a amizade (aceitar abre os livros "amigos").
  const status = relation?.status
  // Quem eu bloqueei: some o "Adicionar amigo" e o "Seguir", e aparece o "Desbloquear".
  const [blocked, setBlocked] = useState(false)
  const [blockNonce, setBlockNonce] = useState(0)
  useEffect(() => {
    if (!myId || isMe) return
    let off = false
    void (async () => {
      try {
        const list = await myBlocks(await client(), myId)
        if (!off) setBlocked(list.some((p) => p.user_id === person.user_id))
      } catch {
        // Sem o script da Comunidade no servidor não existe bloqueio.
      }
    })()
    return () => {
      off = true
    }
  }, [client, myId, isMe, person.user_id, blockNonce])

  return (
    <div className="social-person-view">
      <header className="social-profile-head">
        <Avatar p={person} size={72} />
        <div>
          <h3 className="social-profile-name">{person.name || `@${person.handle}`}</h3>
          <p className="muted small">@{person.handle}</p>
          {person.bio && <p className="small social-bio">{person.bio}</p>}
        </div>
        <div className="social-profile-actions">
          {isMe && onEdit ? (
            <button type="button" className="btn btn-sm" onClick={onEdit}>
              <Pencil size={15} aria-hidden="true" /> Editar perfil
            </button>
          ) : isMe ? (
            <span className="share-tag">Você</span>
          ) : !signedIn ? (
            onAccount && (
              <button type="button" className="btn btn-sm" onClick={onAccount}>
                <LogIn size={15} /> Entrar para adicionar
              </button>
            )
          ) : blocked ? (
            <span className="share-tag">Bloqueada</span>
          ) : !relation ? (
            <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={onAdd}>
              <UserPlus size={15} /> Adicionar amigo
            </button>
          ) : relation.status === 'pendente' && relation.outgoing ? (
            <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={onRemove}>
              <X size={15} /> Cancelar pedido
            </button>
          ) : relation.status === 'pendente' ? (
            <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={onAccept}>
              <Check size={15} /> Aceitar pedido
            </button>
          ) : (
            <>
              <span className="share-tag share-tag-edit">
                <Users size={13} aria-hidden="true" /> Amigos
              </span>
              <ConfirmButton className="btn btn-ghost btn-sm" title={`Desfazer amizade com @${person.handle}`} question="Desfazer a amizade? Os livros só para amigos deixam de aparecer para os dois." confirmLabel="Desfazer" onConfirm={onRemove}>
                <UserMinus size={15} aria-label={`Desfazer amizade com @${person.handle}`} />
              </ConfirmButton>
            </>
          )}
        </div>
      </header>
      <PersonExtras
        person={person}
        myId={myId}
        client={client}
        blocked={blocked}
        onChanged={() => {
          setBlockNonce((n) => n + 1)
          onChanged?.()
        }}
      />

      <h3 className="social-h">Estante</h3>
      <OwnerShelf
        ownerId={person.user_id}
        handle={person.handle}
        me={signedIn ? myId : null}
        client={client}
        refreshKey={status}
        focusBook={focusBook}
        onAccount={onAccount}
        empty={
          isMe
            ? 'Nenhum livro à mostra. Em Publicar, num universo, escolha “Amigos” ou “Todo mundo” em “Quem vê no seu perfil”.'
            : blocked
              ? 'Você bloqueou esta pessoa. Desbloqueie para ver o que ela abre para você.'
              : relation?.status === 'aceita'
              ? 'Nenhum livro à mostra por enquanto.'
              : 'Nada aberto para você. Livros só para amigos aparecem depois que o pedido é aceito.'
        }
      />
    </div>
  )
}
