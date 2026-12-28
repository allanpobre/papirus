import { Check, ChevronRight, Dices, Eye, ListChecks, Megaphone, NotebookPen, Play, Users, type LucideIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Picture } from '../../images/Picture'
import { kindLabel } from '../../model/labels'
import type { Entity, Session } from '../../model/schema'
import { worldFaceImage } from '../../logic/worldFace'
import { fightPhase } from '../../rpg/fight'
import { deeper, revealHint, revealNow } from '../../rpg/reveal'
import { attendanceOf, partyOf } from '../../rpg/sessionLife'
import { defenseResource, isPool } from '../../rpg/sheets'
import { currentBeat, playBeat, sceneAhead, toggleBeat } from '../../rpg/stage'
import { useWorkspace } from '../../state/workspace'
import { Modal } from '../../ui/Modal'
import { MovedHint } from '../../ui/MovedHint'
import { Rosto } from '../../ui/Rosto'
import { InitiativeTracker } from './InitiativeTracker'
import { Clocks } from './Palco'
import { RequestsPanel } from './Requests'
import { Roteiro } from './Roteiro'
import { SecretsPanel } from './Secrets'
import { LogBox, PartyCards, QuickDice, TableRolls } from './TableTab'
import { useRpg } from './rpgContext'
import { useReveal } from './useReveal'

type Folha = 'rolar' | 'revelar' | 'grupo' | 'roteiro'

const FOLHAS: [Folha, string, LucideIcon][] = [
  ['rolar', 'Rolar', Dices],
  ['revelar', 'Revelar', Eye],
  ['grupo', 'Grupo', Users],
  ['roteiro', 'Roteiro', NotebookPen],
]
const SOBRE: Record<Folha, string> = {
  rolar: 'Os dados e as tabelas. O resultado aparece embaixo e entra no registro da sessão.',
  revelar: 'Mostre ao grupo algo que estava escondido: aparece na hora no celular de cada um.',
  grupo: 'A vida, as condições e quem joga hoje. “Ficha” abre a ficha completa.',
  roteiro: 'A sua folha de preparação: só você vê.',
}

/**
 * A sessão no celular, numa tela só (desenho "r-jogar"): a cena, a luta ou o grupo, o que dá para revelar e a nota.
 * O que se usa de vez em quando abre por cima, sem sair do jogo, pelos quatro botões de baixo.
 */
