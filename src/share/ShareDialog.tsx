import { isLocalOnly } from '../model/sample'
import { BookOpen, Copy, Download, Globe, Layers, Link2, LogIn, Send, Trash2, UserPlus } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { authClient, useAccount } from '../account/auth'
import { upload } from '../account/cloud'
import { useWorkspace } from '../state/workspace'
import { manuscriptOrder } from '../model/universe'
import { Modal } from '../ui/Modal'
import { emailHash, withAU } from '../logic/au'
import { AUsOfMyWorld } from './AUsOfMyWorld'
import { linkBooks, missingInPreview, readLinkMessage } from './linkCard'
import { ShareSection } from './ShareSection'
import { AURequests } from './AURequests'
import { answerAU, setWorldOpen } from '../social/community'
import { DEFAULT_PUBLIC_URL } from './server'
import {
  invite,
  isEmail,
  listMembers,
  chatLink,
  newLinkToken,
  normalizeEmail,
  readLink,
  refreshReaderCopy,
  removeMember,
  ROLE_LABEL,
  setRole,
  startSharing,
  stopSharing,
  updateShare,
  getShare,
  shareChanged,
  type LinkMode,
  type Member,
  type Role,
  type Share,
} from './sharing'

/** O que cada pessoa pode fazer. "Criar um AU" é "ver" no servidor, mais a permissão guardada no universo. */
type Choice = Role | 'au'
const CHOICE_LABEL: Record<Choice, string> = { ...ROLE_LABEL, au: 'Pode ver e criar um AU' }
const CHOICES: Choice[] = ['ver', 'au', 'editar']
const CHOICE_HINT: Record<Choice, string> = {
  ver: 'Lê tudo e não muda nada.',
  au: 'Lê e pode fazer um universo alternativo (AU) a partir do seu mundo, sem os segredos. Você escolhe o que dele vira canon.',
  editar: 'Escreve junto com você, ao vivo, e vê tudo, até os segredos.',
}

/** O que o link abre. */
const MODES: { id: LinkMode; icon: typeof BookOpen; label: string; hint: string }[] = [
  { id: 'livro', icon: BookOpen, label: 'Livro', hint: 'Cena por cena, sem spoiler' },
  { id: 'wiki', icon: Globe, label: 'Wiki do mundo', hint: 'Fichas, mapas e datas, sem segredos' },
  { id: 'universo', icon: Layers, label: 'Universo inteiro', hint: 'Textos e fichas de uma vez, com spoilers' },
]

const ABOUT = 'Mande um link só de leitura, ou convide alguém para ver ou editar junto, ao vivo.'

type Tab = 'link' | 'pessoas'

/**
 * Compartilhar o universo aberto, em duas abas: mandar um link de leitura, ou convidar pessoas por e-mail (ver, criar
 * um AU ou editar). O compartilhamento liga sozinho no primeiro link ou convite; não há um passo só para isso.
 */
