import { Maximize2, Radio, Swords } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { knownScenery } from '../rpg/scenery'
import { sessionName } from '../rpg/sessionLife'
import { useMesaSector } from '../rpg/useMesaSector'
import { useNow } from '../share/presence'
import { fetchCodex, joinTable, type TableNotice, type TvLink } from '../share/server'
import type { CodexSnapshot } from '../share/snapshot'
import { watchTvFeed } from '../share/tvWindow'
import { Cenario, DadoOuro } from '../ui/Cenario'
import { ClockFace } from '../ui/ClockFace'
import { NightNumbers } from '../ui/NightNumbers'
import { Rosto } from '../ui/Rosto'
import { Tabuleiro, type TabPiece } from '../ui/Tabuleiro'
import { MomentScreen } from './MomentScreen'
import { noticeMoment, revealMoment, sessionMoment, type Moment } from './moments'
import { RollDrop } from './PlayerPanels'
import type { FeedRoll } from './PlayerTable'
import { justEnded } from './PlayerVoice'
import { useStayLit } from './quiet'
import { rollLabel } from './rollLabel'

const POLL_MS = 20_000
/** Na luta, quanto a última rolagem fica no canto. */
const CORNER_MS = 9000
/** Parado este tempo, o mouse e o botão de tela cheia somem. */
const IDLE_MS = 4000

/** O resumo da última vez se lê junto, em voz alta (umas 14 letras por segundo): fica o tempo de ler, parado no começo e no fim. */
const TOLD_PAUSE = 6000
const toldMs = (text: string) => Math.max(30_000, Math.min(180_000, (text.length / 14) * 1000 + 2 * TOLD_PAUSE))

/** Quantos a fila mostra; numa luta maior, o resto vira "e mais 3". */
const QUEUE_MAX = 16

type Combat = NonNullable<CodexSnapshot['combat']>
type Pc = CodexSnapshot['party'][number]

/**
 * A sessão na TV: só mostra, para a mesa inteira ver de longe. Recebe o mesmo retrato dos jogadores, então nada do que
 * o mestre guarda chega aqui. Vem da janela do Papirus neste computador ou do link da mesa, em outro aparelho.
 */