export function SessionPhone({ session, onSheet, onAsk, onAnnounce }: { session: Session; onSheet: (sheetId: string) => void; onAsk: () => void; onAnnounce: () => void }) {
  const { readOnly } = useWorkspace()
  const { group } = useRpg()
  const [folha, setFolha] = useState<Folha | null>(null)
  const phase = fightPhase(session)
  const fighting = phase !== 'fora'
  // A luta mudou de fase (começou, turnos definidos): a fila de quem age vem para o alto da tela.
  const fight = useRef<HTMLDivElement>(null)
  const before = useRef(phase)
  useEffect(() => {
    const at = fight.current
    // Rola só o miolo: `scrollIntoView` puxava também a moldura, e o alto da sessão sumia.
    if (at?.parentElement && before.current !== phase && phase !== 'fora') at.parentElement.scrollTop += at.getBoundingClientRect().top - at.parentElement.getBoundingClientRect().top - 12
    before.current = phase
  }, [phase])
  const fechar = () => setFolha(null)
  // Uma janela por vez: a ficha entra no lugar da folha do grupo ou do roteiro.
  const abrirFicha = (id: string) => {
    fechar()
    onSheet(id)
  }
  const corpo: Record<Folha, () => ReactNode> = {
    rolar: () => (
      <>
        <QuickDice onRolled={fechar} />
        <TableRolls />
      </>
    ),
    revelar: () => <SecretsPanel searchFirst />,
    grupo: () => <PartyCards onSheet={abrirFicha} />,
    roteiro: () => <Roteiro session={session} onSheet={abrirFicha} inSheet onPlayed={fechar} />,
  }

  return (
    <>
      <div className="sm-phone">
        <MovedHint id="sessao-uma-tela">A sessão agora cabe numa tela: Roteiro e Grupo abrem pelos botões de baixo, e “Encerrar sessão” foi para o ⋯ do alto.</MovedHint>
        <SceneCard session={session} small={fighting} onRoteiro={() => setFolha('roteiro')} />
        {group.clocks.length > 0 && <Clocks />}
        <RequestsPanel />
        {!fighting && <PartyStrip session={session} onSheet={onSheet} />}
        <div ref={fight} className={`table-panel sm-combate${fighting ? '' : ' is-calm'}`}>
          <InitiativeTracker session={session} compact />
        </div>
        {!readOnly && (
          <div className="sp-acts">
            <button type="button" className="btn sm-ask" onClick={onAsk}>
              <ListChecks size={16} aria-hidden="true" /> Pedir teste
            </button>
            <button type="button" className="btn sm-announce" onClick={onAnnounce}>
              <Megaphone size={16} aria-hidden="true" /> Anunciar
            </button>
          </div>
        )}
        {!fighting && !readOnly && <RevealCard session={session} />}
        <section className="table-panel sm-panel sp-log" aria-label="Registro">
          <LogBox lines={4} />
        </section>
        {group.clocks.length === 0 && !readOnly && <Clocks />}
      </div>
      <nav className="sm-dock" aria-label="Partes da sessão">
        {FOLHAS.map(([id, label, Icon]) => (
          <button key={id} type="button" aria-haspopup="dialog" onClick={() => setFolha(id)}>
            <Icon size={19} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      {folha && (
        <Modal title={FOLHAS.find(([id]) => id === folha)![1]} about={SOBRE[folha]} className="is-mesa-folha" onClose={fechar}>
          {/* O foco começa na folha, não no primeiro campo: senão o teclado do celular cobriria tudo. */}
          <div data-autofocus tabIndex={-1} className="mesa-folha-corpo">
            {corpo[folha]()}
          </div>
        </Modal>
      )}
    </>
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
function SceneCard({ session, small, onRoteiro }: { session: Session; /** Na luta, a cena encolhe para dar lugar à vez de cada um. */ small: boolean; onRoteiro: () => void }) {
  const { universe, update, readOnly } = useWorkspace()
  const beat = currentBeat(session)
  const step = useOneStep()
  const next = sceneAhead(session)
  const image = universe.maps.find((m) => m.image)?.image ?? worldFaceImage(universe)
  const shown = beat ?? next
  return (
    <div className={`stage-card sp-scene${shown ? '' : ' is-empty'}${small ? ' is-small' : ''}`} role="group" aria-label="Cena atual">
      {shown && image && !small && <Picture value={image} alt="" className="sp-scene-img" />}
      <span className="stage-kick">{beat ? `Cena ${session.beats.indexOf(beat) + 1} de ${session.beats.length}` : next ? 'Primeira cena · só você vê' : 'Cena atual'}</span>
      {shown ? <strong className="stage-title">{shown.title}</strong> : <span className="stage-mood">{session.beats.length ? 'Todas as cenas do roteiro já foram jogadas.' : 'O roteiro ainda não tem cenas.'}</span>}
      {beat?.mood && !small && <span className="stage-mood">{beat.mood}</span>}
      {!readOnly && !small && (
        <span className="sp-scene-acts">
          {next ? (
            <button type="button" className={`btn btn-sm${beat ? '' : ' btn-primary'}`} onClick={() => step(() => update((u) => (beat ? toggleBeat(u, session.id, beat.id) : playBeat(u, session.id, next.id))))}>
              {beat ? (
                <>
                  <span className="sp-next">Próxima: {next.title}</span> <ChevronRight size={15} aria-hidden="true" />
                </>
              ) : (
                <>
                  <Play size={14} aria-hidden="true" /> Começar a cena
                </>
              )}
            </button>
          ) : (
            !beat && (
              <button type="button" className="btn btn-sm" onClick={onRoteiro}>
                Abrir o roteiro
              </button>
            )
          )}
        </span>
      )}
    </div>
  )
}

/** Fora da luta: o rosto e a vida de quem joga hoje. Um toque abre a ficha. */
function PartyStrip({ session, onSheet }: { session: Session; onSheet: (id: string) => void }) {
  const { universe } = useWorkspace()
  const { group } = useRpg()
  const party = partyOf(universe, group.id).filter((p) => attendanceOf(session, p.id) !== 'fora')
  if (!party.length) return null
  return (
    <ul className="sp-party" aria-label="Quem joga hoje">
      {party.map((p) => {
        const system = universe.systems.find((x) => x.id === p.systemId)
        const def = system?.resources.find(isPool)
        const r = def && (p.resources[def.id] ?? { current: def.default, max: def.default })
        const defense = defenseResource(system)
        const pct = r && r.max > 0 ? Math.max(0, Math.min(100, (r.current / r.max) * 100)) : null
        return (
          <li key={p.id}>
            <button type="button" className="sp-pc" disabled={!system} aria-label={`Ficha de ${p.name}${r ? `, ${def.abbr} ${r.current} de ${r.max}` : ''}`} onClick={() => onSheet(p.id)}>
              <Rosto ficha={{ id: p.entityId ?? p.id, name: p.name, kind: 'personagem', image: p.image ?? universe.entities.find((e) => e.id === p.entityId)?.image }} size="m" />
              <span className="sp-pc-name">{p.name}</span>
              {r && (
                <span className="sp-pc-life tabular">
                  {def.abbr} {r.current}/{r.max}
                </span>
              )}
              {pct !== null && (
                <span className={`tq-hp${pct <= 25 ? ' is-low' : ''}`} aria-hidden="true">
                  <span style={{ width: `${pct}%` }} />
                </span>
              )}
              {defense && (
                <span className="sp-pc-life tabular">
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
      <button type="button" className="btn btn-sm" aria-label={`Mostrar ${what} de ${entity.name}`} onClick={() => {
          reveal(`O grupo agora sabe ${what} de ${entity.name}`, (u) => revealNow(u, group.id, session.id, 'entidade', entity.id, next))
          setTold({ entity, text: `O grupo agora sabe ${what}` })
        }}>
        <Eye size={14} aria-hidden="true" /> Mostrar {what}
      </button>
    </div>
  )
}