export function ShareDialog({ onClose, onAccount, linkFocus }: { onClose: () => void; onAccount: () => void; linkFocus?: LinkMode }) {
  const { universe, flush, prefs, update, openBookDesigner, bookId } = useWorkspace()
  const { user, server } = useAccount()
  const [share, setShare] = useState<Share | null | undefined>(undefined)
  const [members, setMembers] = useState<Member[]>([])
  const [email, setEmail] = useState('')
  const [role, setRoleChoice] = useState<Choice>('ver')
  // Quem pode criar um AU: o universo guarda só o resumo de cada e-mail.
  const [auEmails, setAuEmails] = useState<Set<string>>(new Set())
  const allowedKey = (universe.settings.au?.allowed ?? []).join(',')
  useEffect(() => {
    let off = false
    const allowed = new Set(allowedKey ? allowedKey.split(',') : [])
    void Promise.all(members.map(async (m) => [m.email, allowed.has(await emailHash(m.email))] as const)).then((pairs) => {
      if (!off) setAuEmails(new Set(pairs.filter(([, on]) => on).map(([e]) => e)))
    })
    return () => {
      off = true
    }
  }, [members, allowedKey])
  const allowAU = async (who: string, on: boolean) => {
    const h = await emailHash(who)
    update((u) => withAU(u, h, on))
  }
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  // Qual dos botões de copiar acabou de ser usado.
  const [copied, setCopied] = useState<string | null>(null)
  const [confirmStop, setConfirmStop] = useState(false)
  // Vindo da página Wiki, o link já abre no jeito "Wiki do mundo".
  const [linkMode, setLinkMode] = useState<LinkMode>(() => linkFocus ?? (universe.scenes.some((s) => s.text.trim()) ? 'livro' : 'wiki'))
  // `null` = ninguém escolheu ainda: um pedido de AU esperando resposta abre a aba das pessoas.
  const [pickedTab, setTab] = useState<Tab | null>(linkFocus ? 'link' : null)
  const tab = pickedTab ?? 'link'
  const [pending, setPending] = useState(0)
  const onPending = useCallback((n: number) => {
    setPending(n)
    if (n) setTab((t) => t ?? 'pessoas')
  }, [])
  const stayOnLink = () => setTab((t) => t ?? 'link')
  // Com vários livros na estante, o link abre um só (o que está aberto no app já vem escolhido) ou todos ('').
  const { books: linkable, first } = linkBooks(universe, bookId)
  const [pickedBook, setPickedBook] = useState<string | null>(null)
  const linkBook = linkable.some((b) => b.id === pickedBook) || pickedBook === '' ? pickedBook : first

  const act = useCallback(async (fn: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await fn()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
      shareChanged()
    }
  }, [])

  const userId = user?.id
  useEffect(() => {
    if (!userId || !server) return
    let off = false
    void (async () => {
      try {
        const sb = await authClient(server)
        const s = await getShare(sb, userId, universe.id)
        const list = s ? await listMembers(sb, userId, universe.id) : []
        if (off) return
        setShare(s)
        setMembers(list)
      } catch (err) {
        if (!off) setError(err instanceof Error ? err.message : String(err))
      }
    })()
    return () => {
      off = true
    }
  }, [userId, server, universe.id])

  if (isLocalOnly(universe)) {
    return (
      <Modal about={ABOUT} title="Compartilhar" size="sm" onClose={onClose}>
        <div className="share">
          <p className="small">O exemplo é só para conhecer o Papirus: fica neste aparelho e não pode ser compartilhado. Crie um universo seu para mandar a outras pessoas.</p>
          <ShareWays title="O que dá para fazer aqui" onClose={onClose} />
        </div>
      </Modal>
    )
  }
  if (!user || !server) {
    return (
      <Modal about={ABOUT} title="Compartilhar" size="sm" onClose={onClose}>
        <div className="share">
          <p className="small">Para mandar um link de “{universe.name}” ou convidar alguém, entre na sua conta. O universo vai para a nuvem, e só abre para quem você escolher.</p>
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
          <ShareWays title="Sem conta" onClose={onClose} />
        </div>
      </Modal>
    )
  }

  const sb = () => authClient(server)
  const publicUrl = prefs.publicUrl || DEFAULT_PUBLIC_URL
  const appUrl = new URL('app/', new URL(publicUrl.replace(/\/app\/?$/, '/').replace(/\/?$/, '/'))).toString()
  const link = share?.link_token ? chatLink(readLink(publicUrl, server, share.link_token, linkMode, linkBook)) : null
  const message = readLinkMessage(universe, linkMode, linkBook)
  const missing = linkMode === 'livro' ? missingInPreview(universe, linkBook) : null
  const canShare = typeof navigator !== 'undefined' && 'share' in navigator

  /** O primeiro link ou convite liga o compartilhamento: o universo vai para a nuvem, e a cópia de leitura também. */
  const ensureShare = async (): Promise<Share> => {
    if (share) return share
    await flush()
    const client = await sb()
    await upload(client, user.id, universe)
    const started = await startSharing(client, user.id, user.email ?? '', universe)
    setShare(started)
    return started
  }

  const newLink = () => act(async () => setShare(await updateShare(await sb(), await ensureShare(), { link_token: newLinkToken() })))

  const add = (e: React.FormEvent) => {
    e.preventDefault()
    if (share === undefined) return
    const who = normalizeEmail(email)
    setNotice(null)
    if (!isEmail(who)) {
      setError('Este e-mail não parece válido.')
      return
    }
    if (who === normalizeEmail(user.email ?? '')) {
      setError('Esse é o seu e-mail: o universo já é seu.')
      return
    }
    void act(async () => {
      const client = await sb()
      await invite(client, await ensureShare(), who, role === 'au' ? 'ver' : role)
      if (role === 'au') await allowAU(who, true)
      setMembers(await listMembers(client, user.id, universe.id))
      setEmail('')
      setNotice(`Pronto. Avise ${who}: é só entrar no Papirus com esse e-mail.`)
    })
  }

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(text)
      setTimeout(() => setCopied(null), 2000)
    } catch {
      setError('Não deu para copiar. Selecione o link e copie à mão.')
    }
  }

  return (
    <Modal title="Compartilhar" size="md" onClose={onClose} help="compartilhar">
      <div className="share">
        <div className="segmented share-tabs" role="tablist" aria-label="Como compartilhar">
          <button type="button" role="tab" id="share-tab-link" aria-controls="share-painel-link" aria-selected={tab === 'link'} onClick={() => setTab('link')}>
            <Link2 size={15} aria-hidden="true" /> Mandar um link
          </button>
          <button type="button" role="tab" id="share-tab-pessoas" aria-controls="share-painel-pessoas" aria-selected={tab === 'pessoas'} onClick={() => setTab('pessoas')}>
            <UserPlus size={15} aria-hidden="true" /> Convidar pessoas
            {pending > 0 && (
              <span className="social-badge" aria-label={`${pending} ${pending === 1 ? 'pedido esperando' : 'pedidos esperando'}`}>
                {pending}
              </span>
            )}
          </button>
        </div>
        {share === undefined ? (
          !error && (
            <p className="muted small" aria-busy="true">
              Carregando…
            </p>
          )
        ) : (
          <>
            <div id="share-painel-link" className="share-panel-tab" role="tabpanel" aria-labelledby="share-tab-link" hidden={tab !== 'link'} onPointerDownCapture={stayOnLink} onFocusCapture={stayOnLink}>
              <p className="small">Quem tiver o link lê sem conta e não muda nada.</p>
              <fieldset className="share-what">
                <legend className="field-label">O que o link abre</legend>
                {MODES.map(({ id, icon: Icon, label, hint }) => (
                  <label key={id} className="share-mode">
                    <input type="radio" name="share-mode" checked={linkMode === id} onChange={() => setLinkMode(id)} />
                    <Icon size={18} aria-hidden="true" />
                    <span>
                      <strong>{label}</strong> <span className="muted tiny">{hint}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
              {linkMode === 'livro' && linkable.length > 0 && (
                <label className="field share-wiki-upto">
                  <span className="field-label">Qual livro</span>
                  <select className="input input-sm" value={linkBook ?? ''} onChange={(e) => setPickedBook(e.target.value)}>
                    {linkable.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title}
                      </option>
                    ))}
                    <option value="">Todos os livros</option>
                  </select>
                  {linkBook && <span className="muted tiny">Quem mexer no endereço consegue chegar aos outros livros.</span>}
                </label>
              )}
              {linkMode === 'wiki' && (
                <label className="field share-wiki-upto">
                  <span className="field-label">Até onde vai a wiki do link</span>
                  <select
                    className="input input-sm"
                    value={manuscriptOrder(universe).some((sc) => sc.id === universe.settings.wiki?.upToScene) ? universe.settings.wiki!.upToScene! : ''}
                    disabled={busy}
                    onChange={(e) => {
                      const upToScene = e.target.value || null
                      update((u) => ({ ...u, settings: { ...u.settings, wiki: { ...u.settings.wiki, upToScene } } }))
                      // O link muda já: não espera o próximo envio da nuvem.
                      const next = { ...universe, settings: { ...universe.settings, wiki: { ...universe.settings.wiki, upToScene } } }
                      if (share) void act(async () => void (await refreshReaderCopy(await sb(), share, next)))
                    }}
                  >
                    <option value="">A história toda (menos os segredos)</option>
                    {manuscriptOrder(universe).map((sc, i) => (
                      <option key={sc.id} value={sc.id}>
                        Só o que o leitor sabe até “{sc.title || 'Sem título'}” ({i + 1})
                      </option>
                    ))}
                  </select>
                  <span className="muted tiny">Escolha uma cena para não dar spoiler do que vem depois.</span>
                </label>
              )}
              {link ? (
                <>
                  <div className="share-send">
                    {canShare && (
                      <button type="button" className="btn btn-primary" onClick={() => void navigator.share({ title: universe.name, text: message, url: link }).catch(() => undefined)}>
                        <Send size={15} /> Enviar
                      </button>
                    )}
                    <div className="share-link-row">
                      <input className="input" readOnly aria-label="Link de leitura" value={link} onFocus={(e) => e.target.select()} />
                      <button type="button" className={canShare ? 'btn' : 'btn btn-primary'} onClick={() => void copy(link)}>
                        <Copy size={14} /> {copied === link ? 'Copiado' : 'Copiar'}
                      </button>
                    </div>
                  </div>
                  {!!missing?.what.length && (
                    <p className="muted tiny">
                      Na prévia do link, falta {new Intl.ListFormat('pt-BR').format(missing.what)}.{' '}
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() => {
                          onClose()
                          openBookDesigner(missing.bookId)
                        }}
                      >
                        Completar no livro
                      </button>
                    </p>
                  )}
                  <ShareSection id="share-link" title="Opções do link" summary="Ligado" closed>
                    <div className="inline-fields">
                      <button type="button" className="btn btn-sm" onClick={() => void copy(`${message}\n${link}`)}>
                        <Copy size={14} /> {copied === `${message}\n${link}` ? 'Copiado' : 'Copiar com o título'}
                      </button>
                      <button type="button" className="btn btn-sm" disabled={busy} onClick={() => void newLink()}>
                        Trocar o link
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={busy}
                        onClick={() => void act(async () => setShare(await updateShare(await sb(), await ensureShare(), { link_token: null })))}
                      >
                        Desligar o link
                      </button>
                    </div>
                    <p className="muted tiny">Trocar ou desligar faz o link que você já mandou parar de funcionar.</p>
                  </ShareSection>
                </>
              ) : (
                <>
                  <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void newLink()}>
                    <Link2 size={15} /> Criar link de leitura
                  </button>
                  <p className="muted tiny">{share ? '' : 'O universo vai para a sua conta na nuvem. '}Dá para desligar o link quando quiser.</p>
                </>
              )}
              <ShareWays title="Sem mandar link" onClose={onClose} />
            </div>

            <div id="share-painel-pessoas" className="share-panel-tab" role="tabpanel" aria-labelledby="share-tab-pessoas" hidden={tab !== 'pessoas'}>
              <p className="small">A pessoa entra no Papirus com o e-mail dela e acha “{universe.name}” em “Compartilhados com você”.</p>
              <form className="share-invite" onSubmit={add}>
                <input
                  className="input"
                  type="email"
                  aria-label="E-mail de quem convidar"
                  placeholder="email@exemplo.com"
                  autoComplete="off"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <select className="input" aria-label="O que pode fazer" value={role} onChange={(e) => setRoleChoice(e.target.value as Choice)}>
                  {CHOICES.map((c) => (
                    <option key={c} value={c}>
                      {CHOICE_LABEL[c]}
                    </option>
                  ))}
                </select>
                <button type="submit" className="btn btn-primary" disabled={busy || !email.trim()}>
                  Convidar
                </button>
              </form>
              <p className="muted tiny">{CHOICE_HINT[role]}</p>
              {notice && (
                <p className="notice small" role="status">
                  {notice}{' '}
                  <button type="button" className="link-btn" onClick={() => void copy(appUrl)}>
                    Copiar o endereço do Papirus
                  </button>
                </p>
              )}
              {members.length ? (
                <ul className="share-members">
                  {members.map((m) => (
                    <li key={m.email}>
                      <span className="share-avatar" aria-hidden="true">
                        {m.email.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="share-email">{m.email}</span>
                      <select
                        className="input input-sm"
                        aria-label={`O que ${m.email} pode fazer`}
                        value={m.role === 'ver' && auEmails.has(m.email) ? 'au' : m.role}
                        disabled={busy}
                        onChange={(e) =>
                          void act(async () => {
                            const next = e.target.value as Choice
                            const serverRole: Role = next === 'au' ? 'ver' : next
                            await setRole(await sb(), await ensureShare(), m.email, serverRole)
                            await allowAU(m.email, next === 'au')
                            setMembers((all) => all.map((x) => (x.email === m.email ? { ...x, role: serverRole } : x)))
                          })
                        }
                      >
                        {CHOICES.map((c) => (
                          <option key={c} value={c}>
                            {CHOICE_LABEL[c]}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="btn-icon btn-sm"
                        aria-label={`Tirar o acesso de ${m.email}`}
                        title="Tirar o acesso"
                        disabled={busy}
                        onClick={() =>
                          void act(async () => {
                            await removeMember(await sb(), user.id, universe.id, m.email)
                            if (auEmails.has(m.email)) await allowAU(m.email, false)
                            setMembers((all) => all.filter((x) => x.email !== m.email))
                          })
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted small">Ninguém convidado ainda.</p>
              )}

              <AUsOfMyWorld />

              <AURequests
                busy={busy}
                onPending={onPending}
                onToggle={(on) =>
                  void act(async () => {
                    // Aberto a pedidos, o mundo já fica compartilhado: aceitar um pedido é só convidar.
                    if (on) await ensureShare()
                    await setWorldOpen(await sb(), user.id, universe, on)
                  })
                }
                onAccept={(r) =>
                  void act(async () => {
                    const client = await sb()
                    const already = members.some((m) => m.email === normalizeEmail(r.requester_email))
                    if (!already) await invite(client, await ensureShare(), r.requester_email, 'ver')
                    await allowAU(r.requester_email, true)
                    await answerAU(client, r, 'aceito')
                    setMembers(await listMembers(client, user.id, universe.id))
                    setNotice(`Pronto: ${r.requester_email} pode ver “${universe.name}” e criar um AU. Ela recebe o aviso na Atividade, na Comunidade.`)
                  })
                }
                onDecline={(r) => void act(async () => answerAU(await sb(), r, 'recusado'))}
              />
            </div>

            {share && (
              <>
                <ShareSection id="share-segredos" title="Segredos" closed summary={share.show_secrets ? 'Quem lê também vê' : 'Escondidos de quem só lê'}>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={share.show_secrets}
                      disabled={busy}
                      onChange={(e) => {
                        // Lê o marcador já: depois do primeiro `await`, a caixa (controlada) já voltou ao valor de antes.
                        const show = e.target.checked
                        void act(async () => {
                          const client = await sb()
                          const next = await updateShare(client, share, { show_secrets: show })
                          await flush()
                          await refreshReaderCopy(client, next, universe)
                          setShare(next)
                        })
                      }}
                    />{' '}
                    Quem só pode ver (e o link) também vê o que é secreto
                  </label>
                  <p className="muted tiny">
                    Desmarcado, fichas, fatos e ligações secretas e os trechos [segredo] não saem do seu Papirus para quem só lê. Quem pode editar vê tudo.
                  </p>
                </ShareSection>

                <div className="share-stop">
                  {confirmStop ? (
                    <>
                      <span className="small">Tirar o acesso de todo mundo e desligar o link?</span>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        disabled={busy}
                        onClick={() =>
                          void act(async () => {
                            await stopSharing(await sb(), user.id, universe.id)
                            setShare(null)
                            setMembers([])
                            setConfirmStop(false)
                          })
                        }
                      >
                        Parar de compartilhar
                      </button>
                      <button type="button" className="btn btn-sm btn-ghost" onClick={() => setConfirmStop(false)}>
                        Cancelar
                      </button>
                    </>
                  ) : (
                    <button type="button" className="link-btn small" onClick={() => setConfirmStop(true)}>
                      Parar de compartilhar
                    </button>
                  )}
                </div>
              </>
            )}
          </>
        )}
        {error && (
          <p className="notice notice-error small" role="alert">
            {error}
          </p>
        )}
      </div>
    </Modal>
  )
}

/**
 * Compartilhar é a porta única para mostrar o texto: ler aqui como leitor e baixar o livro não
 * precisam de conta; o link e o convite precisam.
 */
function ShareWays({ title, onClose }: { title: string; onClose: () => void }) {
  const { universe, openReader, go, hiddenViews } = useWorkspace()
  if (!universe.scenes.some((s) => s.text.trim())) return null
  return (
    <section className="share-ways" aria-label={title}>
      <p className="small muted">{title}</p>
      <div className="inline-fields">
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => {
            onClose()
            openReader()
          }}
        >
          <BookOpen size={14} /> Ler aqui, como leitor
        </button>
        {!hiddenViews.includes('livro') && (
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              onClose()
              go('livro')
            }}
          >
            <Download size={14} /> Baixar PDF, EPUB ou Word
          </button>
        )}
      </div>
    </section>
  )
}