export default function TvApp({ link }: { link: TvLink }) {
  const { group, from, mesa } = link
  const id = mesa?.id
  const server = mesa?.server ?? null
  const [codex, setCodex] = useState<CodexSnapshot | null>(null)
  const current = useRef<CodexSnapshot | null>(null)
  const [state, setState] = useState<'esperando' | 'ok' | 'sumiu' | 'erro'>('esperando')
  const [lost, setLost] = useState(false)
  const [feed, setFeed] = useState<FeedRoll[]>([])
  const [moments, setMoments] = useState<Moment[]>([])
  const moment = moments[0] ?? null
  const now = useNow()

  const push = useCallback((m: Moment) => setMoments((q) => (q.some((x) => x.id === m.id) ? q : [...q, m].slice(-4))), [])
  const dismiss = useCallback(() => setMoments((q) => q.slice(1)), [])
  const seenNotices = useRef(new Set<string>())
  const showNotice = useCallback(
    (n: TableNotice) => {
      if (seenNotices.current.has(n.id)) return
      seenNotices.current.add(n.id)
      push(noticeMoment(n))
    },
    [push],
  )

  const receive = useCallback(
    (next: CodexSnapshot, updatedAt: string) => {
      const prev = current.current
      const life = prev && sessionMoment(prev, next)
      // O fim da noite já é uma tela inteira: não precisa do aviso antes.
      if (life && life.kind === 'comecou') push(life)
      if (prev) next.notices?.forEach(showNotice)
      else next.notices?.forEach((n) => seenNotices.current.add(n.id))
      const { reveal, keep } = revealMoment(prev, next, updatedAt)
      setMoments(keep)
      if (reveal) push(reveal)
      current.current = next
      setCodex(next)
      setState('ok')
    },
    [push, showNotice],
  )

  // Direto do Papirus aberto neste computador.
  useEffect(() => (group ? watchTvFeed(group, from, { data: (s) => receive(s, s.at), here: (here) => setLost(!here) }) : undefined), [group, from, receive])

  // Pelo link da mesa: o retrato (se não vier da janela ao lado) e os dados que caem nos celulares.
  useEffect(() => {
    if (!server || !id) return
    const load = async () => {
      if (group) return
      try {
        const r = await fetchCodex(server, id)
        if (r) receive(r.data, r.updatedAt)
        else {
          // O mestre desligou o link: a TV não pode continuar mostrando a mesa.
          current.current = null
          setCodex(null)
          setMoments([])
          setFeed([])
          setState('sumiu')
        }
      } catch {
        setState((s) => (s === 'ok' ? s : 'erro'))
      }
    }
    const first = setTimeout(() => void load(), 0)
    const timer = setInterval(() => void load(), POLL_MS)
    const t = joinTable(server, id, {
      update: () => void load(),
      status: (_live, dropped) => !group && setLost(dropped),
      roll: (r) => setFeed((f) => (f.some((x) => x.id === r.id) ? f : [r, ...f].slice(0, 6))),
      check: (c) => setFeed((f) => f.map((x) => (x.id === c.id ? { ...x, verdict: c.verdict, tone: c.tone, checked: true } : x))),
      notice: showNotice,
    })
    const wake = () => {
      if (document.visibilityState !== 'visible') return
      void load()
      void t.reconnect().catch(() => undefined)
    }
    document.addEventListener('visibilitychange', wake)
    addEventListener('online', wake)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
      document.removeEventListener('visibilitychange', wake)
      removeEventListener('online', wake)
      t.leave()
    }
  }, [server, id, group, receive, showNotice])

  useEffect(() => {
    if (!moment) return
    const ms = moment.told ? toldMs(moment.told) : moment.card ? 12_000 : 6000
    const t = setTimeout(dismiss, ms)
    // O resumo que não cabe na tela sobe sozinho, no passo de quem lê: na TV ninguém rola.
    const began = Date.now()
    const roll = moment.told
      ? setInterval(() => {
          const el = document.querySelector('.tv .player-moment-told')
          if (el) el.scrollTop = Math.max(0, Math.min(1, (Date.now() - began - TOLD_PAUSE) / (ms - 2 * TOLD_PAUSE))) * (el.scrollHeight - el.clientHeight)
        }, 60)
      : undefined
    return () => {
      clearTimeout(t)
      clearInterval(roll)
    }
  }, [moment, dismiss])

  useMesaSector(codex?.theme ?? null, true, { night: true })
  useStayLit(true)
  useEffect(() => {
    document.documentElement.classList.add('is-tv')
    return () => document.documentElement.classList.remove('is-tv')
  }, [])
  useEffect(() => {
    document.title = codex?.group ? `${codex.group} · TV` : 'Papirus · TV'
  }, [codex])

  const session = codex?.session
  const combat = codex?.combat
  const scene = codex?.scene
  const ended = codex && !session ? justEnded(codex, now) : null
  const party = codex?.party.filter((p) => p.away !== 'fora') ?? []

  return (
    <div className={`tv${combat ? ' is-luta' : ''}`}>
      <Cenario key={scene?.title ?? 'sem-cena'} scenery={knownScenery(scene?.scenery, scene?.title ?? '', scene?.mood ?? '')} image={scene?.image} className={`palco-fundo${combat ? ' is-luta' : ''}`} />
      <header className="tv-alto">
        <span className="tv-mesa">{codex ? [codex.group, session && `Sessão ${session.number}`].filter(Boolean).join(' · ') : 'Papirus'}</span>
        {lost && (
          <span className="tv-perdeu" role="status">
            <Radio size="1em" aria-hidden="true" /> {group ? 'O Papirus do mestre foi fechado neste computador' : 'Reconectando…'}
          </span>
        )}
        {codex && session && <Clocks clocks={codex.clocks ?? []} />}
      </header>
      {!codex ? (
        <Center
          title={state === 'sumiu' ? 'Este link não funciona mais.' : state === 'erro' ? 'Sem conexão com a mesa.' : 'Esperando a mesa…'}
          sub={
            state === 'sumiu'
              ? 'Peça um novo ao mestre.'
              : state === 'erro'
                ? 'Tentando de novo a cada 20 segundos.'
                : !group && !server
                  ? 'Este link está incompleto. Peça um novo ao mestre.'
                  : group
                    ? 'Deixe o Papirus aberto neste computador, no mesmo mundo.'
                    : ''
          }
        />
      ) : combat ? (
        <Fight combat={combat} party={codex.party} />
      ) : session ? (
        <main className="tv-cena">
          <h1 key={scene?.title} className="palco-titulo">
            {scene?.title ?? sessionName(session.number, session.title) ?? `Sessão ${session.number}`}
          </h1>
          {scene?.mood && <p className="palco-clima">{scene.mood}</p>}
          <Asked codex={codex} />
        </main>
      ) : ended ? (
        <Center kicker={[`Sessão ${ended.number}`, sessionName(ended.number, ended.title)].filter(Boolean).join(' · ')} title="Até a próxima.">
          {ended.scenes !== undefined && <NightNumbers minutes={ended.minutes ?? null} scenes={ended.scenes} found={ended.found ?? 0} />}
        </Center>
      ) : (
        <Center kicker={codex.universe} title={codex.group} sub="A sessão já vai começar." />
      )}
      {codex && !combat && party.length > 0 && (
        <ul className={`tv-gente plain-list${party.length > 6 ? ' is-many' : ''}`} aria-label="Grupo">
          {party.map((p) => (
            <li key={p.name}>
              <Face pc={p} name={p.name} />
              <strong>{p.name}</strong>
              {session && <Life pc={p} />}
            </li>
          ))}
        </ul>
      )}
      {combat ? <CornerRoll roll={feed[0]} /> : <RollDrop feed={feed} others={!moment} />}
      {moment && <MomentScreen key={moment.id} moment={moment} onClose={dismiss} />}
      <FullButton />
    </div>
  )
}

