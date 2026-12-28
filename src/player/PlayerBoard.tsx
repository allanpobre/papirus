import { Undo2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { cellOf, distanceLabel, type Field, gap, reachable, walls } from '../rpg/grid'
import type { CodexSnapshot } from '../share/snapshot'
import { Tabuleiro, type TabPiece } from '../ui/Tabuleiro'

type Combat = NonNullable<CodexSnapshot['combat']>
type Board = NonNullable<Combat['board']>

/** Quanto o celular espera o mestre confirmar o passo antes de voltar a peça. */
const WAIT_MS = 9000

/** O alvo está fora do alcance? Diz a que distância. */
export function tooFar(combat: Combat, me: string | null, targetId: string | null, reach = 1): string | null {
  const b = combat.board
  const mine = combat.order.find((e) => e.pc && e.name === me)
  const [a, t] = [b?.pieces.find((p) => p.id === mine?.id), b?.pieces.find((p) => p.id === targetId)]
  if (!b || !a || !t) return null
  const d = gap(a, t, b.diagonal)
  return d > reach ? `${combat.order.find((e) => e.id === targetId)?.name ?? 'O alvo'} está longe: ${distanceLabel(d, b)}` : null
}

/**
 * O tabuleiro no celular do jogador. Na vez dele, os quadrados acesos mostram até onde a peça vai, e um toque anda:
 * a peça anda na hora, e o Papirus do mestre confere (se não valer, ela volta).
 */
export function PlayerBoard({
  combat,
  board,
  me,
  faces,
  targetId,
  reach,
  onStep,
  onTarget,
}: {
  combat: Combat
  board: Board
  me: string | null
  /** O retrato de cada personagem, pelo nome. */
  faces: Map<string, string | undefined>
  targetId: string | null
  reach: number
  onStep: (x: number, y: number) => void
  onTarget: (id: string) => void
}) {
  const mine = combat.order.find((e) => e.pc && e.name === me)
  const myTurn = Boolean(mine?.current)
  const real = board.pieces.find((p) => p.id === mine?.id)
  // O passo que o mestre ainda não confirmou.
  const [going, setGoing] = useState<{ x: number; y: number } | null>(null)
  // A distância que se perguntou vale até a vez mudar.
  const turn = `${combat.round}-${combat.order.find((e) => e.current)?.id}`
  const [answer, setAnswer] = useState<{ turn: string; text: string } | null>(null)
  const setAsked = (text: string | null) => setAnswer(text ? { turn, text } : null)
  const asked = answer?.turn === turn ? answer.text : null
  const there = Boolean(going && real && going.x === real.x && going.y === real.y)
  useEffect(() => {
    if (!going) return
    const t = setTimeout(() => setGoing(null), there || !myTurn ? 0 : WAIT_MS)
    return () => clearTimeout(t)
  }, [going, there, myTurn])

  const field = useMemo<Field>(() => {
    const down = new Set(combat.order.filter((e) => e.down).map((e) => e.id))
    return { w: board.w, h: board.h, things: [...board.things, ...walls(board.dark)], diagonal: board.diagonal, pieces: board.pieces.map((p) => ({ ...p, ...(p.id === mine?.id && going ? going : {}), down: down.has(p.id) })) }
  }, [board, combat.order, going, mine?.id])
  const at = field.pieces.find((p) => p.id === mine?.id)
  const left = real?.left ?? 0
  const canStep = myTurn && Boolean(at) && !going
  const lit = useMemo(() => (canStep && mine ? reachable(field, mine.id, left, board.free) : new Map<number, number>()), [canStep, mine, field, left, board.free])
  const far = (n: number) => distanceLabel(n, board)
  const step = (x: number, y: number) => {
    setAsked(null)
    setGoing({ x, y })
    onStep(x, y)
  }

  const pieces = board.pieces.flatMap((p): TabPiece[] => {
    const e = combat.order.find((x) => x.id === p.id)
    const here = field.pieces.find((x) => x.id === p.id)!
    if (!e) return []
    return [
      {
        ...p,
        x: here.x,
        y: here.y,
        name: e.name,
        hero: e.pc,
        down: e.down,
        now: e.current,
        image: e.pc ? faces.get(e.name) : undefined,
        aim: p.id === targetId,
        near: Boolean(myTurn && at && !e.pc && !e.down && gap(at, here, board.diagonal) <= reach),
      },
    ]
  })
  const acting = combat.order.find((e) => e.current)
  const hint =
    asked ??
    (going
      ? 'Andando…'
      : myTurn
        ? board.free
          ? 'Toque num quadrado aceso para andar.'
          : left
            ? real?.from
              ? `Você ainda pode andar ${far(left)}.`
              : `Você anda até ${far(left)}: toque num quadrado aceso.`
            : 'Você já andou tudo o que podia nesta vez.'
        : combat.mode === 'lados'
          ? combat.side === 'herois'
            ? 'Vez dos heróis.'
            : 'Vez dos inimigos.'
          : acting
            ? `Vez de ${acting.name}.`
            : '')

  return (
    <div className="luta-tab">
      <Tabuleiro
        w={board.w}
        h={board.h}
        floor={board.floor}
        image={board.image}
        things={board.things}
        dark={board.dark}
        veil
        pieces={pieces}
        label="Tabuleiro da luta"
        focus={myTurn ? mine?.id : (acting?.id ?? mine?.id)}
        reach={lit}
        stepLabel={far}
        onStep={step}
        onPiece={(id) => {
          const p = field.pieces.find((x) => x.id === id)
          const e = combat.order.find((x) => x.id === id)
          if (at && p && e && id !== mine?.id) {
            setAsked(`${e.name} está a ${far(gap(at, p, board.diagonal))} de você.`)
            if (!e.down) onTarget(id)
          }
        }}
        onGround={(x, y) => at && setAsked(`Daqui até ali: ${far(lit.get(cellOf(field, x, y)) ?? gap(at, { x, y, size: 1 }, board.diagonal))}.`)}
      />
      <div className="luta-linha">
        <p className="luta-dica" role="status">
          {hint}
        </p>
        {canStep && real?.from && (
          <button type="button" className="btn btn-sm" onClick={() => step(real.from!.x, real.from!.y)}>
            <Undo2 size={15} aria-hidden="true" /> Voltar
          </button>
        )}
      </div>
    </div>
  )
}
