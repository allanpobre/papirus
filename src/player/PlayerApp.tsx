import { Megaphone, Moon, Radio, Sun } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { alive, PRESENCE_EVERY, useNow, withPresence, type Present } from '../share/presence'
import { fetchCodex, joinTable, type ServerConfig, type TableNotice, type TablePresence, type TableRoll, type TableSheet, type TableVoice } from '../share/server'
import { DEPTH_RANK, revealedSince, sameReveals, type CodexSnapshot } from '../share/snapshot'
import { CardArt } from '../ui/CardArt'
import { fold } from '../logic/text'
import { recall, remember } from '../state/prefs'
import { justEnded, ShownCard, VoiceCard } from './PlayerVoice'
import { PlayerTable, type FeedRoll } from './PlayerTable'
import { CodexDoc } from '../views/rpg/CodexDoc'
import { useMesaSector } from '../rpg/useMesaSector'
import { sessionName } from '../rpg/sessionLife'
import { PageHelp } from '../ui/PageTour'
import { useMediaQuery } from '../ui/useMediaQuery'
import '@fontsource/cinzel/400.css'
import '@fontsource/cinzel/600.css'
import '../styles/mesa.css'

const POLL_MS = 20_000
/** De quanto em quanto tempo o celular manda de novo a ficha que ainda não chegou ao mestre. */
const RESEND_SHEET_MS = 6000

/** O que este celular já respondeu das Estrelas e desejos: a sessão e, se mandou, se já chegou. */
type Voiced = { session: string; sent: TableVoice | null; got: boolean }
const timeFmt = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })

/** Um momento na tela inteira do celular: a sessão começou ou terminou, um aviso, uma revelação. */
interface Moment {
  id: string
  kind: 'comecou' | 'terminou' | 'aviso' | 'revelou'
  tone?: TableNotice['tone']
  kicker: string
  title: string
  sub: string
  /** "Da última vez…": o resumo da sessão anterior, se o mestre o publicou. Com ele, o quadro fica mais tempo. */
  told?: string
  /** A carta que o mestre virou: o quadro mostra ela, e não só o nome. */
  card?: NonNullable<CodexSnapshot['shown']>
  /** Quanto se sabia quando ela virou: se o mestre desfizer, a carta sai da tela. */
  depth?: number
}

const NOTICE_KICKER: Record<TableNotice['tone'], string> = { aviso: 'Aviso do mestre', perigo: 'Perigo!', misterio: 'Algo acontece' }

/**
 * O Codex no celular dos jogadores: sem nada do universo além do que o mestre revelou.
 * Atualiza na hora pelo aviso do servidor e, por garantia, a cada 20 s. O jogador rola
 * pela própria ficha: a rolagem vai, pelo mesmo canal ao vivo, para o mestre e o grupo.
 */
