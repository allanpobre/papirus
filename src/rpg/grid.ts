import { fold } from '../logic/text'
import type { FLOORS, Session, THINGS } from '../model/schema'

/*
 * A conta do tabuleiro, sem saber de sessão: distância, até onde uma peça vai e o alcance de um golpe.
 * O mestre e o celular do jogador fazem a mesma conta.
 */
export type Floor = (typeof FLOORS)[number]
export type ThingKind = (typeof THINGS)[number]
export type Thing = NonNullable<Session['board']>['things'][number]
export type Spot = { x: number; y: number }

export const FLOOR_LABEL: Record<Floor, string> = { grama: 'Grama', pedra: 'Pedra', madeira: 'Madeira', areia: 'Areia', neve: 'Neve', agua: 'Água', caverna: 'Caverna' }
export const THING_LABEL: Record<ThingKind, string> = { arvore: 'Árvore', pedra: 'Pedra', parede: 'Parede', porta: 'Porta', agua: 'Água', fogo: 'Fogo' }
/** Sem mexer: árvore, pedra e parede fecham a passagem; porta, água e fogo só atrapalham. */
export const BLOCKS: Record<ThingKind, boolean> = { arvore: true, pedra: true, parede: true, porta: false, agua: false, fogo: false }

export interface Piece extends Spot {
  id: string
  size: number
  /** Derrotado: não atrapalha a passagem. */
  down?: boolean
}
export interface Field {
  w: number
  h: number
  things: Thing[]
  pieces: Piece[]
  diagonal: boolean
}

/** Quantos quadrados entre duas peças (lado a lado = 1). */
export function gap(a: Omit<Piece, 'id'>, b: Omit<Piece, 'id'>, diagonal: boolean): number {
  const dx = Math.max(b.x - (a.x + a.size - 1), a.x - (b.x + b.size - 1), 0)
  const dy = Math.max(b.y - (a.y + a.size - 1), a.y - (b.y + b.size - 1), 0)
  return diagonal ? Math.max(dx, dy) : dx + dy
}

export const overlaps = (a: Omit<Piece, 'id'>, b: Omit<Piece, 'id'>) => a.x < b.x + b.size && b.x < a.x + a.size && a.y < b.y + b.size && b.y < a.y + a.size

/** Quanto custa pisar com esta peça aqui: 1, 2 (algo atrapalha) ou `null` (não cabe). */
function stepCost(f: Field, id: string, size: number, x: number, y: number): number | null {
  if (x < 0 || y < 0 || x + size > f.w || y + size > f.h) return null
  const here = { x, y, size }
  if (f.pieces.some((p) => p.id !== id && !p.down && overlaps(here, p))) return null
  const under = f.things.filter((t) => overlaps(here, { ...t, size: 1 }))
  if (under.some((t) => t.block)) return null
  return under.length ? 2 : 1
}

/** Aqui cabe a peça? */
export const fits = (f: Field, id: string, size: number, x: number, y: number) => stepCost(f, id, size, x, y) !== null

/** O escuro como parede: quem não vê um quadrado não passa por ele. */
export const walls = (dark: Spot[] | undefined): Thing[] => (dark ?? []).map(({ x, y }) => ({ x, y, kind: 'parede', block: true }))

export const cellOf = (f: Pick<Field, 'w'>, x: number, y: number) => y * f.w + x

/** Até onde a peça vai com `steps` quadrados: cada lugar e quanto custa chegar. Sem limite (`free`), todo lugar em que ela cabe. */
export function reachable(f: Field, id: string, steps: number, free = false): Map<number, number> {
  const out = new Map<number, number>()
  const me = f.pieces.find((p) => p.id === id)
  if (!me) return out
  if (free) {
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if ((x !== me.x || y !== me.y) && fits(f, id, me.size, x, y)) out.set(cellOf(f, x, y), 0)
    return out
  }
  const ways = f.diagonal ? [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => [dx, dy])).filter(([dx, dy]) => dx || dy) : [[1, 0], [-1, 0], [0, 1], [0, -1]]
  const cost = new Map([[cellOf(f, me.x, me.y), 0]])
  // Os passos custam 1 ou 2: um balde por custo já visita do mais perto para o mais longe.
  const rings: number[][] = [[cellOf(f, me.x, me.y)]]
  for (let c = 0; c <= steps; c++) {
    for (const cell of rings[c] ?? []) {
      if (cost.get(cell) !== c) continue
      for (const [dx, dy] of ways) {
        const x = (cell % f.w) + dx
        const y = Math.floor(cell / f.w) + dy
        const add = stepCost(f, id, me.size, x, y)
        if (add === null || c + add > steps) continue
        const to = cellOf(f, x, y)
        if ((cost.get(to) ?? Infinity) <= c + add) continue
        cost.set(to, c + add)
        ;(rings[c + add] ??= []).push(to)
      }
    }
  }
  cost.delete(cellOf(f, me.x, me.y))
  return cost
}

/** "4,5 m": a distância na medida da mesa. */
export const distanceLabel = (squares: number, g: { step: number; unit: string }) => `${(Math.round(squares * g.step * 10) / 10).toLocaleString('pt-BR')} ${g.unit}`.trim()

const FAR = /\b(arco|besta|funda|flecha|dardo|azagaia|pistola|rifle|revolver|fuzil|espingarda|arma de fogo|laser|raio|disparo|tiro|cusp|sopro|bola de fogo|misse?is|missil|bow|sling)/
/** Até onde o ataque alcança: o que a ficha diz ou, sem dizer, o que o nome sugere (arco vai longe; espada, ao lado). */
export const reachOf = (a: { name: string; reach?: number }) => a.reach ?? (FAR.test(fold(a.name)) ? 12 : 1)

/** "Goblin das falésias 2" → "G2": o que cabe na peça sem retrato. */
export const shortName = (name: string) => (name.trim()[0] ?? '?').toLocaleUpperCase('pt-BR') + (name.match(/(\d+)$/)?.[1] ?? '')
