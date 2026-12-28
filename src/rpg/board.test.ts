import { describe, expect, it } from 'vitest'
import type { Universe } from '../model/schema'
import { byId, createUniverse, draftEntity, draftGroup, insert, patch } from '../model/universe'
import { addMonsters, draftMonster } from './bestiary'
import { applySaved, benchFor, boardForBeat, boardOf, chooseBoard, editBoard, editSaved, fieldOf, hideAll, hideCell, inTheDark, movePiece, paintThing, piecesOf, playerStep, removeBoard, resetBoard, resizeBoard, saveBoard, setFightView, stepBack, stepsLeft, stylePiece } from './board'
import { cellOf, distanceLabel, type Field, gap, reachable, reachOf } from './grid'
import { currentId, defineTurns, endFight, passTo, startFight } from './fight'
import { beginSession } from './sessionLife'
import { draftSheet } from './sheets'
import { addBeat, editBeat, playBeat } from './stage'
import { makeSystem } from './systems'

const empty = (pieces: Field['pieces'], things: Field['things'] = [], diagonal = true): Field => ({ w: 7, h: 8, things, pieces, diagonal })
const wall = (x: number, y: number) => ({ x, y, kind: 'parede' as const, block: true })
const bush = (x: number, y: number) => ({ x, y, kind: 'agua' as const, block: false })

function fight(foes = 3) {
  let u: Universe = createUniverse('Ostria')
  let system, g, wolf, id
  ;[u, system] = insert(u, 'systems', makeSystem('d20-5e'))
  ;[u, g] = insert(u, 'groups', { ...draftGroup('Mesa', system.id), fightView: 'grade', initiativeMode: 'pipoca' })
  ;[u] = insert(u, 'sheets', draftSheet('Brisa', system, { groupId: g.id, player: 'Ana' }))
  ;[u] = insert(u, 'sheets', draftSheet('Taren', system, { groupId: g.id, player: 'Bruno' }))
  ;[u, wolf] = insert(u, 'monsters', draftMonster('Lobo'))
  ;[u, id] = beginSession(u, g.id, null)
  u = startFight(u, id, system)
  u = addMonsters(u, id, wolf.id, foes, system)
  const brisa = byId(u, 'sessions', id)!.initiative.find((e) => e.name === 'Brisa')!.id
  u = defineTurns(u, id, new Date(), brisa)
  const s = () => byId(u, 'sessions', id)!
  return { u, g, id, brisa, wolf, system, s }
}
const at = (u: Universe, id: string, entry: string) => {
  const p = fieldOf(u, byId(u, 'sessions', id)!).pieces.find((x) => x.id === entry)!
  return [p.x, p.y]
}
import { savedFor } from './savedBoards'