export default function PlayerApp({ id, server }: { id: string; server: ServerConfig | null }) {
  const [codex, setCodex] = useState<CodexSnapshot | null>(null)
  // No computador, o Codex fica numa coluna inteira; no celular, em partes que abrem e fecham.
  const wide = useMediaQuery('(min-width: 960px)')
  const current = useRef<CodexSnapshot | null>(null)
  const [updatedAt, setUpdatedAt] = useState<string | null>(null)
  const [state, setState] = useState<'carregando' | 'ok' | 'sumiu' | 'erro'>('carregando')
  const [error, setError] = useState('')
  const [live, setLive] = useState(false)
  // O canal já esteve ao vivo e caiu (o celular dormiu): aparece como "Reconectando…" até voltar. E se o aparelho está sem rede.
  const [dropped, setDropped] = useState(false)
  const [offline, setOffline] = useState(() => navigator.onLine === false)
  const [fresh, setFresh] = useState(false)
  const [me, setMe] = useState<string | null>(() => recall(`codex-eu:${id}`))
  const [feed, setFeed] = useState<FeedRoll[]>([])
  const table = useRef<ReturnType<typeof joinTable> | null>(null)
  // O personagem que este jogador criou e ainda não chegou ao Papirus do mestre (guardado: sobrevive a recarregar).
  const [pendingSheet, setPendingSheet] = useState<TableSheet | null>(() => {
    try {
      return JSON.parse(recall(`codex-ficha:${id}`) ?? 'null') as TableSheet | null
    } catch {
      return null
    }
  })
  const waiting = useRef(pendingSheet)
  const setWaiting = useCallback(
    (s: TableSheet | null) => {
      waiting.current = s
      setPendingSheet(s)
      remember(`codex-ficha:${id}`, s ? JSON.stringify(s) : null)
    },
    [id],
  )
  // Estrelas e desejos da sessão que terminou: guardado aqui até o mestre confirmar que recebeu.
  // Uma por sessão: responder a de hoje não apaga a de antes que ainda não chegou.
  const [voiced, setVoiced] = useState<Voiced[]>(() => {
    try {
      const saved: unknown = JSON.parse(recall(`codex-voz:${id}`) ?? '[]')
      return Array.isArray(saved) ? (saved as Voiced[]) : []
    } catch {
      return []
    }
  })
  const voicedNow = useRef(voiced)
  const answerVoice = useCallback(
    (v: Voiced) => {
      const next = [...voicedNow.current.filter((x) => x.session !== v.session), v].slice(-6)
      voicedNow.current = next
      setVoiced(next)
      remember(`codex-voz:${id}`, JSON.stringify(next))
    },
    [id],
  )
  // Quem está na mesa: este celular avisa (com o personagem escolhido) e ouve os outros.
  const [presenceId] = useState(() => crypto.randomUUID())
  const [people, setPeople] = useState<Present[]>([])
  const mine = useRef<TablePresence>({ id: presenceId, role: 'jogador', who: me })
  const now = useNow()
  // Os momentos na tela inteira (a sessão começou, um aviso do mestre, uma revelação), um de cada vez.
  const [moments, setMoments] = useState<Moment[]>([])
  const moment = moments[0] ?? null
  const push = useCallback((m: Moment) => setMoments((q) => (q.some((x) => x.id === m.id) ? q : [...q, m].slice(-4))), [])
  const dismiss = useCallback(() => setMoments((q) => q.slice(1)), [])
  // Os avisos já vistos: os que existiam ao abrir o Codex não pulam na tela.
  const seenNotices = useRef<Set<string> | null>(null)
  const showNotice = useCallback(
    (n: TableNotice) => {
      const seen = (seenNotices.current ??= new Set())
      if (seen.has(n.id)) return
      seen.add(n.id)
      push({ id: n.id, kind: 'aviso', tone: n.tone, kicker: NOTICE_KICKER[n.tone], title: n.text, sub: `às ${timeFmt.format(new Date(n.at))}` })
      navigator.vibrate?.(n.tone === 'perigo' ? [220, 90, 220, 90, 320] : [120, 80, 120])
    },
    [push],
  )
  const [dark, setDark] = useState(() => document.documentElement.getAttribute('data-theme') === 'dark' || (!document.documentElement.hasAttribute('data-theme') && matchMedia('(prefers-color-scheme: dark)').matches))

  // O tema da mesa, escolhido pelo mestre; aqui só se troca entre claro e escuro.
  useMesaSector(codex?.theme ?? null, dark)

  const load = useCallback(async () => {
    if (!server) return
    try {
      const r = await fetchCodex(server, id)
      if (!r) {
        setState('sumiu')
        return
      }
      const prev = current.current
      // O aviso é para o que foi revelado; a vida do grupo e a vez no combate mudam o tempo todo.
      if (prev && !sameReveals(prev, r.data)) {
        setFresh(true)
        setTimeout(() => setFresh(false), 2500)
      }
      // Sessão que começa ou termina com o Codex aberto: um momento na tela inteira.
      const was = prev?.session ?? null
      const is = r.data.session ?? null
      if (prev && is && (!was || was.number !== is.number)) {
        push({ id: `comecou-${is.number}`, kind: 'comecou', kicker: 'A sessão começou', title: is.title || `Sessão ${is.number}`, sub: 'O mestre está na mesa. Boa sessão!', told: r.data.journal?.find((j) => j.number === is.number - 1)?.text })
        navigator.vibrate?.([120, 80, 120])
      } else if (prev && was && !is) push({ id: `terminou-${was.number}`, kind: 'terminou', kicker: 'A sessão terminou', title: was.title || `Sessão ${was.number}`, sub: 'Até a próxima.' })
      // Avisos do mestre que ainda não apareceram (chegam também pelo canal, na hora).
      const notices = r.data.notices ?? []
      if (prev) notices.forEach(showNotice)
      else for (const n of notices) (seenNotices.current ??= new Set()).add(n.id)
      // Os testes pedidos (e a iniciativa) abrem no meio da tela, com o botão de rolar: ficam no PlayerTable.
      // O que o mestre acabou de revelar.
      const learned = prev ? revealedSince(prev, r.data) : []
      // Virou uma carta: ela aparece inteira, no lugar da anterior de quem é o mesmo. O mestre desfez: a que estava na tela sai.
      const shown = r.data.shown ?? null
      const card = shown && learned.some((l) => l === shown.name || l === `mais sobre ${shown.name}`) ? shown : null
      const depthOf = (name: string) => Math.max(-1, ...r.data.sections.flatMap((sec) => sec.entries.filter((e) => e.name === name).map((e) => DEPTH_RANK[e.depth])))
      setMoments((q) => {
        const left = q.filter((m) => !m.card || (m.card.name !== card?.name && depthOf(m.card.name) >= (m.depth ?? 0)))
        return left.length === q.length ? q : left
      })
      if (card) push({ id: `revelou-${r.updatedAt}`, kind: 'revelou', kicker: 'O grupo descobriu', title: card.name, sub: learned.length > 1 ? 'e mais novidades em “O grupo sabe”' : 'Está em “O grupo sabe”.', card, depth: depthOf(card.name) })
      else if (learned.length)
        push({
          id: `revelou-${r.updatedAt}`,
          kind: 'revelou',
          kicker: 'O mestre revelou',
          title: learned[0],
          sub: learned.length > 1 ? `e mais ${learned.length - 1} ${learned.length > 2 ? 'novidades' : 'novidade'} em “O grupo sabe”` : 'Está em “O grupo sabe”.',
        })
      // O personagem que este jogador criou chegou: o Codex já o tem, e o celular passa a ser ele.
      const arrived = waiting.current && r.data.party.find((p) => fold(p.name) === fold(waiting.current!.name))
      if (arrived) {
        setWaiting(null)
        setMe(arrived.name)
        remember(`codex-eu:${id}`, arrived.name)
      }
      current.current = r.data
      setCodex(r.data)
      setUpdatedAt(r.updatedAt)
      setState('ok')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setState((s) => (s === 'ok' ? 'ok' : 'erro'))
    }
  }, [server, id, push, showNotice, setWaiting])

  // Enquanto a ficha não chega, o celular manda de novo de tempos em tempos (o canal não guarda nada:
  // só entrega se o Papirus do mestre estiver aberto naquela hora).
  useEffect(() => {
    if (!pendingSheet) return
    const again = setInterval(() => document.visibilityState === 'visible' && void table.current?.sendSheet(pendingSheet).catch(() => undefined), RESEND_SHEET_MS)
    return () => clearInterval(again)
  }, [pendingSheet])

  // A estrela e o desejo vão de novo até o mestre confirmar (ele pode ter fechado o Papirus logo depois da sessão).
  useEffect(() => {
    const waiting = voiced.flatMap((v) => (v.sent && !v.got ? [v.sent] : []))
    if (!waiting.length) return
    const again = setInterval(() => document.visibilityState === 'visible' && waiting.forEach((v) => void table.current?.sendVoice(v).catch(() => undefined)), RESEND_SHEET_MS)
    return () => clearInterval(again)
  }, [voiced])

  useEffect(() => {
    if (!server) return
    const first = setTimeout(() => void load(), 0)
    const timer = setInterval(() => void load(), POLL_MS)
    // O celular acordou ou a rede voltou: confere o Codex agora e, se o canal caiu, refaz sem esperar a volta automática.
    const wake = () => {
      void load()
      void table.current?.reconnect().catch(() => undefined)
    }
    const onVisible = () => document.visibilityState === 'visible' && wake()
    const onOnline = () => {
      setOffline(false)
      wake()
    }
    const onOffline = () => setOffline(true)
    document.addEventListener('visibilitychange', onVisible)
    addEventListener('online', onOnline)
    addEventListener('offline', onOffline)
    const t = joinTable(server, id, {
      update: () => void load(),
      status: (l, d) => {
        setLive(l)
        setDropped(d)
      },
      roll: (r) => setFeed((f) => (f.some((x) => x.id === r.id) ? f : [r, ...f].slice(0, 12))),
      check: (c) => {
        const v = voicedNow.current.find((x) => x.sent?.id === c.id)
        if (v) answerVoice({ ...v, got: true })
        setFeed((f) => f.map((x) => (x.id === c.id ? { ...x, verdict: c.verdict, tone: c.tone, checked: true } : x)))
      },
      presence: (p) => setPeople((l) => withPresence(l, p, Date.now())),
      left: (gone) => setPeople((l) => l.filter((p) => p.id !== gone)),
      ask: () => void t.sendPresence(mine.current).catch(() => undefined),
      notice: showNotice,
    })
    table.current = t
    // Chegou: pergunta quem já está e avisa que está; depois, avisa de tempos em tempos.
    void t.ask().catch(() => undefined)
    void t.sendPresence(mine.current).catch(() => undefined)
    const beat = setInterval(() => document.visibilityState === 'visible' && void t.sendPresence(mine.current).catch(() => undefined), PRESENCE_EVERY)
    const onBack = () => document.visibilityState === 'visible' && void t.sendPresence(mine.current).catch(() => undefined)
    const onLeave = () => void t.sendLeft(mine.current.id).catch(() => undefined)
    document.addEventListener('visibilitychange', onBack)
    addEventListener('pagehide', onLeave)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
      clearInterval(beat)
      document.removeEventListener('visibilitychange', onVisible)
      removeEventListener('online', onOnline)
      removeEventListener('offline', onOffline)
      document.removeEventListener('visibilitychange', onBack)
      removeEventListener('pagehide', onLeave)
      onLeave()
      t.leave()
      table.current = null
    }
  }, [server, id, load, showNotice, answerVoice])

  // Trocou de personagem: a mesa fica sabendo.
  useEffect(() => {
    mine.current = { id: presenceId, role: 'jogador', who: me }
    void table.current?.sendPresence(mine.current).catch(() => undefined)
  }, [me, presenceId])

  // O momento some sozinho depois de um tempo (ou com um toque, ou Esc), e vem o próximo.
  useEffect(() => {
    if (!moment) return
    const t = setTimeout(dismiss, moment.told ? 15_000 : moment.card ? 12_000 : 6000)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && dismiss()
    addEventListener('keydown', onKey)
    return () => {
      clearTimeout(t)
      removeEventListener('keydown', onKey)
    }
  }, [moment, dismiss])

  const roll = (r: TableRoll) => {
    setFeed((f) => [{ ...r, mine: true }, ...f].slice(0, 12))
    void table.current?.sendRoll(r).catch(() => undefined)
  }
  const createSheet = (s: TableSheet) => {
    setWaiting(s)
    void table.current?.sendSheet(s).catch(() => undefined)
  }
  const ended = codex ? justEnded(codex, now) : null
  const voice = ended ? voiced.find((v) => v.session === ended.id) : undefined
  const sendVoice = (star: string, wish: string) => {
    if (!ended) return
    const v: TableVoice = { id: crypto.randomUUID(), session: ended.id, who: me ?? '', star, wish }
    answerVoice({ session: ended.id, sent: v, got: false })
    void table.current?.sendVoice(v).catch(() => undefined)
  }
  const chooseMe = (name: string | null) => {
    setMe(name)
    remember(`codex-eu:${id}`, name)
  }

  useEffect(() => {
    document.title = codex ? `${codex.group} · Mesa` : 'Mesa'
  }, [codex])

  const toggleTheme = () => {
    const next = !dark
    setDark(next)
    document.documentElement.setAttribute('data-theme', next ? 'dark' : 'light')
  }

  return (
    <div className={`player${codex ? ' has-dock' : ''}`}>
      <header className="player-top">
        <span className="player-brand">{codex ? codex.universe : 'Mesa'}</span>
        {codex?.session && (
          <span className="player-session" title={codex.session.title}>
            <span className="live-dot" aria-hidden="true" /> Sessão {codex.session.number}
          </span>
        )}
        <span
          className={`player-live${live ? ' on' : ''}${!live && (dropped || offline) ? ' is-lost' : ''}`}
          role="status"
          title={live ? 'Recebendo na hora' : offline ? 'Sem internet: volta sozinho quando a rede voltar' : dropped ? 'A conexão caiu: tentando de novo' : 'Atualiza a cada 20 segundos'}
        >
          <Radio size={13} aria-hidden="true" /> {live ? 'ao vivo' : offline ? 'sem internet' : dropped ? 'Reconectando…' : 'atualiza sozinho'}
        </span>
        <PageHelp tour="codex-jogador" />
        <button type="button" className="btn-icon" aria-label={dark ? 'Tema claro' : 'Tema escuro'} onClick={toggleTheme}>
          {dark ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </header>
      <main className={`player-main${fresh ? ' player-fresh' : ''}`}>
        {!server ? (
          <p className="notice notice-error">Este link está incompleto: falta o endereço do servidor. Peça um link novo ao mestre.</p>
        ) : state === 'carregando' ? (
          <p className="muted">Abrindo a mesa…</p>
        ) : state === 'sumiu' ? (
          <p className="notice">Este link não funciona mais. Peça um novo ao mestre.</p>
        ) : state === 'erro' && !codex ? (
          <p className="notice notice-error" role="alert">
            Não foi possível abrir a mesa: {error}
          </p>
        ) : codex ? (
          <>
            {fresh && (
              <p className="player-new" role="status">
                Novidades do mestre
              </p>
            )}
            {ended && (!voice || voice.sent) && (
              <VoiceCard
                key={ended.id}
                ended={ended}
                said={voice?.sent?.star}
                state={!voice ? 'pergunta' : voice.got ? 'chegou' : 'enviando'}
                gmHere={alive(people, now).some((p) => p.role === 'mestre')}
                onSend={sendVoice}
                onSkip={() => answerVoice({ session: ended.id, sent: null, got: false })}
              />
            )}
            <PlayerTable
              codex={codex}
              lit={Boolean(moment)}
              me={me && codex.party.some((p) => p.name === me) ? me : null}
              onMe={chooseMe}
              feed={feed}
              onRoll={roll}
              onTurn={(to) => me && void table.current?.sendTurn({ id: crypto.randomUUID(), who: me, ...(to ? { to } : {}) }).catch(() => undefined)}
              onStep={(x, y) => me && void table.current?.sendStep({ id: crypto.randomUUID(), who: me, x, y }).catch(() => undefined)}
              pendingSheet={pendingSheet}
              onCreate={createSheet}
              onCancelCreate={() => setWaiting(null)}
              gmHere={alive(people, now).some((p) => p.role === 'mestre')}
              live={
                <>
                  <AtTable people={alive(people, now)} session={codex.session ?? null} me={me && codex.party.some((p) => p.name === me) ? me : null} />
                  {codex.session && codex.notices?.length ? <LastNotice notice={codex.notices.at(-1)!} /> : null}
                  {codex.shown && <ShownCard shown={codex.shown} />}
                </>
              }
              codexView={
                <>
                  <CodexDoc codex={codex} me={me ?? undefined} folded={!wide} />
                  {updatedAt && <p className="muted tiny player-foot">Atualizado às {timeFmt.format(new Date(updatedAt))} · feito com Papirus</p>}
                </>
              }
            />
          </>
        ) : null}
      </main>
      {moment && (
        <div key={moment.id} className={`player-moment is-${moment.kind}${moment.tone ? ` tone-${moment.tone}` : ''}${moment.told ? ' is-told' : ''}${moment.card ? ' is-carta' : ''}`} role={moment.tone === 'perigo' ? 'alert' : 'status'} onClick={dismiss}>
          <p className="player-moment-kicker">{moment.kicker}</p>
          {moment.card ? (
            <div className="carta is-virada">
              <CardArt name={moment.card.name} image={moment.card.image} />
              <span className="carta-texto">
                <strong>{moment.card.name}</strong>
                {moment.card.summary && <span>{moment.card.summary}</span>}
              </span>
            </div>
          ) : (
            <p className="player-moment-title">{moment.title}</p>
          )}
          {moment.told ? (
            <p className="player-moment-told">
              <b>Da última vez…</b> {moment.told}
            </p>
          ) : (
            <p className="player-moment-sub">{moment.sub}</p>
          )}
        </div>
      )}
    </div>
  )
}

