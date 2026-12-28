import { Eye, Footprints, Undo2, Wrench } from 'lucide-react'
import { useMemo, useState } from 'react'
import { FIGHT_VIEWS, type Session, type Universe } from '../../model/schema'
import { boardOf, faceOf, fieldOf, type FightView, gridOf, hideCell, inTheDark, movePiece, setFightView, stepBack, stepsLeft } from '../../rpg/board'
import { currentId, sideOf } from '../../rpg/fight'
import { cellOf, distanceLabel, gap, reachable } from '../../rpg/grid'
import { useWorkspace } from '../../state/workspace'
import { faceColor } from '../../ui/rosto'
import { Tabuleiro, type TabPiece } from '../../ui/Tabuleiro'
import { BoardEditor } from './BoardEditor'
import { useRpg } from './rpgContext'

const VIEW_LABEL: Record<FightView, string> = { rostos: 'Rostos', grade: 'Grade' }

/** Rostos ou grade: cada grupo escolhe, e a escolha fica para as próximas lutas. */
export function FightViewSwitch() {
  const { update, readOnly } = useWorkspace()
  const { group } = useRpg()
  const now = group.fightView ?? 'rostos'
  return (
    <div className="segmented luta-modo" role="radiogroup" aria-label="Como ver a luta">
      {FIGHT_VIEWS.map((v) => (
        <button key={v} type="button" role="radio" aria-checked={now === v} disabled={readOnly} onClick={() => update((u) => setFightView(u, group.id, v))}>
          {VIEW_LABEL[v]}
        </button>
      ))}
    </div>
  )
}

/** Na primeira luta do grupo: "Rostos ou grade?". Não trava nada; sem resposta, valem os rostos. */
export function FightViewAsk() {
  const { update, readOnly } = useWorkspace()
  const { group } = useRpg()
  if (group.fightView || readOnly) return null
  const pick = (v: FightView) => update((u) => setFightView(u, group.id, v))
  return (
    <div className="luta-pergunta" role="group" aria-label="Rostos ou grade?">
      <strong>Como vocês veem a luta?</strong>
      <div className="luta-escolhas">
        <button type="button" onClick={() => pick('rostos')}>
          <span className="luta-mini is-rostos" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <b>Rostos</b>
          <span>Quem age e quem é o alvo</span>
        </button>
        <button type="button" onClick={() => pick('grade')}>
          <span className="luta-mini is-grade" aria-hidden="true">
            <i />
            <i />
          </span>
          <b>Grade</b>
          <span>Um tabuleiro de quadrados</span>
        </button>
      </div>
      <span className="muted small">Dá para trocar a qualquer hora.</span>
    </div>
  )
}

/** As peças como o tabuleiro as mostra: cada um com o seu retrato e a sua cor. */
export function useTabPieces(session: Session, other?: Universe): TabPiece[] {
  const { universe: real } = useWorkspace()
  const universe = other ?? real
  return useMemo(
    () =>
      fieldOf(universe, session).pieces.map((p) => ({
        id: p.id,
        name: p.entry.name,
        x: p.x,
        y: p.y,
        size: p.size,
        hero: p.hero,
        down: p.down,
        color: p.color ?? (p.hero && p.entry.sheetId ? faceColor(universe.sheets.find((s) => s.id === p.entry.sheetId)?.entityId ?? p.entry.sheetId, 'personagem') : undefined),
        image: faceOf(universe, p.entry),
        hidden: inTheDark(boardOf(universe, session), p),
      })),
    [universe, session],
  )
}

/**
 * O tabuleiro da luta na mão do mestre: os quadrados acesos mostram até onde vai quem age, e um toque anda.
 * Tocar num inimigo mira nele; tocar em outro lugar diz a distância.
 */