describe('conta de grade', () => {
  it('distância: ao lado é 1, a diagonal conta como a mesa quiser, e a peça grande mede da borda', () => {
    const a = { x: 1, y: 1, size: 1 }
    expect(gap(a, { x: 2, y: 2, size: 1 }, true)).toBe(1)
    expect(gap(a, { x: 2, y: 2, size: 1 }, false)).toBe(2)
    expect(gap(a, { x: 3, y: 1, size: 2 }, true)).toBe(2)
    expect(gap({ x: 2, y: 2, size: 2 }, { x: 4, y: 3, size: 1 }, true)).toBe(1)
  })

  it('anda em volta do que fecha a passagem, paga o dobro onde atrapalha e não pisa em ninguém', () => {
    const f = empty([{ id: 'a', x: 0, y: 0, size: 1 }, { id: 'b', x: 0, y: 1, size: 1 }], [wall(1, 0), bush(1, 1)])
    const r = reachable(f, 'a', 3)
    expect(r.has(cellOf(f, 1, 0))).toBe(false)
    expect(r.has(cellOf(f, 0, 1))).toBe(false)
    expect(r.get(cellOf(f, 1, 1))).toBe(2)
    expect(r.get(cellOf(f, 2, 2))).toBe(3)
    expect(r.has(cellOf(f, 3, 3))).toBe(false)
  })

  it('a peça grande não passa num vão estreito; sem limite, vai a qualquer lugar em que caiba', () => {
    const gate = Array.from({ length: 7 }, (_, x) => x).filter((x) => x !== 3).map((x) => wall(x, 3))
    const small = empty([{ id: 'a', x: 3, y: 1, size: 1 }], gate)
    const big = empty([{ id: 'a', x: 3, y: 1, size: 2 }], gate)
    expect(reachable(small, 'a', 9).has(cellOf(small, 3, 5))).toBe(true)
    expect([...reachable(big, 'a', 30).keys()].every((c) => c < cellOf(big, 0, 2))).toBe(true)
    expect(reachable(big, 'a', 0, true).has(cellOf(big, 3, 5))).toBe(true)
    expect(reachable(big, 'a', 0, true).has(cellOf(big, 6, 5))).toBe(false)
  })

  it('sem diagonal, só anda em cruz; a distância sai na medida da mesa', () => {
    const f = empty([{ id: 'a', x: 3, y: 3, size: 1 }], [], false)
    expect(reachable(f, 'a', 1).size).toBe(4)
    expect(distanceLabel(3, { step: 1.5, unit: 'm' })).toBe('4,5 m')
  })

  it('o alcance vem da ficha ou do nome do ataque', () => {
    expect(reachOf({ name: 'Arco curto' })).toBe(12)
    expect(reachOf({ name: 'Espada longa' })).toBe(1)
    expect(reachOf({ name: 'Marco de pedra' })).toBe(1)
    expect(reachOf({ name: 'Lança', reach: 2 })).toBe(2)
  })
})

