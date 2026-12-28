import { ArrowLeft, Dices, Palette, Settings2, Swords, Undo2, Users, X } from 'lucide-react'
import '@fontsource/cinzel/400.css'
import '@fontsource/cinzel/600.css'
import '../../styles/mesa.css'
import { tabListKeys } from '../../ui/keys'
import { useCallback, useEffect, useMemo, useState } from 'react'

/**
 * A bandeja de rolagens fica por cima da tela (no celular, pode passar de meia tela). Enquanto ela está aberta, a altura
 * dela vai para `--tray-h`, e as colunas que rolam ganham esse espaço embaixo: qualquer linha consegue subir acima dela.
 */
function trayRef(el: HTMLElement | null) {
  const root = document.documentElement
  const ro = (trayRef as { ro?: ResizeObserver }).ro
  ro?.disconnect()
  if (!el) {
    root.style.removeProperty('--tray-h')
    return
  }
  const next = new ResizeObserver(() => root.style.setProperty('--tray-h', `${Math.ceil(el.getBoundingClientRect().height)}px`))
  next.observe(el)
  ;(trayRef as { ro?: ResizeObserver }).ro = next
}
import { createPortal } from 'react-dom'
import { draftGroup, insert, newId, patch } from '../../model/universe'
import { applyDamage, lifeBefore, lifeOf, restoreLife, type LifeBefore } from '../../rpg/combat'
import { critDamage, damageAfter, describeOutcome, landed, type RollOutcome } from '../../rpg/rolls'
import { chatOutcome } from '../../rpg/chatRoll'
import { fightPhase } from '../../rpg/fight'
import { onIncomingRoll } from '../../share/useTableRolls'
import { MESA_REOPEN } from './openInMesa'
import { recall, remember } from '../../state/prefs'
import { useWorkspace } from '../../state/workspace'
import { CopyRoll } from '../../ui/CopyRoll'
import { DadoOuro } from '../../ui/Cenario'
import { RollingDie } from '../../ui/RollingDie'
import { Empty } from '../../ui/bits'
import { Modal } from '../../ui/Modal'
import { useMediaQuery } from '../../ui/useMediaQuery'
import { MESA_THEMES, mesaTheme, suggestedTheme } from '../../rpg/themes'
import { useMesaSector } from '../../rpg/useMesaSector'
import { PhysicalRollDialog } from './PhysicalRollDialog'
import { InviteDialog, LiveSessionPill, MesaPresence, SessionClosing, SessionOpening } from './LiveTable'
import { SessionMode } from './SessionMode'
import { beginSession, finishSession, sessionToStart } from '../../rpg/sessionLife'
import { setOutsideSession, useOutsideSession } from '../../rpg/sessionFocus'
import { makeSystem } from '../../rpg/systems'

const FALLBACK = makeSystem('narrativo')
import { CodexTab } from './CodexTab'
import { DiceTab } from './DiceTab'
import { GmTab } from './GmTab'
import { RpgContext, type RpgState } from './rpgContext'
import { SessionsTab } from './SessionsTab'
import { SheetsTab } from './SheetsTab'
import { SystemsTab } from './SystemsTab'
import { MoreMenu } from '../../ui/MoreMenu'
import { MESA_PARTS, MESA_PARTS_PHONE, MESA_TAB, MESA_TABS, mesaTabOf, RULES, type RpgPart, type RpgTab } from './mesaParts'
import { ViewTop } from '../../ui/ViewTop'

export type { RpgTab } from './mesaParts'
const PARTS = MESA_PARTS
const SUB_LABEL = Object.fromEntries(Object.entries(MESA_TABS).map(([t, { label }]) => [t, label])) as Record<RpgTab, string>
const ALL_TABS = PARTS.flatMap(([, , , tabs]) => tabs)

