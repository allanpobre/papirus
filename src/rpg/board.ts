import type { FIGHT_VIEWS, Group, Scenery, Session, Universe } from '../model/schema'
import { byId, patch } from '../model/universe'
import { baseName } from './bestiary'
import { isDown } from './combat'
import { currentId, fightPhase, sideOf, sideTurn } from './fight'
import { BLOCKS, cellOf, type Field, fits, type Floor, overlaps, type Piece, reachable, type Spot, type ThingKind } from './grid'
import { beatScenery } from './scenery'
import { currentBeat } from './stage'

/*
 * O tabuleiro da luta: uma grade de quadrados com o chão da cena, obstáculos e uma peça por combatente. Nada é
 * obrigatório: sem tabuleiro montado, vale um que combina com o cenário, e quem não tem lugar ganha um.
 * As contas de distância e de passo moram em `grid.ts`, que o celular do jogador também usa.
 */
export type FightView = (typeof FIGHT_VIEWS)[number]
export type Board = NonNullable<Session['board']>
export type GridRules = NonNullable<Group['grid']>
export type PieceStyle = NonNullable<Group['pieces']>[string]
type Entry = Session['initiative'][number]

export const MIN_SIDE = 4
export const MAX_SIDE = 24
export const DEFAULT_GRID: GridRules = { step: 1.5, unit: 'm', move: 6, diagonal: true, free: false }

// ─── O tabuleiro da sessão ────────────────────────────────────────────

const FLOOR_OF: Record<Scenery, Floor> = {
  campo: 'grama',
  floresta: 'grama',
  montanha: 'pedra',
  desfiladeiro: 'pedra',
  castelo: 'pedra',
  cidade: 'pedra',
  salao: 'madeira',
  caverna: 'caverna',
  mar: 'areia',
  neve: 'neve',
  deserto: 'areia',
  espaco: 'pedra',
}
const THING_OF: Partial<Record<Scenery, ThingKind>> = { campo: 'arvore', floresta: 'arvore', montanha: 'pedra', desfiladeiro: 'pedra', caverna: 'pedra', neve: 'arvore', mar: 'agua', deserto: 'pedra' }
/** Uns poucos obstáculos no meio e nos cantos, longe de onde cada lado começa. */
const SCATTER: [number, number][] = [
  [0, 3],
  [5, 3],
  [2, 4],
  [6, 5],
]

/** A cena da luta: a em que ela começou ou, fora dela, a de agora. */
const fightBeat = (s: Session) => (s.fightBeatId === undefined ? currentBeat(s) : s.beats.find((b) => b.id === s.fightBeatId))

/** O tabuleiro que combina com a cena da luta, no tamanho de quem luta. */
export function freshBoard(u: Universe, s: Session): Board {
  const beat = fightBeat(s)
  const scenery: Scenery = beat ? beatScenery(u, beat).scenery : 'campo'
  const n = s.initiative.length
  const [w, h] = n > 26 ? [12, 14] : n > 14 ? [9, 11] : [7, 7]
  const kind = THING_OF[scenery]
  return { beatId: beat?.id ?? null, w, h, floor: FLOOR_OF[scenery], things: kind ? SCATTER.map(([x, y]) => ({ x, y, kind, block: BLOCKS[kind] })) : [], at: {}, walk: {} }
}

/** O montado pelo mestre para esta cena ou, sem ele, o que combina com ela. Com peças já no lugar, o terreno não muda. */
export const boardOf = (u: Universe, s: Session): Board =>
  s.board && (s.board.beatId === (fightBeat(s)?.id ?? null) || (fightPhase(s) !== 'fora' && Object.keys(s.board.at).length > 0)) ? s.board : freshBoard(u, s)

export const gridOf = (g: Group | undefined): GridRules => g?.grid ?? DEFAULT_GRID

/** A cara da peça vale para todos iguais: os três goblins mudam juntos, e a do jogador fica de uma luta para a outra. */
export const styleKey = (e: Pick<Entry, 'sheetId' | 'monsterId' | 'name'>) => e.sheetId ?? e.monsterId ?? baseName(e.name)
const styleOf = (g: Group | undefined, e: Entry): PieceStyle => g?.pieces?.[styleKey(e)] ?? {}

export interface FightPiece extends Piece {
  entry: Entry
  hero: boolean
  down: boolean
  color?: string
  /** Não coube: espera um lugar, sem guardar nenhum. */
  lost?: boolean
}

/** Do meio para as pontas, com espaço entre um e outro primeiro. */
const spread = (w: number) => {
  const mid = Math.floor(w / 2)
  const out = Array.from({ length: w }, (_, x) => x).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid) || a - b)
  return [...out.filter((x) => Math.abs(x - mid) % 2 === 0), ...out.filter((x) => Math.abs(x - mid) % 2 === 1)]
}