describe('o tabuleiro da luta', () => {
  it('sem montar nada: heróis embaixo, inimigos em cima, cada um no seu quadrado', () => {
    const { u, id, s } = fight(6)
    const { pieces, h } = fieldOf(u, byId(u, 'sessions', id)!)
    expect(s().board).toBeUndefined()
    expect(new Set(pieces.map((p) => `${p.x},${p.y}`)).size).toBe(8)
    expect(pieces.filter((p) => p.hero).every((p) => p.y === h - 1)).toBe(true)
    expect(pieces.filter((p) => !p.hero).every((p) => p.y <= 1)).toBe(true)
  })

  it('cabe a luta grande', () => {
    const { u, id } = fight(20)
    const f = fieldOf(addMonsters(u, id, u.monsters[0].id, 20, undefined), byId(addMonsters(u, id, u.monsters[0].id, 20, undefined), 'sessions', id)!)
    expect(new Set(f.pieces.map((p) => `${p.x},${p.y}`)).size).toBe(f.pieces.length)
  })

  it('o chão combina com a cena, e a luta seguinte na mesma cena reaproveita o terreno', () => {
    let { u, id, system } = fight()
    u = endFight(u, id)
    u = addBeat(u, id, 'A caverna do urso')
    u = playBeat(u, id, byId(u, 'sessions', id)!.beats[0].id)
    u = startFight(u, id, system)
    expect(boardOf(u, byId(u, 'sessions', id)!).floor).toBe('caverna')
    u = paintThing(u, id, 3, 4, 'fogo')
    u = startFight(endFight(u, id), id, system)
    expect(byId(u, 'sessions', id)!.board!.things).toContainEqual({ x: 3, y: 4, kind: 'fogo', block: false })
    u = endFight(u, id)
    u = addBeat(u, id, 'O convés do navio')
    u = playBeat(u, id, byId(u, 'sessions', id)!.beats[1].id)
    expect(byId(startFight(u, id, system), 'sessions', id)!.board).toBeUndefined()
  })

  it('na vez, anda até onde alcança, gasta os passos e pode voltar; na rodada seguinte anda de novo', () => {
    let { u, id, brisa } = fight()
    u = resizeBoard(u, id, 7, 14)
    const start = at(u, id, brisa)
    expect(movePiece(u, id, brisa, start[0], 13, true)).toBe(u)
    u = movePiece(u, id, brisa, start[0], start[1] - 4, true)
    expect(at(u, id, brisa)).toEqual([start[0], start[1] - 4])
    expect(stepsLeft(u, byId(u, 'sessions', id)!, brisa).left).toBe(2)
    expect(at(stepBack(u, id, brisa), id, brisa)).toEqual(start)
    u = patch(u, 'sessions', id, { round: 2 })
    expect(stepsLeft(u, byId(u, 'sessions', id)!, brisa)).toEqual({ move: 6, left: 6, from: null })
  })

  it('mexer numa peça não desloca as outras, nem quando chega mais gente', () => {
    let { u, id, brisa } = fight()
    const others = () => fieldOf(u, byId(u, 'sessions', id)!).pieces.filter((p) => p.id !== brisa).slice(0, 4).map((p) => [p.id, p.x, p.y])
    const was = others()
    u = movePiece(u, id, brisa, 6, 6)
    u = addMonsters(u, id, u.monsters[0].id, 2, undefined)
    expect(others()).toEqual(was)
  })

  it('obstáculo que fecha não cai em cima de ninguém; diminuir o tabuleiro traz todos para dentro', () => {
    let { u, id, brisa } = fight()
    const [x, y] = at(u, id, brisa)
    expect(paintThing(u, id, x, y, 'parede')).toBe(u)
    u = paintThing(u, id, x, y, 'agua')
    u = resizeBoard(u, id, 5, 5)
    const f = fieldOf(u, byId(u, 'sessions', id)!)
    expect([f.w, f.h]).toEqual([5, 5])
    expect(f.things.every((t) => t.x < 5 && t.y < 5)).toBe(true)
    expect(f.pieces.every((p) => p.x < 5 && p.y < 5)).toBe(true)
    expect(new Set(f.pieces.map((p) => cellOf(f, p.x, p.y))).size).toBe(f.pieces.length)
  })

  it('a cara vale para todos iguais, e quem cresce não fica por cima dos outros', () => {
    let { u, id, s } = fight()
    const wolf = s().initiative.find((e) => e.name === 'Lobo 1')!
    u = editBoard(u, id, {})
    u = stylePiece(u, id, wolf.id, { size: 2, color: '#884422' })
    const f = fieldOf(u, byId(u, 'sessions', id)!)
    const wolves = f.pieces.filter((p) => !p.hero)
    expect(wolves.every((p) => p.size === 2 && p.color === '#884422')).toBe(true)
    for (const a of f.pieces) for (const b of f.pieces) if (a !== b) expect(gap(a, b, true)).toBeGreaterThan(0)
  })
})

describe('o jogador e a própria peça', () => {
  it('só na vez dele, só a dele, e só até onde alcança', () => {
    const { u, g, id, brisa } = fight()
    const [x, y] = at(u, id, brisa)
    expect(playerStep(u, g.id, 'Taren', 0, 5)).toBe(u)
    expect(playerStep(u, g.id, 'Lobo 1', 0, 5)).toBe(u)
    expect(playerStep(u, g.id, 'Brisa', x, 0)).toBe(u)
    const moved = playerStep(u, g.id, 'Brisa', x, y - 2)
    expect(at(moved, id, brisa)).toEqual([x, y - 2])
    expect(at(playerStep(moved, g.id, 'Brisa', x, y), id, brisa)).toEqual([x, y])
    const passed = passTo(moved, id, byId(u, 'sessions', id)!.initiative.find((e) => e.name === 'Taren')!.id)
    expect(playerStep(passed, g.id, 'Brisa', x, y - 3)).toBe(passed)
    expect(playerStep(patch(u, 'groups', g.id, { fightView: 'rostos' }), g.id, 'Brisa', x, y - 2).sessions[0].board).toBeUndefined()
    expect(currentId(byId(u, 'sessions', id)!)).toBe(brisa)
  })
})

