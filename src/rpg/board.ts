import { fold } from '../logic/text'
import type { FIGHT_VIEWS, Group, Scenery, Session, Universe } from '../model/schema'
import { byId, insert, patch, remove } from '../model/universe'
import { baseName } from './bestiary'
import { isDown } from './combat'
import { currentId, fightPhase, sideOf, sideTurn } from './fight'
import { BLOCKS, cellOf, type Field, fits, type Floor, overlaps, type Piece, reachable, type Spot, type ThingKind, walls } from './grid'
import { beatScenery } from './scenery'
import { copyFor, savedFor, terrainOf } from './savedBoards'
import { currentBeat, editBeat } from './stage'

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
  const saved = beat && savedFor(u, beat)
  if (saved) return copyFor(saved, beat.id)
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

/** Com algo escondido, os quadrados novos também nascem escondidos: crescer não pode mostrar um pedaço do mapa sem querer. */
function darkAfter(b: Board, w: number, h: number): Spot[] {
  if (!b.dark?.length) return []
  const kept = b.dark.filter((d) => d.x < w && d.y < h)
  const fresh = Array.from({ length: w * h }, (_, i) => ({ x: i % w, y: Math.floor(i / w) })).filter((c) => c.x >= b.w || c.y >= b.h)
  return [...kept, ...fresh]
}

/** Esconde (ou mostra) um quadrado dos jogadores. */
export function hideCell(u: Universe, sessionId: string, x: number, y: number, hide: boolean): Universe {
  const s = byId(u, 'sessions', sessionId)
  if (!s) return u
  const b = boardOf(u, s)
  const was = (b.dark ?? []).some((d) => d.x === x && d.y === y)
  if (x < 0 || y < 0 || x >= b.w || y >= b.h || was === hide) return u
  return editBoard(u, s.id, (n) => ({ dark: hide ? [...(n.dark ?? []), { x, y }] : n.dark!.filter((d) => d.x !== x || d.y !== y) }))
}

/** Esconde tudo, menos onde os heróis estão; ou mostra tudo. */
export function hideAll(u: Universe, sessionId: string, hide: boolean): Universe {
  const s = byId(u, 'sessions', sessionId)
  if (!s) return u
  const heroes = piecesOf(u, s).filter((p) => p.hero && !p.lost)
  return editBoard(u, s.id, (b) => ({
    dark: hide ? Array.from({ length: b.w * b.h }, (_, i) => ({ x: i % b.w, y: Math.floor(i / b.w) })).filter((c) => !heroes.some((p) => overlaps(p, { ...c, size: 1 }))) : [],
  }))
}

/** O inimigo que os jogadores não veem: a peça inteira está no escuro. */
export function inTheDark(board: Pick<Board, 'dark'>, p: Pick<FightPiece, 'x' | 'y' | 'size' | 'hero'>): boolean {
  if (p.hero || !board.dark?.length) return false
  let seen = p.size * p.size
  for (const d of board.dark) if (overlaps(p, { ...d, size: 1 })) seen--
  return seen <= 0
}

/**
 * Muda o tamanho. O que fica para fora sai; a peça que não cabe mais ganha outro lugar. Nada escondido aparece por isso:
 * com uma imagem no chão, o recorte dela muda com o tamanho, e aí tudo volta para o escuro.
 */
