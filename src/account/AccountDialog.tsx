import { BookOpen, Cloud, CloudOff, Eye, EyeOff, LogIn, Mail, MailCheck, UserPlus, Users } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Library } from '../persistence/repository'
import type { Prefs } from '../state/prefs'
import { BrandMark } from '../shell/Brand'
import { BUILD_SERVER } from '../share/server'
import { saveProfile, suggestHandle } from '../social/social'
import { SocialDialog } from '../social/SocialDialog'
import { Field } from '../ui/bits'
import { Modal } from '../ui/Modal'
import { ServerFields } from '../views/ServerCard'
import { accountServer, authClient, googleEnabled, resendConfirmation, sendMagicLink, sendPasswordReset, signIn, signInWithGoogle, signUp, useAccount, verifyCode, type CodeKind } from './auth'
import type { ServerConfig } from '../share/server'
import { installedAdvice } from './linkAdvice'

export type AccountMode = 'entrar' | 'criar' | 'link'

/** O alto de cada jeito de entrar: título e uma frase. */
const HEAD: Record<AccountMode, [string, string]> = {
  entrar: ['Que bom te ver', 'Entre para ver seus universos em todos os seus aparelhos.'],
  criar: ['Crie sua conta', 'É grátis e leva meio minuto.'],
  link: ['Entrar sem senha', 'Mandamos um link para o seu e-mail. Abra-o no aparelho em que quer entrar.'],
}

/** O “G” colorido do Google (o desenho oficial, no tamanho do ícone dos outros botões). */
function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  )
}

/** Cada tipo de e-mail tem o seu botão: o que acontece depois de digitar o código. */
const CODE_BUTTON: Record<CodeKind, string> = { email: 'Entrar com o código', signup: 'Confirmar a conta', recovery: 'Continuar com o código' }

/**
 * Digitar o código do e-mail, no lugar de abrir o link (que no iPhone cai no Safari, e não no app da tela inicial).
 * Só serve se o e-mail trouxe o código (modelos em supabase/emails.md): por isso o texto fala "se trouxe".
 */
