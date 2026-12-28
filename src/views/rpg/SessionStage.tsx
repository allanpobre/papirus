import { ChevronRight, Dices, Eye, Image, ListChecks, Megaphone, NotebookPen, Play, Plus, Search, Swords, Timer, Users, Volume2, X, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { Session } from '../../model/schema'
import { fightPhase, startFight } from '../../rpg/fight'
import { resolveRoll } from '../../rpg/rolls'
import { autoScenery, beatScenery, mainDie } from '../../rpg/scenery'
import { attendanceOf, partyOf, sessionName } from '../../rpg/sessionLife'
import { defenseResource, isPool } from '../../rpg/sheets'
import { currentBeat, improviseBeat, playBeat, sceneAhead, toggleBeat } from '../../rpg/stage'
import { makeSystem } from '../../rpg/systems'
import { recall, remember } from '../../state/prefs'
import { useWorkspace } from '../../state/workspace'
import { Cenario, DadoOuro } from '../../ui/Cenario'
import { ClockFace } from '../../ui/ClockFace'
import { Modal } from '../../ui/Modal'
import { MovedHint } from '../../ui/MovedHint'
import { Rosto } from '../../ui/Rosto'
import { useMediaQuery } from '../../ui/useMediaQuery'
import { AmbiencePanel, useAmbience } from './Ambience'
import { BuildBoard, FightViewSwitch } from './BattleBoard'
import { FightStage } from './FightStage'
import { InitiativeModes, InitiativeTracker } from './InitiativeTracker'
import { Clocks } from './Clocks'
import { RequestsPanel } from './Requests'
import { RevealDeck } from './RevealDeck'
import { Roteiro } from './Roteiro'
import { SceneryPicker } from './SceneryPicker'
import { SecretsPanel } from './Secrets'
import { LogBox, PartyCards, QuickDice, TableRolls } from './TableTab'
import { useRpg } from './rpgContext'

/** O que abre por cima do palco. */
export type Folha = 'dados' | 'revelar' | 'grupo' | 'roteiro' | 'registro' | 'relogios' | 'iniciativa' | 'som'

export const FOLHA: Record<Folha, [title: string, about: string]> = {
  dados: ['Dados', 'Todos os dados e as tabelas. O resultado cai na tela e entra no registro da sessão.'],
  revelar: ['Revelar', 'Mostre ao grupo algo que estava escondido: aparece na hora no celular de cada um.'],
  grupo: ['Grupo', 'A vida, as condições e quem joga hoje. “Ficha” abre a ficha completa.'],
  roteiro: ['Roteiro', 'A sua folha de preparação: só você vê.'],
  registro: ['Registro', 'O que aconteceu nesta sessão, com a hora. As rolagens e as cenas entram sozinhas.'],
  relogios: ['Relógios', 'O que está para acontecer. Um toque enche um pedaço; o olho esconde dos jogadores.'],
  iniciativa: ['Iniciativa', 'Como a mesa decide quem age primeiro e como vê a luta: só os rostos ou o tabuleiro.'],
  som: ['Som', 'O som de fundo da cena, feito pelo próprio Papirus. Funciona sem internet.'],
}

/** A régua do computador: o que se consulta jogando, a um clique, numa gaveta à direita da cena. */
const REGUA: [Folha, LucideIcon][] = [
  ['grupo', Users],
  ['registro', NotebookPen],
  ['dados', Dices],
  ['relogios', Timer],
  ['iniciativa', Swords],
  ['som', Volume2],
]

/** O que ficou aberto da última vez neste aparelho ("" = nada). */
const lembrada = (key: string, first: string) => recall(key) ?? first

/**
 * A sessão é um palco (protótipo "A sessão como palco"): a cena enche a tela, o grupo fica embaixo e três botões cuidam
 * do jogo: Revelar, o dado e a luta. No celular, o resto abre por cima, pelos tracinhos das cenas ou pelo ⋯ do alto. No
 * computador (`large`), o roteiro é uma gaveta à esquerda e o resto, outra à direita: ficam abertas enquanto se joga.
 */
export function SessionStage({
  session,
  large,
  folha,
  onFolha,
  onSheet,
  onAsk,
  onAnnounce,
}: {
  session: Session
  large: boolean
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
  // As gavetas do computador: o roteiro já vem aberto onde sobra espaço ao lado da cena.
  const wide = useMediaQuery('(min-width: 1181px)')
  const roomy = useMediaQuery('(min-width: 1460px)')
  const [scriptOn, setScript] = useState(() => lembrada('sessao-roteiro', wide ? 'sim' : '') === 'sim')
  const [drawer, setDrawer] = useState<Folha | null>(() => REGUA.find(([id]) => id === lembrada('sessao-gaveta', ''))?.[0] ?? null)
  const abrirRoteiro = (on: boolean) => {
    setScript(on)
    remember('sessao-roteiro', on ? 'sim' : 'nao')
    if (on && !wide) {
      setDrawer(null)
      remember('sessao-gaveta', '')
    }
  }
  const abrirGaveta = (f: Folha | null) => {
    setDrawer(f)
    remember('sessao-gaveta', f ?? '')
    if (f && !wide) {
      setScript(false)
      remember('sessao-roteiro', 'nao')
    }
  }
  // Em tela média só cabe uma gaveta por cima da cena, mesmo que as duas tenham ficado abertas numa tela maior.
  const script = scriptOn && (wide || !drawer)
  /** Abre uma parte do jeito desta tela: no celular, por cima; no computador, na gaveta dela. */
  const abrir = (f: Folha) => {
    if (!large || f === 'revelar') onFolha(f)
    else if (f === 'roteiro') abrirRoteiro(!script)
    else abrirGaveta(drawer === f ? null : f)
  }
  const fechar = () => onFolha(null)
  const title = sessionName(session.number, session.title) ?? ''
  // O som segue a cena que já começou: a próxima é só do mestre, e o som a contaria.
  const heard = beat ?? { title, mood: '' }
  const som = useAmbience({ ...heard, scenery: beat ? beatScenery(universe, beat).scenery : autoScenery(title) }, fighting)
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
        {!readOnly && !large && (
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
        {!readOnly && <RevealDeck session={session} onBack={fechar} />}
        <details className="cartas-outras" open={readOnly || undefined}>
          <summary>
            <Search size={16} aria-hidden="true" /> Procurar outra coisa ou ver os segredos
          </summary>
          <SecretsPanel searchFirst />
        </details>
      </>
    ),
    grupo: () => (
      <section className="sp-grupo" aria-label="Personagens">
        <PartyCards onSheet={abrirFicha} />
      </section>
    ),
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
    som: () => <AmbiencePanel som={som} />,
  }
  const back = shown ? beatScenery(universe, shown) : { scenery: autoScenery(title, session.strongStart), image: null }

  return (
    <>
      <Cenario scenery={back.scenery} image={back.image} className={`palco-fundo${fighting ? ' is-luta' : ''}`} />
      <div className={`sm-cena palco${large && (roomy || !(wide && script && drawer)) ? ' is-ampla' : ''}`}>
        {large ? (
          <MovedHint id="sessao-computador">Mudou: o roteiro abre e fecha nos tracinhos aqui embaixo; Grupo, Registro, Dados e Relógios ficam à direita.</MovedHint>
        ) : (
          <MovedHint id="sessao-palco">Mudou: o roteiro abre nos tracinhos aqui embaixo; Grupo, Registro, Pedir teste e Anunciar ficam no ⋯.</MovedHint>
        )}
        {(large || phase !== 'turnos') && <button type="button" className="palco-trilha" aria-expanded={large ? script : undefined} aria-label={`${beat ? `Cena ${session.beats.indexOf(beat) + 1} de ${session.beats.length}. ` : ''}${large && script ? 'Fechar' : 'Abrir'} o roteiro`} onClick={() => abrir('roteiro')}>
          {large && <NotebookPen size={16} aria-hidden="true" />}
          {session.beats.length ? (
            session.beats.map((b) => <i key={b.id} className={b.id === beat?.id ? 'is-now' : b.done ? 'is-done' : ''} />)
          ) : (
            <span>
              <NotebookPen size={14} aria-hidden="true" /> Roteiro
            </span>
          )}
        </button>}
        {phase !== 'turnos' && <SceneNow session={session} small={fighting} onScenery={() => setPainting(true)} onNote={() => (large ? abrirGaveta('registro') : onFolha('registro'))} />}
        {group.clocks.length > 0 && (
          <div className="palco-relogios">
            {group.clocks.map((c) => (
              <button key={c.id} type="button" aria-label={`Relógio ${c.name}: ${c.filled} de ${c.size}${c.hidden ? ', só você vê' : ''}`} onClick={() => (large ? abrirGaveta('relogios') : onFolha('relogios'))}>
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
          !large && <PartyStage session={session} onSheet={onSheet} />
        )}
      </div>
      {large && script && (
        <aside className="gaveta is-roteiro" aria-label="Gaveta do roteiro">
          <button type="button" className="btn-icon gaveta-x" aria-label="Fechar o roteiro" onClick={() => abrirRoteiro(false)}>
            <X size={18} />
          </button>
          <Roteiro session={session} onSheet={onSheet} />
        </aside>
      )}
      {large && drawer && (
        <aside className="gaveta is-direita" aria-label={FOLHA[drawer][0]}>
          <header className="shield-head">
            <h2 className="shield-title">{FOLHA[drawer][0]}</h2>
            <button type="button" className="btn-icon gaveta-x" aria-label={`Fechar: ${FOLHA[drawer][0]}`} onClick={() => abrirGaveta(null)}>
              <X size={18} />
            </button>
          </header>
          {corpo[drawer]()}
        </aside>
      )}
      {large && (
        <nav className="palco-regua" aria-label="À mão">
          {REGUA.map(([id, Icon]) => (
            <button key={id} type="button" aria-expanded={drawer === id} className={id === 'som' && som.playing ? 'is-tocando' : undefined} onClick={() => abrir(id)}>
              <Icon size={20} aria-hidden="true" /> {FOLHA[id][0]}
            </button>
          ))}
        </nav>
      )}
      <nav className="palco-dock" aria-label="Partes da sessão">
        {/* Com a gaveta do Grupo aberta, os rostos já estão nela. */}
        {large && !fighting && drawer !== 'grupo' && <PartyStage session={session} onSheet={onSheet} />}
        <button type="button" className="palco-bt" aria-haspopup="dialog" onClick={() => onFolha('revelar')}>
          <Eye size={18} aria-hidden="true" /> Revelar
        </button>
        <DieButton onOther={() => (large ? abrirGaveta('dados') : onFolha('dados'))} />
        {large && (fighting || readOnly) ? null : fighting || readOnly ? (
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
        <Modal title={FOLHA[folha][0]} about={FOLHA[folha][1]} className={`is-mesa-folha${folha === 'revelar' ? ' is-cartas' : ''}`} onClose={fechar}>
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