export function resizeBoard(u: Universe, sessionId: string, w: number, h: number): Universe {
  const clamp = (n: number) => Math.max(MIN_SIDE, Math.min(MAX_SIDE, Math.round(n)))
  const [cw, ch] = [clamp(w), clamp(h)]
  const s = byId(u, 'sessions', sessionId)
  if (!s) return u
  const was = boardOf(u, s)
  if (was.w === cw && was.h === ch) return u
  const before = piecesOf(u, s)
  const inside = new Set(before.filter((p) => !p.lost && p.x + p.size <= cw && p.y + p.size <= ch).map((p) => p.id))
  const next = editBoard(u, s.id, (b) => ({ w: cw, h: ch, things: b.things.filter((t) => t.x < cw && t.y < ch), dark: darkAfter(b, cw, ch), at: Object.fromEntries(Object.entries(b.at).filter(([id]) => inside.has(id))) }))
  if (!was.dark?.length) return next
  if (was.image) return hideAll(next, s.id, true)
  // Quem estava no escuro e mudou de lugar leva o escuro junto.
  const hidden = new Set(before.filter((p) => inTheDark(was, p)).map((p) => p.id))
  return piecesOf(next, byId(next, 'sessions', s.id)!)
    .filter((p) => hidden.has(p.id) && !p.lost)
    .reduce((v, p) => Array.from({ length: p.size * p.size }).reduce<Universe>((z, _, i) => hideCell(z, s.id, p.x + (i % p.size), p.y + Math.floor(i / p.size), true), v), next)
}

/** Trocar entre rostos e grade. Ao abrir a grade no meio da luta, o tabuleiro dela já fica preso à luta. */
export function setFightView(u: Universe, groupId: string, view: FightView): Universe {
  const next = patch(u, 'groups', groupId, { fightView: view })
  if (view !== 'grade') return next
  return next.sessions.filter((s) => s.groupId === groupId && s.status === 'em-andamento' && fightPhase(s) !== 'fora').reduce((v, s) => editBoard(v, s.id, () => ({})), next)
}

/** Desfaz o que foi montado e volta ao tabuleiro da cena. */
export function resetBoard(u: Universe, sessionId: string): Universe {
  const next = patch(u, 'sessions', sessionId, { board: undefined })
  const s = byId(next, 'sessions', sessionId)
  return s && fightPhase(s) !== 'fora' ? editBoard(next, sessionId, () => ({})) : next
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
  if (from && from.x === x && from.y === y) return stepBack(u, s.id, me.id)
  // O que o jogador não vê também não se atravessa: só o mestre leva alguém para o escuro.
  const { left } = stepsLeft(u, s, me.id)
  const f = fieldOf(u, s)
  if (!reachable({ ...f, things: [...f.things, ...walls(boardOf(u, s).dark)] }, me.id, left, gridOf(byId(u, 'groups', groupId)).free).has(cellOf(f, x, y))) return u
  return movePiece(u, s.id, me.id, x, y, true)
}

/** O retrato de quem luta: o da ficha de jogo, o do Mundo ou o da criatura de onde o inimigo veio. */
export function faceOf(u: Universe, e: Entry): string | null {
  const sheet = e.sheetId ? byId(u, 'sheets', e.sheetId) : undefined
  const entityId = sheet ? sheet.entityId : e.monsterId ? byId(u, 'monsters', e.monsterId)?.entityId : null
  return sheet?.image ?? (entityId ? byId(u, 'entities', entityId)?.image : null) ?? null
}

// ─── Os guardados ─────────────────────────────────────────────────────

/** Guarda o terreno da luta de agora. Com o nome de um que já existe, atualiza esse. */
export function saveBoard(u: Universe, sessionId: string, name: string): Universe {
  const s = byId(u, 'sessions', sessionId)
  const clean = name.trim().slice(0, 80)
  if (!s || !clean) return u
  const terrain = terrainOf(boardOf(u, s))
  const same = u.boards.find((b) => fold(b.name) === fold(clean))
  return same ? patch(u, 'boards', same.id, terrain) : insert(u, 'boards', { name: clean, ...terrain, placeId: null })[0]
}