function CodeBox({ server, email, kind, onRecovered }: { server: ServerConfig; email: string; kind: CodeKind; onRecovered: () => void }) {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submit = async () => {
    setBusy(true)
    setError(null)
    try {
      await verifyCode(server, email, code, kind)
      // Trocar a senha: a janela da senha nova abre sozinha; esta fecha para não ficar uma por baixo da outra.
      if (kind === 'recovery') onRecovered()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setBusy(false)
    }
  }
  return (
    <form
      className="auth-code"
      onSubmit={(e) => {
        e.preventDefault()
        void submit()
      }}
    >
      <Field label="Código do e-mail" hint="Se o e-mail trouxe um código de 6 números, digite aqui: dá para entrar sem abrir o link.">
        {(id) => (
          <input
            id={id}
            className="input auth-input auth-code-input"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={12}
            placeholder="000000"
            value={code}
            aria-invalid={!!error}
            onChange={(e) => setCode(e.target.value)}
          />
        )}
      </Field>
      {error && (
        <p className="notice notice-error small" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn auth-alt" disabled={busy || !code.trim()}>
        {busy ? 'Aguarde…' : CODE_BUTTON[kind]}
      </button>
    </form>
  )
}

/** Entrar ou criar conta; com conta, abre o perfil, os amigos e a sincronização. */
export function AccountDialog({
  library,
  prefs,
  setPref,
  onClose,
  onSynced,
  atHome,
  initialMode = 'entrar',
}: {
  library: Library | null
  prefs: Prefs
  setPref: <K extends keyof Prefs>(k: K, v: Prefs[K]) => void
  onClose: () => void
  onSynced?: () => void
  /** Em Seus universos, sem universo aberto. */
  atHome?: boolean
  /** Abrir já em "Criar conta" (o cartão da tela inicial, o link da apresentação). */
  initialMode?: AccountMode
}) {
  const { user, server, loading } = useAccount()
  const [mode, setMode] = useState<AccountMode>(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [checkEmail, setCheckEmail] = useState<string | null>(null)
  /** Mandamos um e-mail com código (entrar sem senha, esqueci a senha): para quem, e para quê. */
  const [codeFor, setCodeFor] = useState<{ email: string; kind: CodeKind } | null>(null)
  // Pelas preferências, não pela conta: aberta por ?entrar, a janela nasce antes de a conta ligar o servidor.
  const [showServer, setShowServer] = useState(() => !server && !accountServer(prefs))
  const [localCount, setLocalCount] = useState(0)
  const emailRef = useRef<HTMLInputElement>(null)
  // O Google só aparece se estiver ligado neste servidor (o painel do Supabase diz).
  const [google, setGoogle] = useState(false)
  useEffect(() => {
    if (!server) return
    let off = false
    void googleEnabled(server).then((on) => !off && setGoogle(on))
    return () => {
      off = true
    }
  }, [server])

  // Quantos universos deste aparelho vão junto para a conta (os exemplos ficam só aqui).
  useEffect(() => {
    let off = false
    void library
      ?.list()
      .then((list) => !off && setLocalCount(list.filter((e) => !e.sample && !e.cloudCopyOf).length))
      .catch(() => undefined)
    return () => {
      off = true
    }
  }, [library])

  if (user && server)
    return (
      <SocialDialog
        library={library}
        onSynced={onSynced}
        atHome={atHome}
        publicUrl={prefs.publicUrl}
        onClose={onClose}
        shareProgress={{ on: prefs.shareProgress, set: (on) => setPref('shareProgress', on) }}
      />
    )

  const act = async (fn: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await fn()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  const switchMode = (m: AccountMode) => {
    setMode(m)
    setError(null)
    setNotice(null)
    setCodeFor(null)
  }

  const typed = email.trim()

  const submit = () =>
    act(async () => {
      if (!server) return
      if (mode === 'entrar') {
        await signIn(server, typed, password)
      } else if (mode === 'link') {
        await sendMagicLink(server, typed)
        setCodeFor({ email: typed, kind: 'email' })
        setNotice(`Enviamos um link para ${typed}. Abra-o no aparelho em que quer entrar; ele vale uma vez só e por pouco tempo. Não chegou? Olhe o spam.${installedAdvice()}`)
      } else {
        if (password.length < 6) throw new Error('A senha precisa ter pelo menos 6 caracteres.')
        // O @ nasce do e-mail (dá para trocar depois em Sua conta); o nome, se a pessoa escreveu.
        const profile = { handle: suggestHandle(typed), name: name.trim(), bio: '' }
        const needsConfirm = await signUp(server, typed, password, profile)
        if (needsConfirm) {
          setCheckEmail(typed)
          return
        }
        // Entrou direto: o perfil já nasce agora (sem o script social, fica para depois).
        const { data } = await (await authClient(server)).auth.getUser()
        if (data.user) await saveProfile(await authClient(server), data.user.id, { ...profile, avatar: null }).catch(() => undefined)
      }
    })

  const forgot = () => {
    if (!server) return
    if (!typed) {
      setNotice(null)
      setError('Escreva seu e-mail acima e toque de novo em “Esqueci a senha”.')
      emailRef.current?.focus()
      return
    }
    void act(async () => {
      await sendPasswordReset(server, typed)
      setCodeFor({ email: typed, kind: 'recovery' })
      setNotice(`Se existir uma conta com ${typed}, chegou um e-mail. Abra o link e o Papirus pede a senha nova. Não chegou? Olhe o spam.${installedAdvice()}`)
    })
  }

  // O servidor das contas só aparece para quem usa um servidor próprio (o do app não precisa de explicação).
  const customServer = !!server && !(BUILD_SERVER && BUILD_SERVER.url === server.url && BUILD_SERVER.anonKey === server.anonKey)

  if (checkEmail) {
    return (
      <Modal title="Entrar no Papirus" bare className="modal-auth" size="sm" onClose={onClose}>
        <div className="auth">
          <div className="auth-seal" aria-hidden="true">
            <MailCheck size={28} />
          </div>
          <h3 className="auth-title">Confira seu e-mail</h3>
          <p className="auth-sub">
            Mandamos um link para <strong>{checkEmail}</strong>. Abra-o neste aparelho para confirmar a conta.{installedAdvice()}
          </p>
          {server && <CodeBox server={server} email={checkEmail} kind="signup" onRecovered={onClose} />}
          <button
            type="button"
            className="btn btn-primary auth-submit"
            onClick={() => {
              setCheckEmail(null)
              switchMode('entrar')
            }}
          >
            <LogIn size={16} aria-hidden="true" /> Já confirmei: entrar
          </button>
          <button
            type="button"
            className="btn auth-alt"
            disabled={busy}
            onClick={() =>
              server &&
              void act(async () => {
                await resendConfirmation(server, checkEmail)
                setNotice(`Mandamos de novo para ${checkEmail}. Não chegou? Olhe o spam.`)
              })
            }
          >
            <Mail size={16} aria-hidden="true" /> Mandar o e-mail de novo
          </button>
          <button
            type="button"
            className="link-btn small auth-center"
            onClick={() => {
              setCheckEmail(null)
              switchMode('criar')
            }}
          >
            Usar outro e-mail
          </button>
          {error && (
            <p className="notice notice-error small" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="notice small" role="status">
              {notice}
            </p>
          )}
        </div>
      </Modal>
    )
  }

  const [title, sub] = HEAD[mode]
  const goesAlong =
    mode !== 'link' && localCount > 0
      ? `${localCount === 1 ? 'O universo deste aparelho vai junto' : `Os ${localCount} universos deste aparelho vão junto`} para a sua conta. Nada é apagado daqui.`
      : null

  return (
    <Modal title="Entrar no Papirus" bare className="modal-auth" size="sm" onClose={onClose} help="entrar">
      <div className="auth">
        <div className="auth-seal" aria-hidden="true">
          <BrandMark size={30} />
        </div>
        <h3 className="auth-title">{title}</h3>
        <p className="auth-sub">{sub}</p>

        {!server || showServer ? (
          <div className="auth-server">
            {!server && (
              <p className="notice small">
                <CloudOff size={14} aria-hidden="true" /> Falta configurar o servidor das contas.
              </p>
            )}
            <ServerFields prefs={prefs} setPref={setPref} />
            {server && (
              <button type="button" className="link-btn small" onClick={() => setShowServer(false)}>
                Pronto
              </button>
            )}
          </div>
        ) : (
          <>
            {mode === 'criar' && (
              <ul className="auth-perks">
                <li>
                  <Cloud size={16} aria-hidden="true" /> Seus universos em todos os seus aparelhos
                </li>
                <li>
                  <BookOpen size={16} aria-hidden="true" /> Uma estante para amigos lerem seus livros
                </li>
                <li>
                  <Users size={16} aria-hidden="true" /> Amigos, desafios de escrita e comentários
                </li>
              </ul>
            )}

            {google && mode !== 'link' && (
              <>
                <button type="button" className="btn auth-alt auth-google" disabled={busy} onClick={() => void act(async () => void (await signInWithGoogle(server)))}>
                  <GoogleG /> Continuar com o Google
                </button>
                <p className="auth-or">
                  <span>ou, com e-mail</span>
                </p>
              </>
            )}

            <form
              className="auth-form"
              onSubmit={(e) => {
                e.preventDefault()
                void submit()
              }}
            >
              <Field label="E-mail">
                {(id) => <input ref={emailRef} id={id} className="input auth-input" type="email" autoComplete="email" inputMode="email" required value={email} onChange={(e) => setEmail(e.target.value)} />}
              </Field>
              {mode !== 'link' && (
                <Field label="Senha" hint={mode === 'criar' ? 'Pelo menos 6 caracteres.' : undefined}>
                  {(id) => (
                    <span className="auth-password">
                      <input
                        id={id}
                        className="input auth-input"
                        type={show ? 'text' : 'password'}
                        autoComplete={mode === 'criar' ? 'new-password' : 'current-password'}
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                      <button type="button" className="btn-icon auth-eye" aria-label={show ? 'Esconder o que digitei' : 'Ver o que digitei'} aria-pressed={show} onClick={() => setShow((v) => !v)}>
                        {show ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </span>
                  )}
                </Field>
              )}
              {mode === 'entrar' && (
                <button type="button" className="link-btn small auth-forgot" onClick={forgot}>
                  Esqueci a senha
                </button>
              )}
              {mode === 'criar' && (
                <Field label="Seu nome (se quiser)" hint="Como aparece para os amigos. O @ sai do e-mail; dá para trocar depois.">
                  {(id) => <input id={id} className="input auth-input" autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />}
                </Field>
              )}

              <button type="submit" className="btn btn-primary auth-submit" disabled={busy || loading}>
                {mode === 'link' ? <Mail size={17} aria-hidden="true" /> : mode === 'entrar' ? <LogIn size={17} aria-hidden="true" /> : <UserPlus size={17} aria-hidden="true" />}
                {busy ? 'Aguarde…' : mode === 'entrar' ? 'Entrar' : mode === 'link' ? 'Mandar o link' : 'Criar conta'}
              </button>
            </form>

            {error && (
              <p className="notice notice-error small" role="alert">
                {error}
              </p>
            )}
            {notice && (
              <p className="notice small" role="status">
                {notice}
              </p>
            )}
            {codeFor && server && <CodeBox key={`${codeFor.kind}|${codeFor.email}`} server={server} email={codeFor.email} kind={codeFor.kind} onRecovered={onClose} />}
            {goesAlong && <p className="auth-note">{goesAlong}</p>}

            {mode !== 'criar' && (
              <>
                <p className="auth-or">
                  <span>ou</span>
                </p>
                {mode === 'entrar' ? (
                  <button type="button" className="btn auth-alt" onClick={() => switchMode('link')}>
                    <Mail size={16} aria-hidden="true" /> Entrar sem senha (link por e-mail)
                  </button>
                ) : (
                  <button type="button" className="btn auth-alt" onClick={() => switchMode('entrar')}>
                    <LogIn size={16} aria-hidden="true" /> Entrar com senha
                  </button>
                )}
              </>
            )}

            {/* Em "Entrar", o Google também cria a conta de quem ainda não tem. */}
            {(mode === 'criar' || (google && mode === 'entrar')) && (
              <p className="auth-note">
                Ao criar a conta, você aceita os{' '}
                <a href="../privacidade/" target="_blank" rel="noreferrer">
                  combinados e a privacidade
                </a>
                . Tem menos de 16 anos? Crie junto com quem é responsável por você.
              </p>
            )}

            <p className="auth-switch">
              {mode === 'criar' ? (
                <>
                  Já tem conta?{' '}
                  <button type="button" className="link-btn" onClick={() => switchMode('entrar')}>
                    Entrar
                  </button>
                </>
              ) : (
                <>
                  Ainda não tem conta?{' '}
                  <button type="button" className="link-btn" onClick={() => switchMode('criar')}>
                    Criar conta
                  </button>
                </>
              )}
            </p>
          </>
        )}

        <p className="auth-optional">
          A conta é opcional: sem ela, tudo continua funcionando neste aparelho.{' '}
          <button type="button" className="link-btn" onClick={onClose}>
            Continuar sem conta
          </button>
        </p>
        {server && customServer && !showServer && (
          <button type="button" className="link-btn tiny auth-server-link" onClick={() => setShowServer(true)}>
            Servidor: {new URL(server.url).host}
          </button>
        )}
      </div>
    </Modal>
  )
}
