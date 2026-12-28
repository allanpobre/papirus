import { Check, ChevronRight, Eye, Image, ListChecks, Megaphone, NotebookPen, Play, Plus, Swords, Users } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { kindLabel } from '../../model/labels'
import type { Entity, Session } from '../../model/schema'
import { fightPhase, startFight } from '../../rpg/fight'
import { deeper, revealHint, revealNow } from '../../rpg/reveal'
import { resolveRoll } from '../../rpg/rolls'
import { autoScenery, beatScenery, mainDie } from '../../rpg/scenery'
import { attendanceOf, partyOf, sessionName } from '../../rpg/sessionLife'
import { defenseResource, isPool } from '../../rpg/sheets'
import { currentBeat, improviseBeat, playBeat, sceneAhead, toggleBeat } from '../../rpg/stage'
import { makeSystem } from '../../rpg/systems'
import { useWorkspace } from '../../state/workspace'
import { Cenario, DadoOuro } from '../../ui/Cenario'
import { ClockFace } from '../../ui/ClockFace'
import { Modal } from '../../ui/Modal'
import { MovedHint } from '../../ui/MovedHint'
import { Rosto } from '../../ui/Rosto'
import { BuildBoard, FightViewSwitch } from './BattleBoard'
import { FightStage } from './FightStage'
import { InitiativeModes, InitiativeTracker } from './InitiativeTracker'
import { Clocks } from './Palco'
import { RequestsPanel } from './Requests'
import { Roteiro } from './Roteiro'
import { SceneryPicker } from './SceneryPicker'
import { SecretsPanel } from './Secrets'
import { LogBox, PartyCards, QuickDice, TableRolls } from './TableTab'
import { useRpg } from './rpgContext'
import { useReveal } from './useReveal'

/** O que abre por cima do palco. */
export type Folha = 'dados' | 'revelar' | 'grupo' | 'roteiro' | 'registro' | 'relogios' | 'iniciativa'

export const FOLHA: Record<Folha, [title: string, about: string]> = {
  dados: ['Dados', 'Todos os dados e as tabelas. O resultado cai na tela e entra no registro da sessão.'],
  revelar: ['Revelar', 'Mostre ao grupo algo que estava escondido: aparece na hora no celular de cada um.'],
  grupo: ['Grupo', 'A vida, as condições e quem joga hoje. “Ficha” abre a ficha completa.'],
  roteiro: ['Roteiro', 'A sua folha de preparação: só você vê.'],
  registro: ['Registro', 'O que aconteceu nesta sessão, com a hora. As rolagens e as cenas entram sozinhas.'],
  relogios: ['Relógios', 'O que está para acontecer. Um toque enche um pedaço; o olho esconde dos jogadores.'],
  iniciativa: ['Iniciativa', 'Como a mesa decide quem age primeiro e como vê a luta: só os rostos ou o tabuleiro.'],
}

/**
 * A sessão no celular é um palco (protótipo "A sessão como palco"): a cena enche a tela, o grupo fica embaixo e três
 * botões cuidam do jogo: Revelar, o dado e a luta. O resto abre por cima, pelos tracinhos das cenas ou pelo ⋯ do alto.
 */