/** As peças, cada uma no seu lugar. Quem ainda não tem um: heróis embaixo, inimigos em cima. */
export function piecesOf(u: Universe, s: Session, board: Board = boardOf(u, s)): FightPiece[] {
  const group = s.groupId ? byId(u, 'groups', s.groupId) : undefined
  const make = (e: Entry, at: Spot): FightPiece => {
    const { color, size = 1 } = styleOf(group, e)
    return { id: e.id, ...at, size: Math.min(size, board.w, board.h), entry: e, hero: sideOf(u, e) === 'herois', down: isDown(u, e), ...(color ? { color } : {}) }
  }
  const placed = new Map<string, FightPiece>()
  for (const e of s.initiative) {
    const at = board.at[e.id]
    if (at) placed.set(e.id, make(e, { x: Math.min(at.x, board.w - 1), y: Math.min(at.y, board.h - 1) }))
  }
  const cols = spread(board.w)
  for (const e of s.initiative) {
    if (placed.has(e.id)) continue
    const p = make(e, { x: 0, y: 0 })
    // Peça caída também conta: ninguém nasce em cima dela.
    const f: Field = { w: board.w, h: board.h, things: board.things, pieces: [...placed.values()].map((x) => ({ ...x, down: false })), diagonal: true }
    const rows = Array.from({ length: board.h }, (_, i) => (p.hero ? board.h - 1 - i : i))
    const spot = rows.flatMap((y) => cols.map((x) => ({ x, y: p.hero ? y - (p.size - 1) : y }))).find(({ x, y }) => fits(f, e.id, p.size, x, y))
    placed.set(e.id, { ...p, ...(spot ?? { x: 0, y: 0, lost: true }) })
  }
  return s.initiative.map((e) => placed.get(e.id)!)
}

export function fieldOf(u: Universe, s: Session): Omit<Field, 'pieces'> & { pieces: FightPiece[] } {
  const board = boardOf(u, s)
  const group = s.groupId ? byId(u, 'groups', s.groupId) : undefined
  return { w: board.w, h: board.h, things: board.things, pieces: piecesOf(u, s, board), diagonal: gridOf(group).diagonal }
}

/** Quantos quadrados a peça anda por vez, e quantos ainda lhe restam nesta rodada. */
export function stepsLeft(u: Universe, s: Session, entryId: string): { move: number; left: number; from: Spot | null } {
  const group = s.groupId ? byId(u, 'groups', s.groupId) : undefined
  const e = s.initiative.find((x) => x.id === entryId)
  const move = (e && styleOf(group, e).move) ?? gridOf(group).move
  const w = s.board?.walk[entryId]
  return w && w.round === s.round ? { move, left: Math.max(0, move - w.used), from: { x: w.x, y: w.y } } : { move, left: move, from: null }
}

/** Muda o tabuleiro. Ao gravar, o lugar de cada um fica guardado: mexer numa peça não desloca as outras. */
export function editBoard(u: Universe, sessionId: string, change: Partial<Board> | ((b: Board) => Partial<Board>)): Universe {
  const s = byId(u, 'sessions', sessionId)
  if (!s) return u
  const now = boardOf(u, s)
  const board: Board = { ...now, at: Object.fromEntries(piecesOf(u, s, now).filter((p) => !p.lost).map((p) => [p.id, { x: p.x, y: p.y }])) }
  return patch(u, 'sessions', s.id, { board: { ...board, ...(typeof change === 'function' ? change(board) : change) } })
}

/** Põe a peça num lugar. Com `spend`, gasta o que ela anda na rodada, e só vai até onde alcança. */
export function movePiece(u: Universe, sessionId: string, entryId: string, x: number, y: number, spend = false): Universe {
  const s = byId(u, 'sessions', sessionId)
  if (!s) return u
  const f = fieldOf(u, s)
  const me = f.pieces.find((p) => p.id === entryId)
  if (!me || (me.x === x && me.y === y && !me.lost) || x < 0 || y < 0 || x + me.size > f.w || y + me.size > f.h) return u
  if (!spend) return fits(f, me.id, me.size, x, y) ? editBoard(u, s.id, (b) => ({ at: { ...b.at, [me.id]: { x, y } } })) : u
  const { left, from } = stepsLeft(u, s, me.id)
  const free = gridOf(s.groupId ? byId(u, 'groups', s.groupId) : undefined).free
  const cost = reachable(f, me.id, left, free).get(cellOf(f, x, y))
  if (cost === undefined) return u
  const used = (from ? s.board!.walk[me.id].used : 0) + cost
  return editBoard(u, s.id, (b) => ({ at: { ...b.at, [me.id]: { x, y } }, walk: { ...b.walk, [me.id]: { round: s.round, x: from?.x ?? me.x, y: from?.y ?? me.y, used } } }))
}