function Center({ kicker, title, sub, children }: { kicker?: string; title: string; sub?: string; children?: ReactNode }) {
  return (
    <main className="tv-centro">
      {kicker && <p className="tv-kick">{kicker}</p>}
      <h1 className="palco-titulo">{title}</h1>
      {sub && <p className="palco-clima">{sub}</p>}
      {children}
    </main>
  )
}

function Clocks({ clocks }: { clocks: NonNullable<CodexSnapshot['clocks']> }) {
  if (!clocks.length) return null
  return (
    <ul className="tv-relogios plain-list" aria-label="Relógios">
      {clocks.map((c) => (
        <li key={c.id} className={c.filled >= c.size ? 'is-full' : ''}>
          <ClockFace size={c.size} filled={c.filled} />
          <strong>{c.name}</strong>
          <span className="sr-only">
            {c.filled} de {c.size}
          </span>
        </li>
      ))}
    </ul>
  )
}

/** O rosto com a vida em volta (só de quem joga: a dos inimigos não chega à TV). */
function Face({ pc, name }: { pc?: Pc; name: string }) {
  const main = pc?.pools?.[0]
  const v = main && main[2] > 0 ? Math.max(0, Math.min(100, (main[1] / main[2]) * 100)) : 100
  return (
    <span className={`aro${pc ? '' : ' is-sem'}${main && v <= 25 ? ' is-low' : ''}`} style={{ '--v': v } as CSSProperties}>
      <Rosto ficha={{ id: name, name, kind: pc ? 'personagem' : 'criatura', image: pc?.image, color: pc?.color }} size="g" />
    </span>
  )
}

function Life({ pc }: { pc: Pc }) {
  const main = pc.pools?.[0]
  return (
    <>
      {main && (
        <span className="tabular">
          {main[0]} {main[1]} de {main[2]}
        </span>
      )}
      {(pc.conditions?.length ?? 0) > 0 && <span className="tv-cond">{pc.conditions!.join(', ')}</span>}
    </>
  )
}

/** O teste que o mestre pediu, e de quem ainda falta o dado. */
function Asked({ codex }: { codex: CodexSnapshot }) {
  const here = codex.party.filter((p) => !p.away).map((p) => p.name)
  const open = (codex.requests ?? []).map((r) => ({ id: r.id, name: r.name, missing: (r.who.length ? r.who : here).filter((n) => !r.done.includes(n)) })).filter((r) => r.missing.length)
  const last = open.at(-1)
  if (!last) return null
  return (
    <p className="tv-pedido" role="status">
      <strong>Rolem {last.name}</strong>
      <span>Falta: {last.missing.join(', ')}</span>
    </p>
  )
}