export function SessionPhone({
  session,
  folha,
  onFolha,
  onSheet,
  onAsk,
  onAnnounce,
}: {
  session: Session
  folha: Folha | null
  onFolha: (f: Folha | null) => void
  onSheet: (sheetId: string) => void
  onAsk: () => void
  onAnnounce: () => void
}) {
  const { universe, readOnly, update } = useWorkspace()
  const { group, system } = useRpg()
  const [painting, setPainting] = useState(false)
  const phase = fightPhase(session)
  const fighting = phase !== 'fora'
  const beat = currentBeat(session)
  const shown = beat ?? sceneAhead(session)
  // A luta mudou de fase (começou, turnos definidos): a fila de quem age vem para o alto da tela.
  const fight = useRef<HTMLDivElement>(null)
  const before = useRef(phase)
  useEffect(() => {
    const at = fight.current
    // Rola só o miolo: `scrollIntoView` puxava também a moldura, e o alto da sessão sumia.
    if (at?.parentElement && before.current !== phase && phase !== 'fora') at.parentElement.scrollTop += at.getBoundingClientRect().top - at.parentElement.getBoundingClientRect().top - 12
    before.current = phase
  }, [phase])
  const fechar = () => onFolha(null)
  // Uma janela por vez: a ficha entra no lugar da folha do grupo ou do roteiro.
  const trocar = (abrir: () => void) => {
    fechar()
    abrir()
  }
  const abrirFicha = (id: string) => trocar(() => onSheet(id))
  const corpo: Record<Folha, () => ReactNode> = {
    dados: () => (
      <>
        <QuickDice onRolled={fechar} />
        <TableRolls />
        {!readOnly && (
          <div className="sp-acts">
            <button type="button" className="btn" onClick={() => trocar(onAsk)}>
              <ListChecks size={16} aria-hidden="true" /> Pedir teste
            </button>
            <button type="button" className="btn" onClick={() => trocar(onAnnounce)}>
              <Megaphone size={16} aria-hidden="true" /> Anunciar
            </button>
          </div>
        )}
      </>
    ),
    revelar: () => (
      <>
        {!readOnly && <RevealCard session={session} />}
        <SecretsPanel searchFirst />
      </>
    ),
    grupo: () => <PartyCards onSheet={abrirFicha} />,
    roteiro: () => <Roteiro session={session} onSheet={abrirFicha} inSheet onPlayed={fechar} />,
    registro: () => (
      <section className="sp-log" aria-label="Registro">
        <LogBox lines={30} />
      </section>
    ),
    relogios: () => <Clocks />,
    iniciativa: () => (
      <>
        <InitiativeModes />
        <h3 className="section-label">Como ver a luta</h3>
        <FightViewSwitch />
        <BuildBoard session={session} />
      </>
    ),
  }
  const title = sessionName(session.number, session.title) ?? ''
  const back = shown ? beatScenery(universe, shown) : { scenery: autoScenery(title, session.strongStart), image: null }

  return (
    <>
      <Cenario scenery={back.scenery} image={back.image} className={`palco-fundo${fighting ? ' is-luta' : ''}`} />
      <div className="sm-phone palco">
        <MovedHint id="sessao-palco">Mudou: o roteiro abre nos tracinhos aqui embaixo; Grupo, Registro, Pedir teste e Anunciar ficam no ⋯.</MovedHint>
        {phase !== 'turnos' && <button type="button" className="palco-trilha" aria-label={`${beat ? `Cena ${session.beats.indexOf(beat) + 1} de ${session.beats.length}. ` : ''}Abrir o roteiro`} onClick={() => onFolha('roteiro')}>
          {session.beats.length ? (
            session.beats.map((b) => <i key={b.id} className={b.id === beat?.id ? 'is-now' : b.done ? 'is-done' : ''} />)
          ) : (
            <span>
              <NotebookPen size={14} aria-hidden="true" /> Roteiro
            </span>
          )}
        </button>}
        {phase !== 'turnos' && <SceneNow session={session} small={fighting} onScenery={() => setPainting(true)} onNote={() => onFolha('registro')} />}
        {group.clocks.length > 0 && (
          <div className="palco-relogios">
            {group.clocks.map((c) => (
              <button key={c.id} type="button" aria-label={`Relógio ${c.name}: ${c.filled} de ${c.size}${c.hidden ? ', só você vê' : ''}`} onClick={() => onFolha('relogios')}>
                <ClockFace size={c.size} filled={c.filled} /> <span>{c.name}</span>
              </button>
            ))}
          </div>
        )}
        <RequestsPanel />
        {fighting ? (
          <div ref={fight} className="table-panel sm-combate">
            {phase === 'turnos' ? <FightStage session={session} /> : <InitiativeTracker session={session} compact />}
          </div>
        ) : (
          <PartyStage session={session} onSheet={onSheet} />
        )}
      </div>
      <nav className="palco-dock" aria-label="Partes da sessão">
        <button type="button" className="palco-bt" aria-haspopup="dialog" onClick={() => onFolha('revelar')}>
          <Eye size={18} aria-hidden="true" /> Revelar
        </button>
        <DieButton onOther={() => onFolha('dados')} />
        {fighting || readOnly ? (
          <button type="button" className="palco-bt" aria-haspopup="dialog" onClick={() => onFolha('grupo')}>
            <Users size={18} aria-hidden="true" /> Grupo
          </button>
        ) : (
          <button type="button" className="palco-bt is-luta" onClick={() => update((u) => startFight(u, session.id, system, new Date(), undefined, group.initiativeMode))}>
            <Swords size={18} aria-hidden="true" /> Luta!
          </button>
        )}
      </nav>
      {folha && (
        <Modal title={FOLHA[folha][0]} about={FOLHA[folha][1]} className="is-mesa-folha" onClose={fechar}>
          {/* O foco começa na folha, não no primeiro campo: senão o teclado do celular cobriria tudo. */}
          <div data-autofocus tabIndex={-1} className="mesa-folha-corpo">
            {corpo[folha]()}
          </div>
        </Modal>
      )}
      {painting && shown && <SceneryPicker session={session} beatId={shown.id} onClose={() => setPainting(false)} />}
    </>
  )
}