describe('os inimigos da cena', () => {
  it('entram na primeira luta da cena, e não voltam na segunda', () => {
    let { u, id, system, wolf } = fight()
    u = endFight(u, id)
    u = addBeat(u, id, 'Lobos na estrada')
    const beat = byId(u, 'sessions', id)!.beats[0].id
    u = editBeat(u, id, beat, { foes: [{ monsterId: wolf.id, count: 4 }] })
    u = startFight(playBeat(u, id, beat), id, system)
    const wolves = () => byId(u, 'sessions', id)!.initiative.filter((e) => e.monsterId === wolf.id).length
    expect(wolves()).toBe(4)
    // Cancelada antes dos turnos, ainda vale.
    u = startFight(endFight(u, id), id, system)
    expect(wolves()).toBe(4)
    u = defineTurns(u, id, new Date(), byId(u, 'sessions', id)!.initiative[0].id)
    u = startFight(endFight(u, id), id, system)
    expect(wolves()).toBe(0)
  })

  it('trocar de cena no meio da luta não muda o terreno nem marca a cena errada como lutada', () => {
    let u = createUniverse('Ostria')
    let system, g, wolf, id
    ;[u, system] = insert(u, 'systems', makeSystem('d20-5e'))
    ;[u, g] = insert(u, 'groups', { ...draftGroup('Mesa', system.id), fightView: 'grade', initiativeMode: 'pipoca' })
    ;[u] = insert(u, 'sheets', draftSheet('Brisa', system, { groupId: g.id }))
    ;[u, wolf] = insert(u, 'monsters', draftMonster('Lobo'))
    ;[u, id] = beginSession(u, g.id, null)
    u = addBeat(addBeat(u, id, 'Neve na serra'), id, 'O castelo')
    const s = () => byId(u, 'sessions', id)!
    const [a, b] = s().beats.slice(-2)
    u = editBeat(u, id, b.id, { foes: [{ monsterId: wolf.id, count: 3 }] })
    u = startFight(playBeat(u, id, a.id), id, system)
    u = defineTurns(u, id, new Date(), s().initiative[0].id)
    const chao = boardOf(u, s()).floor
    u = playBeat(u, id, b.id)
    expect(boardOf(u, s()).floor).toBe(chao)
    u = endFight(u, id)
    expect(s().beats.find((x) => x.id === a.id)?.fought).toBe(true)
    expect(s().beats.find((x) => x.id === b.id)?.fought).toBeFalsy()
    // Montar antes da luta vale para a cena de agora, e a luta dela começa com o que se montou.
    u = editBoard(u, id, { floor: 'agua' })
    u = startFight(u, id, system)
    expect(boardOf(u, s()).floor).toBe('agua')
    expect(s().initiative.filter((e) => e.monsterId)).toHaveLength(3)
  })

  it('um combate que não começou por "Luta!" não gasta os inimigos da cena', () => {
    let { u, id } = fight(0)
    u = patch(u, 'sessions', id, { fight: '', fightBeatId: undefined })
    const beats = byId(u, 'sessions', id)!.beats
    expect(byId(endFight(u, id), 'sessions', id)!.beats.map((b) => Boolean(b.fought))).toEqual(beats.map(() => false))
  })

  it('passo para fora do tabuleiro não vale', () => {
    const { u, id, brisa } = fight()
    for (const [x, y] of [[-1, 3], [7, 3], [8, 4], [2, 7], [2, -1]]) for (const spend of [true, false]) expect(movePiece(u, id, brisa, x, y, spend)).toBe(u)
  })

  it('quem não coube ganha um lugar quando o tabuleiro cresce', () => {
    let { u, id } = fight(3)
    const lobo = byId(u, 'sessions', id)!.initiative.find((e) => e.monsterId)!.id
    u = stylePiece(resizeBoard(u, id, 7, 7), id, lobo, { size: 4 })
    const pieces = () => fieldOf(u, byId(u, 'sessions', id)!).pieces
    expect(pieces().some((p) => p.lost)).toBe(true)
    u = resizeBoard(u, id, 20, 20)
    expect(pieces().some((p) => p.lost)).toBe(false)
    const lobos = pieces().filter((p) => p.size === 4)
    expect(new Set(lobos.map((p) => `${p.x},${p.y}`)).size).toBe(3)
  })

  it('o escuro: o jogador não passa por ele, e crescer o tabuleiro não mostra nada sem querer', () => {
    let { u, id, brisa } = fight()
    const s = () => byId(u, 'sessions', id)!
    const [x, y] = at(u, id, brisa)
    u = hideAll(u, id, true)
    expect(boardOf(u, s()).dark!.some((d) => d.x === x && d.y === y)).toBe(false)
    expect(fieldOf(u, s()).pieces.filter((p) => inTheDark(boardOf(u, s()), p))).toHaveLength(3)
    expect(playerStep(u, s().groupId!, 'Brisa', x, y - 1)).toBe(u)
    u = hideCell(u, id, x, y - 1, false)
    expect(at(playerStep(u, s().groupId!, 'Brisa', x, y - 1), id, brisa)).toEqual([x, y - 1])
    // O mestre leva quem quiser para o escuro.
    expect(at(movePiece(u, id, brisa, x, y - 2, true), id, brisa)).toEqual([x, y - 2])
    const before = boardOf(u, s()).dark!.length
    u = resizeBoard(u, id, 9, 9)
    expect(boardOf(u, s()).dark!.length).toBe(before + 9 * 9 - 7 * 7)
    u = hideAll(u, id, false)
    expect(boardOf(u, s()).dark).toEqual([])
  })

  it('guardar, usar de novo, e a cena que começa no tabuleiro escolhido ou no do lugar dela', () => {
    let { u, id, brisa } = fight()
    const s = () => byId(u, 'sessions', id)!
    u = saveBoard(editBoard(u, id, { floor: 'madeira' }), id, 'Taverna')
    u = saveBoard(editBoard(u, id, { floor: 'pedra' }), id, 'taverna ')
    expect(u.boards.map((b) => [b.name, b.floor])).toEqual([['Taverna', 'pedra']])
    const lugar = at(u, id, brisa)
    u = applySaved(editBoard(u, id, { floor: 'agua' }), id, u.boards[0].id)
    expect(boardOf(u, s()).floor).toBe('pedra')
    expect(at(u, id, brisa)).toEqual(lugar)

    u = addBeat(endFight(u, id), id, 'Briga na Taverna do Porto')
    let place
    ;[u, place] = insert(u, 'entities', { ...draftEntity('lugar', 'Taverna do Porto') })
    const beat = () => s().beats.at(-1)!
    expect(savedFor(u, beat())).toBeUndefined()
    u = patch(u, 'boards', u.boards[0].id, { placeId: place.id })
    expect(savedFor(u, beat())?.name).toBe('Taverna')
    expect(savedFor(u, { ...beat(), title: 'Tavernas do portão' })).toBeUndefined()

    // Um montado para a cena, no preparo, vale mais que o do lugar; montar nele não mexe em nenhuma sessão.
    let made
    ;[u, made] = boardForBeat(u, id, beat().id)
    u = editSaved(u, made!, s(), (v, bench) => paintThing(editBoard(v, bench, { floor: 'neve', things: [] }), bench, 3, 3, 'fogo'))
    expect(u.sessions.map((x) => x.id)).toEqual([id])
    expect(byId(u, 'boards', made)).toMatchObject({ floor: 'neve', things: [{ x: 3, y: 3, kind: 'fogo' }] })
    expect(benchFor(u, made!, s())?.session.initiative).toEqual([])
    u = startFight(playBeat(u, id, beat().id), id, undefined)
    expect(boardOf(u, s()).floor).toBe('neve')
    u = removeBoard(endFight(u, id), made!)
    expect(beat().boardId).toBeUndefined()
    // O terreno da última luta desta cena continua, até o mestre escolher de novo.
    expect(boardOf(u, s()).floor).toBe('neve')
    u = chooseBoard(u, id, beat().id, undefined)
    expect(boardOf(u, s()).floor).toBe('pedra')
  })

  it('mudar o tamanho não mostra o que estava escondido', () => {
    let { u, id } = fight()
    const s = () => byId(u, 'sessions', id)!
    const foes = () => piecesOf(u, s()).filter((p) => !p.hero && !p.lost)
    // Só os inimigos no escuro: ao encolher, quem muda de lugar continua escondido.
    for (const p of foes()) u = hideCell(u, id, p.x, p.y, true)
    u = resizeBoard(u, id, 4, 4)
    expect(foes().every((p) => inTheDark(boardOf(u, s()), p))).toBe(true)
    // Com uma imagem, o recorte muda: tudo volta para o escuro, menos os heróis.
    u = hideCell(hideAll(editBoard(resizeBoard(u, id, 7, 7), id, { image: 'img:mapa' }), id, false), id, 6, 0, true)
    u = resizeBoard(resizeBoard(u, id, 6, 7), id, 7, 7)
    expect(boardOf(u, s()).dark!.length).toBeGreaterThanOrEqual(7 * 7 - piecesOf(u, s()).filter((p) => p.hero).length)
  })

  it('a luta fica com a sua cópia: apagar o guardado ou trocar de vista não mostra nada', () => {
    let { u, id } = fight()
    const s = () => byId(u, 'sessions', id)!
    u = saveBoard(hideAll(u, id, true), id, 'Covil')
    const covil = u.boards[0].id
    u = addBeat(endFight(u, id), id, 'No covil')
    const beat = s().beats.at(-1)!
    u = chooseBoard(u, id, beat.id, covil)
    u = patch(u, 'groups', s().groupId!, { fightView: 'grade' })
    u = startFight(playBeat(u, id, beat.id), id, undefined)
    expect(s().board?.dark?.length).toBeGreaterThan(0)
    u = removeBoard(u, covil)
    expect(boardOf(u, s()).dark?.length).toBeGreaterThan(0)
    // A grade aberta no meio da luta também se prende a ela.
    u = setFightView(patch(u, 'sessions', id, { board: undefined }), s().groupId!, 'grade')
    expect(s().board).toBeDefined()
    expect(byId(resetBoard(u, id), 'sessions', id)!.board).toBeDefined()
    expect(byId(resetBoard(endFight(u, id), id), 'sessions', id)!.board).toBeUndefined()
  })

  it('montar o guardado de uma cena vale para a próxima luta dela, e o lugar de nome mais certo ganha', () => {
    let { u, id } = fight()
    const s = () => byId(u, 'sessions', id)!
    u = addBeat(endFight(u, id), id, 'Briga na Taverna do Porto')
    const beat = s().beats.at(-1)!
    for (const name of ['Taverna', 'Taverna do Porto']) {
      let place
      ;[u, place] = insert(u, 'entities', draftEntity('lugar', name))
      u = saveBoard(u, id, `Mapa: ${name}`)
      u = patch(u, 'boards', u.boards.at(-1)!.id, { placeId: place.id })
    }
    expect(savedFor(u, beat)?.name).toBe('Mapa: Taverna do Porto')
    u = patch(u, 'groups', s().groupId!, { fightView: 'grade' })
    u = endFight(startFight(playBeat(u, id, beat.id), id, undefined), id)
    expect(s().board?.beatId).toBe(beat.id)
    u = editSaved(u, savedFor(u, beat)!.id, s(), (v, bench) => editBoard(v, bench, { floor: 'neve' }))
    expect(boardOf(startFight(u, id, undefined), byId(startFight(u, id, undefined), 'sessions', id)!).floor).toBe('neve')
  })
})