/** A luta: o tabuleiro grande, se o grupo usa, e a fila com quem age no alto. */
function Fight({ combat, party }: { combat: Combat; party: Pc[] }) {
  const pcOf = (e: Combat['order'][number]) => (e.pc ? party.find((p) => p.name === e.name) : undefined)
  const sides = combat.mode === 'lados'
  const acting = combat.order.find((e) => e.current)
  const board = combat.board
  // A fila encolhe para caber: a TV não rola. Começa sempre em quem age.
  const queue = combat.order.length > QUEUE_MAX ? combat.order.slice(0, QUEUE_MAX - 1) : combat.order
  const more = combat.order.length - queue.length
  const rows = queue.length + (more ? 1 : 0)
  const two = rows > 8
  const turn = sides ? (combat.side === 'inimigos' ? 'Vez dos inimigos' : 'Vez dos heróis') : acting ? `Vez de ${acting.name}` : 'Luta!'
  const pieces = (board?.pieces ?? []).flatMap((p): TabPiece[] => {
    const e = combat.order.find((x) => x.id === p.id)
    return e ? [{ ...p, name: e.name, hero: e.pc, down: e.down, now: e.current, image: pcOf(e)?.image }] : []
  })
  return (
    <main className={`tv-luta${board ? ' has-tabu' : ''}`}>
      <div className="tv-vez">
        <p className="tv-kick">
          <Swords size="1em" aria-hidden="true" /> Rodada {combat.round}
        </p>
        <h1 key={turn} className="palco-titulo">
          {turn}
        </h1>
      </div>
      {board ? (
        <div className="tv-tabu">
          <Tabuleiro w={board.w} h={board.h} floor={board.floor} image={board.image} things={board.things} dark={board.dark} veil whole pieces={pieces} label="Tabuleiro da luta" />
        </div>
      ) : (
        !sides && acting && <Face key={acting.id} pc={pcOf(acting)} name={acting.name} />
      )}
      <ol className={`tv-fila plain-list${two ? ' is-many' : ''}`} style={{ '--n': two ? Math.ceil(rows / 2) : rows } as CSSProperties} aria-label="Fila de turnos">
        {queue.map((e) => {
          const pc = pcOf(e)
          return (
            <li key={e.id} className={`${e.current ? 'is-now' : ''}${e.acted ? ' is-done' : ''}${e.down ? ' is-down' : ''}`} aria-current={e.current ? 'step' : undefined}>
              <Face pc={pc} name={e.name} />
              <span>
                <strong>{e.name}</strong>
                {e.down ? <small>fora da luta</small> : pc ? <Life pc={{ ...pc, conditions: e.conditions }} /> : e.conditions?.length ? <span className="tv-cond">{e.conditions.join(', ')}</span> : null}
              </span>
            </li>
          )
        })}
        {more > 0 && <li className="tv-mais">e mais {more}</li>}
      </ol>
    </main>
  )
}

/** Na luta, o dado cai no canto: o tabuleiro continua à vista. */
function CornerRoll({ roll }: { roll?: FeedRoll }) {
  const [gone, setGone] = useState<string | undefined>(roll?.id)
  useEffect(() => {
    if (!roll) return
    const t = setTimeout(() => setGone(roll.id), CORNER_MS)
    return () => clearTimeout(t)
  }, [roll])
  if (!roll || gone === roll.id) return null
  return (
    <div key={roll.id} className={`tv-canto tone-${roll.tone}`} role="status">
      <span className="tv-canto-dado">
        <DadoOuro />
        <b className="tabular">{roll.total}</b>
      </span>
      <span>
        <strong>{roll.verdict || roll.who}</strong>
        <small>{roll.verdict ? `${roll.who} · ${rollLabel(roll)}` : rollLabel(roll)}</small>
      </span>
    </div>
  )
}

/** Tela cheia: aparece ao abrir e quando se mexe o mouse; depois sai da frente, junto com a seta. */
function FullButton() {
  const [on, setOn] = useState(true)
  const [full, setFull] = useState(() => Boolean(document.fullscreenElement))
  useEffect(() => {
    let t = setTimeout(() => setOn(false), IDLE_MS * 2)
    const wake = () => {
      setOn(true)
      clearTimeout(t)
      t = setTimeout(() => setOn(false), IDLE_MS)
    }
    const change = () => setFull(Boolean(document.fullscreenElement))
    const signs = ['pointermove', 'pointerdown', 'keydown'] as const
    for (const s of signs) addEventListener(s, wake)
    document.addEventListener('fullscreenchange', change)
    return () => {
      clearTimeout(t)
      for (const s of signs) removeEventListener(s, wake)
      document.removeEventListener('fullscreenchange', change)
    }
  }, [])
  useEffect(() => {
    document.documentElement.classList.toggle('is-parada', !on)
    return () => document.documentElement.classList.remove('is-parada')
  }, [on])
  if (full || !document.fullscreenEnabled) return null
  return (
    <button type="button" className={`btn tv-cheia${on ? '' : ' is-off'}`} onClick={() => void document.documentElement.requestFullscreen().catch(() => undefined)}>
      <Maximize2 size="1em" aria-hidden="true" /> Tela cheia
    </button>
  )
}