/** O último aviso do mestre, para quem piscou e perdeu. */
function LastNotice({ notice }: { notice: TableNotice }) {
  return (
    <p className={`player-notice tone-${notice.tone}`}>
      <Megaphone size={15} aria-hidden="true" />
      <span>
        <span className="player-notice-h">
          {NOTICE_KICKER[notice.tone]} · {timeFmt.format(new Date(notice.at))}
        </span>{' '}
        {notice.text}
      </span>
    </p>
  )
}

/** Quem está na mesa agora, visto do celular: o mestre e os jogadores (pelo personagem). */
function AtTable({ people, session, me }: { people: Present[]; session: CodexSnapshot['session'] | null; me: string | null }) {
  const gm = people.some((p) => p.role === 'mestre')
  const names = [...new Set(people.filter((p) => p.role === 'jogador' && p.who !== me).map((p) => p.who ?? 'alguém'))]
  if (!gm && !names.length && !session) return null
  return (
    <section className="player-people" aria-label="Conectados agora">
      <span className="player-people-h">{session ? [`Sessão ${session.number}`, sessionName(session.number, session.title)].filter(Boolean).join(' · ') : 'Conectados agora'}</span>
      <span className="player-people-list">
        {gm && <span className="player-person is-gm">Mestre</span>}
        {names.map((n) => (
          <span key={n} className="player-person">
            {n}
          </span>
        ))}
        <span className="player-person is-me">{me ? `${me} (você)` : 'você'}</span>
      </span>
    </section>
  )
}