export function BattleBoard({
  session,
  actorId,
  targetId = null,
  onPick,
  reach = 1,
  around,
}: {
  session: Session
  /** Quem age agora (por lados, quem o mestre tocou). */
  actorId: string | null
  targetId?: string | null
  /** Tocou numa peça que não é a de quem age. */
  onPick?: (id: string) => void
  /** Até onde vai o golpe mais longo de quem age. */
  reach?: number
  /** A altura que fica para o resto da tela (ver `Tabuleiro`). */
  around?: number
}) {
  const { universe, update, readOnly } = useWorkspace()
  const { group } = useRpg()
  const [building, setBuilding] = useState(false)
  // Mostrar aos jogadores, com o dedo, o que eles passaram a ver.
  const [showing, setShowing] = useState(false)
  const [asked, setAsked] = useState<{ actor: string | null; text: string } | null>(null)
  const field = useMemo(() => fieldOf(universe, session), [universe, session])
  const grid = gridOf(group)
  const board = boardOf(universe, session)
  const actor = field.pieces.find((p) => p.id === actorId)
  const steps = actor && !readOnly ? stepsLeft(universe, session, actor.id) : null
  const left = steps?.left ?? 0
  const lit = useMemo(() => (actor && steps ? reachable(field, actor.id, left, grid.free) : new Map<number, number>()), [field, actor, steps, left, grid.free])
  const far = (n: number) => distanceLabel(n, grid)
  const pieces = useTabPieces(session).map((p): TabPiece => {
    const mate = actor && sideOf(universe, actor.entry) === (p.hero ? 'herois' : 'inimigos')
    return { ...p, now: p.id === actorId || (!actorId && p.id === currentId(session)), aim: p.id === targetId, near: Boolean(actor && !mate && !p.down && gap(actor, p, grid.diagonal) <= reach) }
  })
  // A distância que se perguntou vale até a vez mudar.
  const answer = asked && asked.actor === actorId ? asked.text : null
  const dark = board.dark?.length ?? 0
  // Sem nada escondido, ou ao abrir o montador, o modo de mostrar acaba: senão o próximo toque mostraria sem querer.
  if (showing && (dark === 0 || building)) setShowing(false)
  const peel = showing && dark > 0 && !readOnly
  const hint = peel ? 'Passe o dedo no que os jogadores passaram a ver.' :
    answer ??
    (!actor
      ? 'Toque em quem vai agir.'
      : readOnly
        ? `Vez de ${actor.entry.name}.`
        : grid.free
          ? `${actor.entry.name} anda para onde quiser: toque num quadrado aceso.`
          : steps?.from
            ? left
              ? `${actor.entry.name} andou. Ainda pode andar ${far(left)}.`
              : `${actor.entry.name} já andou tudo o que podia.`
            : `${actor.entry.name} anda até ${far(left)}: toque num quadrado aceso.`)

  return (
    <div className="luta-tab">
      <Tabuleiro
        around={around}
        w={board.w}
        h={board.h}
        floor={board.floor}
        image={board.image}
        things={board.things}
        dark={board.dark}
        pieces={pieces}
        label="Tabuleiro da luta"
        paint={peel ? (x, y) => update((u) => hideCell(u, session.id, x, y, false)) : undefined}
        focus={actorId ?? currentId(session)}
        reach={lit}
        stepLabel={far}
        onStep={(x, y) => {
          setAsked(null)
          update((u) => movePiece(u, session.id, actorId!, x, y, true))
        }}
        onPiece={(id) => {
          const p = field.pieces.find((x) => x.id === id)
          if (actor && p && p.id !== actor.id) setAsked({ actor: actorId, text: `${p.entry.name} está a ${far(gap(actor, p, grid.diagonal))} de ${actor.entry.name}.` })
          if (id !== actorId) onPick?.(id)
        }}
        onGround={(x, y) => {
          if (!actor) return
          const cost = lit.get(cellOf(field, x, y))
          setAsked({ actor: actorId, text: `Daqui até ali: ${far(cost ?? gap(actor, { x, y, size: 1 }, grid.diagonal))}.` })
        }}
      />
      <div className="luta-linha">
        <p className="luta-dica" role="status">
          {hint}
        </p>
        {dark > 0 && !readOnly && (
          <button type="button" className={`btn btn-sm${peel ? ' btn-primary' : ''}`} aria-pressed={peel} onClick={() => setShowing(!peel)}>
            <Eye size={15} aria-hidden="true" /> {peel ? 'Pronto' : 'Mostrar'}
          </button>
        )}
        {!peel && steps?.from && (
          <button type="button" className="btn btn-sm" onClick={() => update((u) => stepBack(u, session.id, actorId!))}>
            <Undo2 size={15} aria-hidden="true" /> Voltar
          </button>
        )}
        {!readOnly && (
          <button type="button" className="btn-icon" aria-label="Montar o tabuleiro" title="Montar o tabuleiro" onClick={() => setBuilding(true)}>
            <Wrench size={17} />
          </button>
        )}
      </div>
      {building && <BoardEditor session={session} onClose={() => setBuilding(false)} />}
    </div>
  )
}

/** Fora dos turnos (na iniciativa ou no preparo): só o convite para montar. */
export function BuildBoard({ session }: { session: Session }) {
  const { readOnly } = useWorkspace()
  const { group } = useRpg()
  const [building, setBuilding] = useState(false)
  if (readOnly || group.fightView !== 'grade') return null
  return (
    <>
      <button type="button" className="btn btn-sm luta-montar" onClick={() => setBuilding(true)}>
        <Footprints size={15} aria-hidden="true" /> Montar o tabuleiro
      </button>
      {building && <BoardEditor session={session} onClose={() => setBuilding(false)} />}
    </>
  )
}