const HOLD_MS = 450

/** O dado do meio: um toque rola o dado do sistema; segurar abre os outros dados e as tabelas. */
function DieButton({ onOther }: { onOther: () => void }) {
  const { system, report } = useRpg()
  const expr = mainDie(system)
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined)
  const held = useRef(false)
  const stop = () => clearTimeout(hold.current)
  useEffect(() => stop, [])
  return (
    <button
      type="button"
      className="palco-dado"
      aria-label={`Rolar ${expr}`}
      title="Toque para rolar; segure para os outros dados"
      onPointerDown={() => {
        held.current = false
        hold.current = setTimeout(() => {
          held.current = true
          navigator.vibrate?.(30)
          onOther()
        }, HOLD_MS)
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        if (held.current) held.current = false
        else report(resolveRoll(system ?? makeSystem('narrativo'), 'Rolagem', expr))
      }}
    >
      <DadoOuro />
      <span aria-hidden="true">{expr.replace(/^1d/, 'd')}</span>
    </button>
  )
}

/**
 * Um toque, um passo. O botão que avança a cena já oferece a seguinte no mesmo lugar, e um toque
 * duplo pularia uma cena no celular dos jogadores.
 */
function useOneStep() {
  const last = useRef(0)
  return (run: () => void) => {
    const now = Date.now()
    if (now - last.current < 900) return
    last.current = now
    run()
  }
}

/** A cena de agora; antes da primeira, a que vem no roteiro. Começar mostra aos jogadores, por isso é sempre um toque do mestre. */
function SceneNow({ session, small, onScenery, onNote }: { session: Session; /** Na luta, só o nome da cena. */ small: boolean; onScenery: () => void; onNote: () => void }) {
  const { update, readOnly } = useWorkspace()
  const [inventing, setInventing] = useState(false)
  const [name, setName] = useState('')
  const beat = currentBeat(session)
  const step = useOneStep()
  const next = sceneAhead(session)
  const shown = beat ?? next
  // O começo forte se lê na primeira cena (ou antes dela).
  const read = !small && session.strongStart.trim() && (beat ? session.beats[0]?.id === beat.id : session.beats.every((b) => !b.done)) ? session.strongStart.trim() : ''
  return (
    <div className={`palco-cena${small ? ' is-small' : ''}`} role="group" aria-label="Cena atual">
      {!small && <span className="palco-kick">{beat ? `Cena ${session.beats.indexOf(beat) + 1} de ${session.beats.length}` : next ? 'Primeira cena · só você vê' : 'Sem cena agora'}</span>}
      <strong key={shown?.id ?? 'vazia'} className="palco-titulo">
        {shown ? shown.title : session.beats.length ? 'O roteiro acabou. E agora?' : 'Onde a noite começa?'}
      </strong>
      {shown?.mood && !small && <span className="palco-clima">{shown.mood}</span>}
      {read && (
        <p className="palco-ler" tabIndex={0}>
          <b>Para ler em voz alta</b>
          {read}
        </p>
      )}
      {!readOnly && !small && inventing && (
        <form
          className="palco-nova"
          onSubmit={(e) => {
            e.preventDefault()
            if (!name.trim()) return
            update((u) => improviseBeat(u, session.id, name))
            setName('')
            setInventing(false)
          }}
        >
          <label htmlFor="palco-nova" className="sr-only">
            Nome da cena
          </label>
          <input id="palco-nova" className="input" autoFocus placeholder="A cozinha da estalagem…" value={name} onChange={(e) => setName(e.target.value)} />
          <button type="submit" className="btn btn-primary" disabled={!name.trim()}>
            Começar
          </button>
        </form>
      )}
      {!readOnly && !small && (
        <span className="palco-acoes">
          {next && (
            <button type="button" className={`palco-pil${beat ? '' : ' is-go'}`} onClick={() => step(() => update((u) => (beat ? toggleBeat(u, session.id, beat.id) : playBeat(u, session.id, next.id))))}>
              {beat ? (
                <>
                  <span className="palco-prox">Próxima: {next.title}</span> <ChevronRight size={16} aria-hidden="true" />
                </>
              ) : (
                <>
                  <Play size={15} aria-hidden="true" /> Começar a cena
                </>
              )}
            </button>
          )}
          {!next && !inventing && (
            <button type="button" className={`palco-pil${beat ? '' : ' is-go'}`} onClick={() => setInventing(true)}>
              <Plus size={16} aria-hidden="true" /> Nova cena
            </button>
          )}
          {shown && (
            <button type="button" className="palco-ic" aria-label="Trocar o cenário" title="Trocar o cenário" onClick={onScenery}>
              <Image size={18} aria-hidden="true" />
            </button>
          )}
          <button type="button" className="palco-ic" aria-label="Anotar o que aconteceu" title="Anotar o que aconteceu" onClick={onNote}>
            <NotebookPen size={18} aria-hidden="true" />
          </button>
        </span>
      )}
    </div>
  )
}