/** A Mesa segue o tema de cada pessoa; o mestre pode pôr um clima, pelo gênero do jogo. */
function ThemePicker({ value, suggested, onChange, onClose, dark }: { value: string | null; suggested: string | null; onChange: (id: string | null) => void; onClose: () => void; dark: boolean }) {
  const current = mesaTheme(value)
  return (
    <Modal about="A cara da Mesa: cores e clima para combinar com o seu jogo. Só muda a aparência." title="Tema da Mesa" onClose={onClose}>
      <p className="muted small">Um clima vale para o grupo todo, aqui e no celular dos jogadores. Quem joga só escolhe claro ou escuro.</p>
      <ul className="mesa-themes" role="radiogroup" aria-label="Tema da mesa">
        <li>
          <button type="button" role="radio" aria-checked={current === null} className="mesa-theme" onClick={() => onChange(null)}>
            <span className="mesa-theme-swatch mesa-theme-none" aria-hidden="true" />
            <span className="mesa-theme-name">O meu tema</span>
            <span className="muted small">As cores de sempre do app</span>
          </button>
        </li>
        {MESA_THEMES.map((t) => {
          const [bg, card, accent] = dark ? t.dark : t.light
          return (
            <li key={t.id}>
              <button type="button" role="radio" aria-checked={current === t.id} className="mesa-theme" onClick={() => onChange(t.id)}>
                <span className="mesa-theme-swatch" style={{ background: bg }} aria-hidden="true">
                  <span style={{ background: card }} />
                  <span style={{ background: accent }} />
                </span>
                <span className="mesa-theme-name">
                  {t.name}
                  {t.id === suggested && <span className="muted tiny"> · combina com o sistema</span>}
                </span>
                <span className="muted small">{t.genre}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </Modal>
  )
}

/** Quanto o dado fica na tela antes de sair sozinho. */
const FALL_MS = 5000
/** Depois de tirar a vida, a faixa espera mais: é nela que mora o Desfazer. */
const UNDO_MS = 30_000

/** Falta rolar o dano ou tirá-lo da vida. */
const pending = ({ outcome, applied, followed }: TrayRoll) =>
  Boolean(outcome.combat && !applied && ((!followed && landed(outcome) && outcome.combat.damage?.expression.trim()) || (outcome.combat.hurts && outcome.result.total > 0)))

interface TrayRoll {
  id: string
  outcome: RollOutcome
  who?: string
  logged: boolean
  /** Como ficou o alvo depois que o dano saiu da vida dele. */
  applied?: string
  /** Rolada no celular do jogador, pelo Codex. */
  remote?: boolean
  /** Fica na faixa, sem tomar a tela: chegou no meio da luta, o dano já foi tirado ou a pessoa o tirou da frente. */
  quiet?: boolean
  /** O dano deste ataque já foi rolado. */
  followed?: boolean
  /** Como a vida do alvo estava antes do dano: para o "Desfazer". */
  before?: LifeBefore
}

/** A Mesa recomeça (no grupo, aba e ficha guardados) quando um atalho pede, mesmo já aberta. */
export default function RpgView() {
  const [round, setRound] = useState(0)
  useEffect(() => {
    const again = () => setRound((n) => n + 1)
    addEventListener(MESA_REOPEN, again)
    return () => removeEventListener(MESA_REOPEN, again)
  }, [])
  return <MesaView key={round} />
}

function MesaView() {
  const { universe, update, nav, prefs, readOnly, modeSlot } = useWorkspace()
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')
  const phone = useMediaQuery('(max-width: 760px)')
  const dark = prefs.theme === 'escuro' || (prefs.theme === 'sistema' && systemDark)
  const [picking, setPicking] = useState(false)
  const [tab, setTab] = useState<RpgTab>(() => {
    if (nav.view === 'rpg' && nav.id) return 'sessoes'
    const saved = recall('rpg-aba') as RpgTab | null
    // A antiga aba "Na mesa" virou o modo sessão: quem a deixou aberta volta ao Painel.
    return saved && ALL_TABS.includes(saved) ? saved : 'mestre'
  })
  const [groupId, setGroupId] = useState<string | null>(() => recall(`rpg-grupo:${universe.id}`) ?? universe.groups[0]?.id ?? null)
  const [groupName, setGroupName] = useState('')
  const [tray, setTray] = useState<TrayRoll[]>([])
  // Tudo o que se rolou por aqui (com o que saiu no dado de verdade), da mais nova para a mais antiga: a parte Dados mostra.
  const [rolls, setRolls] = useState<(RpgState['rolls'][number] & { groupId?: string })[]>([])
  const group = universe.groups.find((g) => g.id === groupId) ?? universe.groups[0]
  const system = group?.systemId ? universe.systems.find((s) => s.id === group.systemId) : undefined
  const activeSession = group ? universe.sessions.find((s) => s.groupId === group.id && s.status === 'em-andamento') : undefined
  const theme = mesaTheme(group?.theme)

  // A sessão escolhida no Painel (“Abrir sessão”); por outro caminho, Sessões abre na estrada.
  const [sessionToOpen, setSessionToOpen] = useState<string | null>(null)
  const choose = (t: RpgTab) => {
    if (t !== 'sessoes') setSessionToOpen(null)
    setTab(t)
    remember('rpg-aba', t)
  }
  const [, partLabel, , partTabs] = PARTS.find(([, , , tabs]) => tabs.includes(tab)) ?? PARTS[0]
  const subs = tab === RULES ? [] : partTabs.filter((t) => t !== RULES)
  /** Abrir uma parte: a última aba usada nela (ou a primeira). */
  const pickPart = (p: RpgPart) => {
    // No celular, este botão é o Início da Mesa: leva sempre ao Painel, mesmo estando nas Sessões.
    if (phone && p === 'preparar') return choose('mestre')
    const tabs = PARTS.find(([id]) => id === p)?.[3] ?? ['mestre']
    if (tabs.includes(tab) && tab !== RULES) return
    choose(mesaTabOf(p))
  }
  useEffect(() => {
    const p = PARTS.find(([, , , tabs]) => tabs.includes(tab))?.[0]
    if (p && tab !== RULES) remember(`rpg-aba:${p}`, tab)
  }, [tab])
  // A parte escolhida no menu de fora da Mesa (no modo Mesa, estando nos Ajustes, por exemplo).
  useEffect(() => {
    const onTab = (e: Event) => setTab((e as CustomEvent<RpgTab>).detail)
    addEventListener(MESA_TAB, onTab)
    return () => removeEventListener(MESA_TAB, onTab)
  }, [])

  const logText = useCallback(
    (text: string, kind: 'nota' | 'rolagem' = 'nota') => {
      if (!activeSession) return false
      const at = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
      update((u) => {
        const s = u.sessions.find((x) => x.id === activeSession.id)
        return s ? patch(u, 'sessions', s.id, { log: [...s.log, { id: newId(), at, text, kind }] }) : u
      })
      return true
    },
    [activeSession, update],
  )

  // O modo sessão: com a sessão ao vivo, o app vira a mesa. "Sair" guarda de qual sessão se saiu.
  const outside = useOutsideSession()
  const focused = Boolean(activeSession && group && outside !== activeSession.id)
  // No celular, a parte Dados já mostra em grande o que se rolou nela: a bandeja fica para o resto (e para a sessão, que cobre a tela).
  const inDice = phone && tab === 'dados' && !focused
  const groupKey = group?.id
  const ofGroup = useMemo(() => rolls.filter((r) => r.groupId === groupKey), [rolls, groupKey])
  const show = useCallback(
    (outcome: RollOutcome, who?: string) => {
      const shouldLog = system ? system.features.rollLog : true
      const logged = shouldLog ? logText(describeOutcome(outcome, who), 'rolagem') : false
      const id = newId()
      if (!inDice) setTray((t) => [{ id, outcome, who, logged }, ...t].slice(0, 4))
      setRolls((r) => [{ id, outcome, who, groupId: groupKey }, ...r].slice(0, 30))
    },
    [system, logText, inDice, groupKey],
  )
  // Dados na mesa (físicos) ou no app: com dados físicos, cada rolagem pergunta o que saiu.
  const [physical, setPhysical] = useState(() => recall('rpg-dados') !== 'app')
  const [asking, setAsking] = useState<{ outcome: RollOutcome; who?: string } | null>(null)
  const report = useCallback(
    (outcome: RollOutcome, who?: string) => {
      if (physical) setAsking({ outcome, who })
      else show(outcome, who)
    },
    [physical, show],
  )

  // Rolagens dos jogadores pelo Codex: já estão no registro; aqui só aparecem na bandeja.
  const inFight = fightPhase(activeSession) !== 'fora'
  useEffect(
    () =>
      onIncomingRoll((r) => {
        if (r.groupId === groupKey) setTray((t) => [{ id: newId(), outcome: r.outcome, who: r.who, logged: r.logged, remote: true, quiet: inFight }, ...t].slice(0, 4))
      }),
    [groupKey, inFight],
  )

  // No palco do celular, o dado cai no meio da tela e sai sozinho; com o dano por rolar ou por tirar, espera a pessoa.
  const last = tray[0]
  const falls = focused && phone && Boolean(last) && !last.quiet
  // Sair da frente: o que tem dano por resolver ou por desfazer fica na faixa, com o botão ainda à mão.
  const putAway = useCallback(() => setTray((t) => t.filter((x) => pending(x) || x.before).map((x) => ({ ...x, quiet: true }))), [])
  useEffect(() => {
    if (!focused || !phone || !last || pending(last)) return
    const t = last.before ? setTimeout(() => setTray((all) => all.filter(pending).map((x) => ({ ...x, quiet: true }))), UNDO_MS) : setTimeout(putAway, FALL_MS)
    return () => clearTimeout(t)
  }, [focused, phone, last, putAway])
  useEffect(() => {
    if (!falls) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && putAway()
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [falls, putAway])

  // Dano de um ataque mirado: sai da vida do alvo (da ficha, ou do PV anotado na iniciativa).
  const hurt = (r: TrayRoll) => {
    const target = r.outcome.combat?.target
    if (!activeSession || !target) return
    const amount = r.outcome.result.total
    const done = applyDamage(universe, activeSession.id, target.id, amount)
    if (!done) return
    const before = lifeBefore(universe, activeSession.id, target.id) ?? undefined
    update((u) => applyDamage(u, activeSession.id, target.id, amount)?.universe ?? u)
    const now = `${done.current}${done.max !== null ? `/${done.max}` : ''}`
    logText(`${done.name} perde ${amount} ${done.abbr} (fica com ${now})${done.down ? ' · derrotado' : ''}`)
    setTray((t) => t.map((x) => ({ ...x, quiet: true, ...(x.id === r.id && { applied: `${done.name}: ${done.abbr} ${now}${done.down ? ' · derrotado' : ''}`, before }) })))
  }

  // Tirou o dano errado: a vida volta como estava, e o registro conta.
  const undoHurt = (r: TrayRoll) => {
    if (!activeSession || !r.before) return
    const before = r.before
    update((u) => restoreLife(u, activeSession.id, before))
    logText(`Desfeito: ${r.outcome.result.total} de dano em ${r.outcome.combat?.target.name ?? 'alvo'}`)
    setTray((t) => t.map((x) => (x.id === r.id ? { ...x, applied: undefined, before: undefined } : x)))
  }

  // A sessão como evento: a abertura em tela cheia ao começar, o resumo ao terminar.
  const [opening, setOpening] = useState<string | null>(null)
  const [closing, setClosing] = useState<string | null>(null)
  const [inviting, setInviting] = useState(false)
  const startSession = useCallback(
    (id?: string) => {
      if (!group) return
      let started = ''
      update((u) => {
        const [next, sid] = beginSession(u, group.id, id ?? sessionToStart(u, group.id).id)
        started = sid
        return next
      })
      // Ao terminar, a mesa volta para o Painel do mestre (durante o jogo, quem manda é o modo sessão).
      setTab('mestre')
      remember('rpg-aba', 'mestre')
      setOutsideSession(null)
      setOpening(started)
    },
    [group, update],
  )
  const endSession = useCallback(
    (id: string) => {
      if (!group) return
      update((u) => finishSession(u, id, group.name).universe)
      setClosing(id)
    },
    [group, update],
  )
  const invite = useCallback(() => setInviting(true), [])
  const leaveSession = useCallback(() => {
    if (activeSession) setOutsideSession(activeSession.id)
  }, [activeSession])
  const enterSession = useCallback(() => setOutsideSession(null), [])
  // Ao vivo (a nova cara, plano 11): a sessão aberta fica sempre no escuro, como a mesa à noite; fora dela, o tema de sempre.
  // No celular, a Mesa inteira fica no escuro, como nos desenhos. Para desfazer: tirar o `|| phone` das duas.
  useMesaSector(theme, dark || focused || phone, { night: focused || phone })

  const ctx: RpgState | null = useMemo(
    () => (group ? { group, system, activeSession, report, rolls: ofGroup, logText, startSession, endSession, invite, enterSession } : null),
    [group, system, activeSession, report, ofGroup, logText, startSession, endSession, invite, enterSession],
  )
  const opened = opening ? universe.sessions.find((s) => s.id === opening) : undefined
  const openedGroup = opened && universe.groups.find((g) => g.id === opened.groupId)
  const before = opened && universe.sessions.filter((s) => s.groupId === opened.groupId && s.status === 'encerrada' && s.number < opened.number).sort((a, b) => b.number - a.number)[0]
  const closed = closing ? universe.sessions.find((s) => s.id === closing) : undefined
  const closedGroup = closed && universe.groups.find((g) => g.id === closed.groupId)

  const diceMode = (
    <div className="mesa-dice-mode" role="radiogroup" aria-label="Dados">
      <span className="mesa-dice-label">Dados</span>
      {(
        [
          [true, 'De verdade'],
          [false, 'Do app'],
        ] as const
      ).map(([v, label]) => (
        <button
          key={label}
          type="button"
          role="radio"
          aria-checked={physical === v}
          title={v ? 'Você rola os dados de verdade e diz o que saiu; o app faz a conta' : 'O app sorteia'}
          onClick={() => {
            setPhysical(v)
            remember('rpg-dados', v ? 'fisico' : 'app')
          }}
        >
          {label}
        </button>
      ))}
    </div>
  )

  const overlays = (
    <>
      {picking && group && (
        <ThemePicker
          value={group.theme}
          suggested={system ? suggestedTheme(system) : null}
          dark={dark || focused || phone}
          onClose={() => setPicking(false)}
          onChange={(id) => update((u) => patch(u, 'groups', group.id, { theme: id }))}
        />
      )}
      {inviting && group && <InviteDialog group={group} onClose={() => setInviting(false)} />}
      {opened && openedGroup && <SessionOpening group={openedGroup} session={opened} previous={before} onClose={() => setOpening(null)} />}
      {closed && closedGroup && <SessionClosing group={closedGroup} session={closed} onClose={() => setClosing(null)} />}

      {asking && (
        <PhysicalRollDialog
          system={system ?? FALLBACK}
          outcome={asking.outcome}
          who={asking.who}
          onClose={() => setAsking(null)}
          onDone={(o) => {
            setAsking(null)
            show(o, asking.who)
          }}
          onDigital={() => {
            setAsking(null)
            show(asking.outcome, asking.who)
          }}
        />
      )}
      {tray.length > 0 && (
        <aside className={`dice-tray${falls ? ' is-caiu' : ''}`} ref={trayRef} aria-label="Últimas rolagens" aria-live="polite" onClick={(e) => falls && !(e.target as Element).closest('button') && putAway()}>
          {tray.map((r, i) => {
            const c = r.outcome.combat
            const entry = c && activeSession?.initiative.find((e) => e.id === c.target.id)
            const life = entry ? lifeOf(universe, entry) : null
            const canHurt = c?.hurts && !r.applied && r.outcome.result.total > 0
            const crit = r.outcome.tone === 'critico'
            return (
              <div key={r.id} className={`tray-roll tone-${r.outcome.tone}${i === 0 ? ' tray-latest' : ''}`}>
                {i === 0 ? (
                  <span className="tray-dado">
                    {falls && <DadoOuro />}
                    <RollingDie value={r.outcome.result.total} fresh className="tray-total" />
                  </span>
                ) : (
                  <span className="tray-total tabular">{r.outcome.result.total}</span>
                )}
                <span className="tray-body">
                  <span className="tray-label">
                    {r.who ? `${r.who} · ` : ''}
                    {r.outcome.label}
                  </span>
                  <span className="tray-detail">
                    {r.outcome.verdict && <strong>{r.outcome.verdict} · </strong>}
                    {c && !c.hurts && c.target.defense !== null && `${c.target.defenseLabel} ${c.target.defense} · `}
                    {r.outcome.expression} {r.outcome.result.parts.filter((p) => p.rolls.length).map((p) => `[${p.rolls.join(', ')}]`).join(' ')}
                    {r.remote && ' · pelo celular'}
                    {r.logged && ' · no registro'}
                  </span>
                  {c && !r.followed && landed(r.outcome) && c.damage?.expression.trim() && (
                    <button
                      type="button"
                      className="btn btn-sm tray-act"
                      onClick={() => {
                        const next = damageAfter(system ?? FALLBACK, r.outcome)
                        if (!next) return
                        setTray((t) => t.map((x) => (x.id === r.id ? { ...x, followed: true } : x)))
                        report(next, r.who)
                      }}
                    >
                      Rolar dano{crit ? ' crítico' : ''} ({crit ? critDamage(c.damage.expression, c.damage.mult) : c.damage.expression})
                    </button>
                  )}
                  {canHurt &&
                    (life ? (
                      <button type="button" className="btn btn-sm tray-act" onClick={() => hurt(r)}>
                        Tirar {r.outcome.result.total} {life.abbr} de {c.target.name}
                      </button>
                    ) : (
                      <span className="tray-note">Anote o PV de {c.target.name} na iniciativa para descontar.</span>
                    ))}
                  {r.applied && (
                    <span className="tray-note tray-applied">
                      {r.applied}
                      {r.before && !readOnly && (
                        <button type="button" className="btn btn-sm tray-act tray-undo" aria-label={`Desfazer o dano em ${c?.target.name ?? 'alvo'}`} onClick={() => undoHurt(r)}>
                          <Undo2 size={12} /> Desfazer
                        </button>
                      )}
                    </span>
                  )}
                </span>
                <CopyRoll text={chatOutcome(r.outcome, r.who)} what={r.outcome.label} />
              </div>
            )
          })}
          <button type="button" className="btn-icon btn-sm tray-close" aria-label="Limpar rolagens" onClick={() => setTray([])}>
            <X size={14} />
          </button>
        </aside>
      )}
    </>
  )

  if (focused && ctx && activeSession)
    return (
      <RpgContext.Provider value={ctx}>
        <SessionMode session={activeSession} diceMode={diceMode} onTheme={() => setPicking(true)} onLeave={leaveSession} />
        {overlays}
      </RpgContext.Provider>
    )

  const onTop = phone && !!group
  const groupPick = universe.groups.length > 0 && (
    <label className="inline-label mesa-bar-group">
      <Users size={15} aria-hidden="true" />
      <span className="sr-only">Grupo</span>
      <select
        className="input select input-sm"
        value={group?.id ?? ''}
        onChange={(e) => {
          setGroupId(e.target.value)
          remember(`rpg-grupo:${universe.id}`, e.target.value)
        }}
      >
        {universe.groups.map((g) => (
          <option key={g.id} value={g.id}>
            {g.name}
          </option>
        ))}
      </select>
    </label>
  )
  const barEnd = (
    <span className="mesa-bar-end">
      {group && !readOnly && <MesaPresence group={group} onInvite={invite} />}
      {/* Dados e tema, como no ⋯ da sessão: escolhas de vez em quando, fora do caminho. */}
      <MoreMenu label="Mais da Mesa" popClass="mesa-more">
        {(close) => (
          <div className="sm-more">
            <div className="sm-more-dice">{diceMode}</div>
            {group && !readOnly && (
              <button
                type="button"
                className="more-menu-item"
                onClick={() => {
                  close()
                  setPicking(true)
                }}
              >
                <Palette size={16} /> Tema da Mesa
              </button>
            )}
            <button
              type="button"
              className="more-menu-item"
              onClick={() => {
                close()
                choose(RULES)
              }}
            >
              <Settings2 size={16} /> Regras do sistema
            </button>
          </div>
        )}
      </MoreMenu>
    </span>
  )

  return (
    <div className="view rpg-view">
      <ViewTop
        area="Mesa"
        pick={onTop ? groupPick : undefined}
        actions={onTop ? barEnd : undefined}
        parts={modeSlot ? undefined : PARTS.map(([p, label, Icon, tabs]) => ({ id: p, label, icon: Icon, current: tabs.includes(tab), onPick: () => pickPart(p) }))}
        partsLabel="Partes da Mesa"
        tabs
        tour={`rpg-${tab}`}
      />
      {/* As quatro partes moram no menu (no celular, na barra de baixo), no lugar das áreas. */}
      {modeSlot &&
        createPortal(
          <div className="rail-mesa-parts" role="tablist" aria-label="Partes da Mesa" data-tour="partes" onKeyDown={tabListKeys}>
            {(phone ? MESA_PARTS_PHONE : PARTS).map(([p, label, Icon, tabs]) => (
              <button key={p} type="button" role="tab" aria-label={phone && p === 'preparar' ? 'Preparar: início' : undefined} className="rail-item" data-parte={p} aria-selected={tabs.includes(tab)} tabIndex={tabs.includes(tab) ? 0 : -1} title={label} onClick={() => pickPart(p)}>
                <Icon size={18} aria-hidden="true" />
                <span className="rail-label">{label}</span>
              </button>
            ))}
          </div>,
          modeSlot,
        )}
      {/* No celular o grupo, o convite e o ⋯ sobem para a linha do alto: a faixa só aparece com uma sessão em andamento. */}
      {(!onTop || activeSession) && (
        <div className="mesa-bar">
          {!onTop && groupPick}
          {group && <span className="mesa-system">{system ? system.name : 'sem sistema'}</span>}
          {activeSession && <LiveSessionPill session={activeSession} />}
          {activeSession && (
            <button type="button" className="btn btn-primary btn-sm mesa-return" onClick={enterSession}>
              <Swords size={14} /> Voltar para a sessão
            </button>
          )}
          {!onTop && barEnd}
        </div>
      )}
      {subs.length > 1 && (
        <div className="segmented mesa-sub" role="tablist" aria-label={partLabel} onKeyDown={tabListKeys}>
          {subs.map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} tabIndex={tab === t ? 0 : -1} onClick={() => choose(t)}>
              {SUB_LABEL[t]}
            </button>
          ))}
        </div>
      )}

      {tab === RULES && (
        <button type="button" className="btn btn-ghost btn-sm mesa-back" onClick={() => choose('mestre')}>
          <ArrowLeft size={16} aria-hidden="true" /> Voltar
        </button>
      )}
      {tab === RULES ? (
        <SystemsTab key={group?.id} current={group?.systemId ?? null} />
      ) : !group || !ctx ? (
        tab === 'dados' ? (
          <DiceTab onRules={() => choose(RULES)} />
        ) : (
          <Empty icon={<Dices size={32} />} title="Jogar neste mundo">
            <p>Crie o grupo de jogadores. As fichas, as ligações e os mapas deste mundo ficam à mão na Mesa, e o livro continua como está.</p>
            <form
              className="inline-fields"
              onSubmit={(e) => {
                e.preventDefault()
                let id = ''
                update((u) => {
                  const [next, g] = insert(u, 'groups', draftGroup(groupName.trim() || 'Meu grupo'))
                  id = g.id
                  return next
                })
                setGroupId(id)
                setGroupName('')
              }}
            >
              <label htmlFor="novo-grupo" className="sr-only">
                Nome do grupo
              </label>
              <input id="novo-grupo" className="input" placeholder="Grupo de sexta" value={groupName} onChange={(e) => setGroupName(e.target.value)} />
              <button type="submit" className="btn btn-primary">
                Criar grupo
              </button>
            </form>
          </Empty>
        )
      ) : (
        <RpgContext.Provider value={ctx}>
          {tab === 'mestre' && (
            <GmTab
              key={group.id}
              onGo={choose}
              onSession={(id) => {
                setSessionToOpen(id)
                choose('sessoes')
              }}
            />
          )}
          {tab === 'sessoes' && <SessionsTab openFirst={sessionToOpen} />}
          {tab === 'personagens' && <SheetsTab />}
          {tab === 'codex' && <CodexTab group={group} />}
          {tab === 'dados' && <DiceTab onRules={() => choose(RULES)} mode={diceMode} />}
        </RpgContext.Provider>
      )}

      {overlays}
    </div>
  )
}