/** Volta para onde a peça estava no começo da vez, com os passos de novo. */
export function stepBack(u: Universe, sessionId: string, entryId: string): Universe {
  const s = byId(u, 'sessions', sessionId)
  if (!s) return u
  const { from } = stepsLeft(u, s, entryId)
  const f = fieldOf(u, s)
  const me = f.pieces.find((p) => p.id === entryId)
  if (!from || !me || !fits(f, me.id, me.size, from.x, from.y)) return u
  return editBoard(u, s.id, (b) => {
    const { [entryId]: _, ...walk } = b.walk
    return { at: { ...b.at, [entryId]: from }, walk }
  })
}

/** Põe um obstáculo num quadrado (ou limpa, com `null`). Em cima de uma peça, nada muda. */
export function paintThing(u: Universe, sessionId: string, x: number, y: number, kind: ThingKind | null, block = kind ? BLOCKS[kind] : false): Universe {
  const s = byId(u, 'sessions', sessionId)
  if (!s) return u
  const f = fieldOf(u, s)
  if (x < 0 || y < 0 || x >= f.w || y >= f.h) return u
  const was = f.things.find((t) => t.x === x && t.y === y)
  if (kind ? was?.kind === kind && was.block === block : !was) return u
  if (kind && block && f.pieces.some((p) => overlaps(p, { x, y, size: 1 }))) return u
  return editBoard(u, s.id, (b) => ({ things: [...b.things.filter((t) => t.x !== x || t.y !== y), ...(kind ? [{ x, y, kind, block }] : [])] }))
}

/** Muda o tamanho. O que fica para fora sai; a peça que não cabe mais ganha outro lugar. */
export function resizeBoard(u: Universe, sessionId: string, w: number, h: number): Universe {
  const clamp = (n: number) => Math.max(MIN_SIDE, Math.min(MAX_SIDE, Math.round(n)))
  const [cw, ch] = [clamp(w), clamp(h)]
  const s = byId(u, 'sessions', sessionId)
  if (!s) return u
  const inside = new Set(piecesOf(u, s).filter((p) => !p.lost && p.x + p.size <= cw && p.y + p.size <= ch).map((p) => p.id))
  return editBoard(u, s.id, (b) => ({ w: cw, h: ch, things: b.things.filter((t) => t.x < cw && t.y < ch), at: Object.fromEntries(Object.entries(b.at).filter(([id]) => inside.has(id))) }))
}

/** A cara das peças: cor, tamanho e quanto anda. Uma peça que cresce sai de cima das outras. */
export function stylePiece(u: Universe, sessionId: string, entryId: string, change: PieceStyle): Universe {
  const s = byId(u, 'sessions', sessionId)
  const e = s?.initiative.find((x) => x.id === entryId)
  const g = s?.groupId ? byId(u, 'groups', s.groupId) : undefined
  if (!s || !e || !g) return u
  const next = patch(u, 'groups', g.id, { pieces: { ...g.pieces, [styleKey(e)]: { ...styleOf(g, e), ...change } } })
  if (change.size === undefined || !s.board) return next
  const f = fieldOf(next, s)
  const cramped = new Set(f.pieces.filter((p) => styleKey(p.entry) === styleKey(e) && !fits(f, p.id, p.size, p.x, p.y)).map((p) => p.id))
  return cramped.size ? patch(next, 'sessions', s.id, { board: { ...s.board, at: Object.fromEntries(Object.entries(s.board.at).filter(([id]) => !cramped.has(id))) } }) : next
}

/** Se é a vez deste herói agora (por lados, enquanto ele não agiu). */
export function heroTurn(u: Universe, s: Session, entryId: string): boolean {
  if (fightPhase(s) !== 'turnos') return false
  if (s.fightMode === 'lados') return sideTurn(u, s)?.side === 'herois' && !s.acted.includes(entryId)
  return currentId(s) === entryId
}

/** O jogador andou com a peça dele pelo celular. Só vale na vez dele e até onde ela alcança; de volta ao começo, desfaz. */
export function playerStep(u: Universe, groupId: string, who: string, x: number, y: number): Universe {
  const s = u.sessions.find((v) => v.groupId === groupId && v.status === 'em-andamento')
  if (!s || byId(u, 'groups', groupId)?.fightView !== 'grade') return u
  const me = s.initiative.find((e) => e.name === who && sideOf(u, e) === 'herois')
  if (!me || !heroTurn(u, s, me.id)) return u
  const { from } = stepsLeft(u, s, me.id)
  return from && from.x === x && from.y === y ? stepBack(u, s.id, me.id) : movePiece(u, s.id, me.id, x, y, true)
}

/** O retrato de quem luta: o da ficha de jogo, o do Mundo ou o da criatura de onde o inimigo veio. */
export function faceOf(u: Universe, e: Entry): string | null {
  const sheet = e.sheetId ? byId(u, 'sheets', e.sheetId) : undefined
  const entityId = sheet ? sheet.entityId : e.monsterId ? byId(u, 'monsters', e.monsterId)?.entityId : null
  return sheet?.image ?? (entityId ? byId(u, 'entities', entityId)?.image : null) ?? null
}