/** O grupo no pé do palco: o rosto com a vida em volta. Um toque abre a ficha. */
function PartyStage({ session, onSheet }: { session: Session; onSheet: (id: string) => void }) {
  const { universe } = useWorkspace()
  const { group } = useRpg()
  const party = partyOf(universe, group.id).filter((p) => attendanceOf(session, p.id) !== 'fora')
  if (!party.length) return null
  return (
    <ul className={`palco-gente${party.length > 4 ? ' is-many' : ''}`} aria-label="Quem joga hoje">
      {party.map((p) => {
        const system = universe.systems.find((x) => x.id === p.systemId)
        const def = system?.resources.find(isPool)
        const r = def && (p.resources[def.id] ?? { current: def.default, max: def.default })
        const defense = defenseResource(system)
        const pct = r && r.max > 0 ? Math.max(0, Math.min(100, (r.current / r.max) * 100)) : null
        return (
          <li key={p.id}>
            <button type="button" className="palco-pes" disabled={!system} aria-label={`Ficha de ${p.name}${r ? `, ${def.abbr} ${r.current} de ${r.max}` : ''}`} onClick={() => onSheet(p.id)}>
              <span className={`aro${pct !== null && pct <= 25 ? ' is-low' : ''}`} style={{ '--v': pct ?? 100 } as CSSProperties}>
                <Rosto ficha={{ id: p.entityId ?? p.id, name: p.name, kind: 'personagem', image: p.image ?? universe.entities.find((e) => e.id === p.entityId)?.image }} size="g" />
              </span>
              <span className="palco-nome">{p.name}</span>
              {r && (
                <span className="palco-vida tabular">
                  {def.abbr} {r.current}/{r.max}
                </span>
              )}
              {defense && (
                <span className="palco-vida tabular">
                  {defense.abbr} {(p.resources[defense.id] ?? { current: defense.default }).current}
                </span>
              )}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/** Alguém desta sessão que o grupo ainda não conhece por inteiro: um toque mostra um pouco mais. */
function RevealCard({ session }: { session: Session }) {
  const { universe } = useWorkspace()
  const reveal = useReveal()
  // Revelou: o cartão fica no lugar por um instante, sem botão. Assim um toque duplo não revela mais nem cai no que está em volta.
  const [told, setTold] = useState<{ entity: Entity; text: string } | null>(null)
  useEffect(() => {
    if (!told) return
    const t = setTimeout(() => setTold(null), 2500)
    return () => clearTimeout(t)
  }, [told])
  const { group } = useRpg()
  const hint = useMemo(() => revealHint(universe, group.id, session.cast ?? []), [universe, group.id, session.cast])
  if (told)
    return (
      <div className="sp-reveal" role="group" aria-label="Para revelar">
        <Rosto ficha={told.entity} size="m" />
        <span className="sp-reveal-text">
          <strong>{told.entity.name}</strong>
          <span className="muted small">{told.text}</span>
        </span>
        <Check size={18} aria-hidden="true" className="sp-reveal-ok" />
      </div>
    )
  if (!hint) return null
  const { entity, depth } = hint
  const next = depth ? deeper(depth) : 'nome'
  if (!next) return null
  const what = next === 'nome' ? 'o nome' : next === 'resumo' ? 'o resumo' : 'tudo'
  return (
    <div className="sp-reveal" role="group" aria-label="Para revelar">
      <Rosto ficha={entity} size="m" />
      <span className="sp-reveal-text">
        <strong>{entity.name}</strong>
        <span className="muted small">{depth === 'nome' ? 'O grupo só sabe o nome' : depth === 'resumo' ? 'O grupo sabe o resumo' : `${kindLabel(entity.kind)} que o grupo não conhece`}</span>
      </span>
      <button
        type="button"
        className="btn btn-sm"
        aria-label={`Mostrar ${what} de ${entity.name}`}
        onClick={() => {
          reveal(`O grupo agora sabe ${what} de ${entity.name}`, (u) => revealNow(u, group.id, session.id, 'entidade', entity.id, next))
          setTold({ entity, text: `O grupo agora sabe ${what}` })
        }}
      >
        <Eye size={14} aria-hidden="true" /> Mostrar {what}
      </button>
    </div>
  )
}