/** Troca o terreno da luta de agora por um guardado. Cada um fica onde está, se ainda couber. */
export function applySaved(u: Universe, sessionId: string, boardId: string): Universe {
  const saved = byId(u, 'boards', boardId)
  const s = byId(u, 'sessions', sessionId)
  if (!saved || !s) return u
  const next = editBoard(u, sessionId, terrainOf(saved))
  const f = fieldOf(next, byId(next, 'sessions', sessionId)!)
  const stuck = new Set(f.pieces.filter((p) => !fits(f, p.id, p.size, p.x, p.y)).map((p) => p.id))
  return stuck.size ? patch(next, 'sessions', sessionId, { board: { ...byId(next, 'sessions', sessionId)!.board!, at: Object.fromEntries(Object.entries(byId(next, 'sessions', sessionId)!.board!.at).filter(([id]) => !stuck.has(id))) } }) : next
}

/** A cena passa a usar este tabuleiro (sem ele, volta o automático). O que estava montado para ela dá lugar a ele. */
export function chooseBoard(u: Universe, sessionId: string, beatId: string, boardId: string | undefined): Universe {
  const next = editBeat(u, sessionId, beatId, { boardId })
  const s = byId(next, 'sessions', sessionId)
  return s?.board?.beatId === beatId && fightPhase(s) === 'fora' ? patch(next, 'sessions', sessionId, { board: undefined }) : next
}

/** Um tabuleiro novo para a cena, a partir do que ela já teria. */
export function boardForBeat(u: Universe, sessionId: string, beatId: string): [Universe, string | null] {
  const s = byId(u, 'sessions', sessionId)
  const beat = s?.beats.find((b) => b.id === beatId)
  if (!s || !beat) return [u, null]
  const names = new Set(u.boards.map((b) => fold(b.name)))
  let name = beat.title
  for (let n = 2; names.has(fold(name)); n++) name = `${beat.title} ${n}`
  const [next, made] = insert(u, 'boards', { name, ...terrainOf(boardOf(u, { ...s, fight: '', initiative: [], fightBeatId: beatId })), placeId: null })
  return [chooseBoard(next, sessionId, beatId, made.id), made.id]
}

export function removeBoard(u: Universe, boardId: string): Universe {
  const next = remove(u, 'boards', boardId)
  return next.sessions.some((s) => s.beats.some((b) => b.boardId === boardId))
    ? { ...next, sessions: next.sessions.map((s) => (s.beats.some((b) => b.boardId === boardId) ? { ...s, beats: s.beats.map((b) => (b.boardId === boardId ? { ...b, boardId: undefined } : b)) } : s)) }
    : next
}

/*
 * Montar um guardado usa as mesmas regras da luta: ele vira o tabuleiro de uma sessão de faz de conta, sem ninguém,
 * que nunca é gravada.
 */
const BENCH = 'tabuleiro:guardado'
export function benchFor(u: Universe, boardId: string, like: Session): { universe: Universe; session: Session } | null {
  const saved = byId(u, 'boards', boardId)
  if (!saved) return null
  const session: Session = { ...like, id: BENCH, status: 'planejada', initiative: [], fight: '', fightBeatId: null, beatId: null, beats: [], board: { ...terrainOf(saved), beatId: null, at: {}, walk: {} } }
  return { universe: { ...u, sessions: [...u.sessions, session] }, session }
}
export function editSaved(u: Universe, boardId: string, like: Session, change: (u: Universe, sessionId: string) => Universe): Universe {
  const bench = benchFor(u, boardId, like)
  if (!bench) return u
  const done = change(bench.universe, BENCH)
  if (done === bench.universe) return u
  const board = byId(done, 'sessions', BENCH)?.board
  const back = { ...done, sessions: done.sessions.filter((s) => s.id !== BENCH) }
  if (!board) return back
  const saved = patch(back, 'boards', boardId, terrainOf(board))
  // A cópia que sobrou da última luta nesta cena dá lugar ao que o mestre acabou de montar.
  const home = byId(saved, 'sessions', like.id)
  const beat = home?.board && home.beats.find((b) => b.id === home.board!.beatId)
  return beat && fightPhase(home) === 'fora' && savedFor(saved, beat)?.id === boardId ? patch(saved, 'sessions', home.id, { board: undefined }) : saved
}
