import { unmarkReveals } from '../logic/reveals'
import { type Codex, codexFor, factSentence, playerTag } from '../logic/codex'
import { listPart } from '../logic/relations'
import { stripSecrets } from '../logic/secrets'
import { formatYear, kindPlural } from '../model/labels'
import type { GameSystem, Scenery, Session, Sheet, Universe } from '../model/schema'
import { byId, entityName } from '../model/universe'
import { mesaTheme } from '../rpg/themes'
import { conditionsOf, isDown, roundsLeft } from '../rpg/combat'
import { attendanceOf, recentNotices, sessionSummary } from '../rpg/sessionLife'
import { nightsOf } from '../rpg/story'
import { openRequests, requestTargets } from '../rpg/requests'
import { boardOf, gridOf, inTheDark, piecesOf, stepsLeft } from '../rpg/board'
import { fightPhase, sideTurn, turnQueue } from '../rpg/fight'
import { reachOf, type Floor, type Spot, type Thing } from '../rpg/grid'
import { currentBeat, sharedClocks } from '../rpg/stage'
import { faceColor } from '../ui/rosto'
import { beatScenery } from '../rpg/scenery'
import { attributeExpression, bonusLabel, damageExpression, expandFormula, skillExpression, type RollRules } from '../rpg/rolls'
import { attributeOf, costResource, critFrom, critMult, isPool } from '../rpg/sheets'
import { playerSheetsFull } from '../rpg/joinSheets'

/**
 * O Codex de uma mesa como os jogadores o veem, em dados simples e já filtrados:
 * só o que foi revelado, sem trechos secretos, sem rótulo de mentira. É isto que
 * vai para o servidor; nada do universo além disto sai do computador do mestre.
 */
export interface CodexSnapshot {
  v: 1
  universe: string
  group: string
  at: string
  party: {
    name: string
    player: string
    fields: [string, string][]
    attrs: [string, number][]
    /** A ficha toda, só para consulta (retratos antigos não têm). */
    image?: string
    /** A cor do rosto sem retrato: a mesma que o mestre vê. */
    color?: string
    pools?: [string, number, number][]
    values?: [string, number][]
    conditions?: string[]
    skills?: [string, string][]
    attacks?: { name: string; test: string; damage: string; critical: string }[]
    abilities?: { name: string; cost: string; text: string }[]
    inventory?: [string, number][]
    /** O que o jogador pode rolar pelo Codex, já com os números da ficha. */
    rolls?: CodexRoll[]
    /** Nesta sessão, o mestre conduz o personagem ou ele fica de fora (o jogador não veio). */
    away?: 'mestre' | 'fora'
  }[]
  sections: { title: string; entries: { name: string; summary: string; description: string; depth: 'nome' | 'resumo' | 'completo'; fresh?: boolean; image?: string }[] }[]
  events: { when: string; title: string; year?: number; fresh?: boolean }[]
  /** Ligações reveladas, pelo nome (opcional: retratos antigos não têm). */
  relations?: { from: string; to: string; text: string; fresh?: boolean }[]
  facts: { text: string; tag: string }[]
  clues: { text: string; mystery: string }[]
  maps: { name: string; image: string; width: number; height: number; pins: { x: number; y: number; label: string }[] }[]
  /** Tema da mesa (cores por gênero) escolhido pelo mestre; os jogadores só escolhem claro ou escuro. */
  theme?: string | null
  /** Como ler as rolagens feitas pelo Codex (sem sistema, não há rolagens). */
  rules?: RollRules
  /**
   * O que um jogador preenche para criar o próprio personagem pelo convite: os atributos e os
   * campos do sistema do grupo. `full` = o grupo já tem o máximo de personagens de jogador.
   */
  create?: { attrs: { id: string; abbr: string; name: string; def: number; min: number; max: number }[]; fields: string[]; full?: boolean }
  /** A sessão em andamento: os jogadores veem quando ela começa e quando termina. */
  session?: { number: number; title: string; startedAt: string | null } | null
  /** A última sessão que terminou: o celular pede a estrela e o desejo dela. */
  ended?: { id: string; number: number; title: string; at: string; /** Só os números da noite (retratos antigos não têm). */ minutes?: number; scenes?: number; found?: number } | null
  /** O que o mestre mostrou por último na sessão em andamento (só o que está no Codex). */
  shown?: { name: string; summary: string; image?: string } | null
  /** Os testes que o mestre pediu e ainda estão abertos (sem a dificuldade): para quem, e quem já rolou. */
  requests?: { id: string; kind: 'pericia' | 'atributo' | 'livre' | 'iniciativa'; name: string; expression: string; who: string[]; done: string[] }[]
  /** A cena que está acontecendo (o título e o clima que o mestre escreveu). */
  /** A cena de agora, com o cenário (pintado, ou a imagem do lugar que o mestre escolheu). */
  scene?: { title: string; mood: string; scenery?: Scenery; image?: string } | null
  /** Os relógios de progresso que o mestre mostra ("A guarda chega", 2 de 4). */
  clocks?: { id: string; name: string; size: number; filled: number }[]
  /** O diário da campanha: os resumos que o mestre publicou, sessão por sessão. */
  journal?: { number: number; title: string; when: string; text: string; /** Onde pararam (só um lugar que o grupo conhece), quem jogou e o que descobriram. */ place?: string; who?: string[]; found?: string[] }[]
  /** Os últimos avisos do mestre na sessão em andamento ("Um inimigo aparece!"). */
  notices?: { id: string; at: string; text: string; tone: 'aviso' | 'perigo' | 'misterio' }[]
  /** Combate em andamento: a ordem e de quem é a vez. A vida e a Defesa dos inimigos não vêm. */
  combat?: {
    round: number
    /** Clássica, por lados ou pipoca (retratos antigos não têm: clássica). */
    mode?: 'classica' | 'lados' | 'pipoca'
    /** Por lados: de que lado é a vez. */
    side?: 'herois' | 'inimigos'
    /** Na ordem da fila: quem age, quem vem, e (por lados e pipoca) quem já agiu. */
    order: { id: string; name: string; pc: boolean; current: boolean; acted?: boolean; down: boolean; conditions?: string[] }[]
    /** O tabuleiro, quando a mesa luta na grade: o terreno, onde está cada um e as regras de andar. */
    board?: {
      w: number
      h: number
      floor: Floor
      image?: string
      things: Thing[]
      /** O que o grupo ainda não vê: o quadrado vai, o que há nele não. */
      dark?: Spot[]
      /** Os heróis levam quantos quadrados ainda andam e de onde saíram nesta vez. */
      pieces: { id: string; x: number; y: number; size: number; color?: string; left?: number; from?: Spot }[]
      diagonal: boolean
      free: boolean
      step: number
      unit: string
    }
  } | null
}

/** Uma rolagem da ficha, pronta para o Codex. */
export interface CodexRoll {
  kind: 'atributo' | 'pericia' | 'ataque' | 'iniciativa'
  name: string
  expression: string
  /** Perícia treinada (aparece primeiro). */
  trained?: boolean
  /** Sistemas "abaixo de": o valor a não passar. */
  target?: number
  critFrom?: number
  /** Ataques: o dano, já com os números, e o multiplicador do crítico. */
  damage?: string
  mult?: number
  /** Ataques: até quantos quadrados alcança. */
  reach?: number
}

/** A iniciativa do personagem, já com os números da ficha ("1d20+3"). */
function initiativeOf(system: GameSystem, s: Sheet): CodexRoll[] {
  try {
    return [{ kind: 'iniciativa', name: 'Iniciativa', expression: expandFormula(system.initiativeFormula, { system, sheet: s }) }]
  } catch {
    return []
  }
}

function rollsOf(system: GameSystem, s: Sheet): CodexRoll[] {
  const below = system.resolution === 'abaixo'
  const signed = (n: number) => (n >= 0 ? `+${n}` : String(n))
  return [
    ...initiativeOf(system, s),
    ...(s.attacks ?? []).map((a): CodexRoll => ({
      kind: 'ataque',
      name: a.name || 'Ataque',
      expression: system.resolution === 'total' ? `1d20${signed(a.bonus)}` : '',
      ...(critFrom(a.critical) < 20 ? { critFrom: critFrom(a.critical) } : {}),
      damage: damageExpression(system, s, a.damage),
      mult: critMult(a.critical),
      reach: reachOf(a),
    })),
    ...system.attributes.map((a): CodexRoll => ({
      kind: 'atributo',
      name: a.name,
      expression: attributeExpression(system, s, a.id),
      ...(below ? { target: attributeOf(system, s, a.id) } : {}),
    })),
    ...system.skills.map((k): CodexRoll => ({
      kind: 'pericia',
      name: k.name,
      expression: skillExpression(system, s, k.id),
      ...((s.skills[k.id] ?? 0) !== 0 ? { trained: true } : {}),
      ...(below ? { target: s.skills[k.id] ?? 0 } : {}),
    })),
  ]
}

function liveSession(universe: Universe, groupId: string): CodexSnapshot['session'] {
  const s = universe.sessions.find((x) => x.groupId === groupId && x.status === 'em-andamento')
  return s ? { number: s.number, title: s.title, startedAt: s.startedAt } : null
}

/** A última sessão encerrada da mesa, sem nenhuma em andamento. */
function endedSession(universe: Universe, groupId: string): CodexSnapshot['ended'] {
  const ours = universe.sessions.filter((x) => x.groupId === groupId)
  if (ours.some((x) => x.status === 'em-andamento')) return null
  const s = ours.filter((x) => x.status === 'encerrada' && x.endedAt).sort((a, b) => b.endedAt!.localeCompare(a.endedAt!))[0]
  if (!s) return null
  const { minutes, scenes, revelations } = sessionSummary(universe, s)
  return { id: s.id, number: s.number, title: s.title, at: s.endedAt!, ...(minutes !== null ? { minutes } : {}), scenes, found: revelations }
}

/** A ficha revelada por último nesta sessão, com o que o grupo pode ver dela (o mesmo filtro do Codex). */
function lastShown(universe: Universe, codex: Codex, sessionId: string | undefined): CodexSnapshot['shown'] {
  if (!sessionId) return null
  const last = universe.revelations
    .filter((r) => r.sessionId === sessionId && r.target === 'entidade')
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
  const entry = last && codex.entries.find((e) => e.entity.id === last.targetId)
  if (!entry) return null
  const known = entry.depth !== 'nome'
  return { name: entry.entity.name, summary: known ? unmarkReveals(stripSecrets(entry.entity.summary)) : '', ...(known && entry.entity.image ? { image: entry.entity.image } : {}) }
}

/** O tabuleiro como os jogadores o veem. O nome e o lado de cada peça vêm da fila de turnos. */
function boardFor(u: Universe, s: Session): NonNullable<CodexSnapshot['combat']>['board'] {
  const board = boardOf(u, s)
  const { step, unit, diagonal, free } = gridOf(s.groupId ? byId(u, 'groups', s.groupId) : undefined)
  return {
    w: board.w,
    h: board.h,
    floor: board.floor,
    ...(board.image ? { image: board.image } : {}),
    things: board.dark?.length ? board.things.filter((t) => !board.dark!.some((d) => d.x === t.x && d.y === t.y)) : board.things,
    ...(board.dark?.length ? { dark: board.dark } : {}),
    pieces: piecesOf(u, s, board).filter((p) => !inTheDark(board, p)).map((p) => {
      const { left, from } = stepsLeft(u, s, p.id)
      // A mesma cor que o mestre vê.
      const sheet = p.hero ? byId(u, 'sheets', p.entry.sheetId) : undefined
      const color = p.color ?? (sheet ? faceColor(sheet.entityId ?? sheet.id, 'personagem') : undefined)
      return { id: p.id, x: p.x, y: p.y, size: p.size, ...(color ? { color } : {}), ...(p.hero ? { left, ...(from ? { from } : {}) } : {}) }
    }),
    diagonal,
    free,
    step,
    unit,
  }
}

/** O combate da sessão em andamento da mesa, como os jogadores podem ver. */
function combatOf(universe: Universe, groupId: string): CodexSnapshot['combat'] {
  const session = universe.sessions.find((x) => x.groupId === groupId && x.status === 'em-andamento')
  // Enquanto todos rolam a iniciativa, ainda não há ordem nem vez.
  if (!session || fightPhase(session) !== 'turnos') return null
  const turn = session.fightMode === 'lados' ? sideTurn(universe, session) : null
  const onGrid = byId(universe, 'groups', groupId)?.fightView === 'grade'
  // Quem está no escuro não aparece na fila com o nome, nem quantos são: vira um só "alguém", para a vez e a pipoca andarem.
  // Vale também se o mestre passar para os rostos no meio da luta: trocar de vista não pode contar quem estava lá.
  const board = onGrid || session.board?.dark?.length ? boardOf(universe, session) : null
  const dark = new Set(board?.dark?.length ? piecesOf(universe, session, board).filter((p) => inTheDark(board, p)).map((p) => p.id) : [])
  const queue = turnQueue(universe, session)
  const someone = [...queue].filter((q) => dark.has(q.entry.id) && !isDown(universe, q.entry)).sort((a, b) => Number(b.state === 'agora') - Number(a.state === 'agora') || Number(a.state === 'agiu') - Number(b.state === 'agiu'))[0]?.entry.id
  return {
    round: session.round,
    mode: session.fightMode,
    ...(onGrid ? { board: boardFor(universe, session) } : {}),
    ...(turn ? { side: turn.side } : {}),
    order: queue.filter((q) => !dark.has(q.entry.id) || q.entry.id === someone).map(({ entry: e, state, side }) => {
      if (dark.has(e.id)) return { id: e.id, name: 'Alguém escondido', pc: false, current: state === 'agora', ...(state === 'agiu' ? { acted: true } : {}), down: false }
      const conditions = conditionsOf(universe, e).map((c) => {
        const left = roundsLeft(session, e.id, c)
        return left === null ? c : `${c} (${left})`
      })
      return { id: e.id, name: e.name, pc: side === 'herois', current: state === 'agora', ...(state === 'agiu' ? { acted: true } : {}), down: isDown(universe, e), ...(conditions.length ? { conditions } : {}) }
    }),
  }
}

/** O diário: os resumos publicados, cada um com o que o grupo já sabe daquela noite. */
function journalOf(universe: Universe, groupId: string, codex: Codex, untilSession?: number): CodexSnapshot['journal'] {
  const shared = universe.sessions.filter((s) => s.groupId === groupId && s.recapShared && s.recap.trim() && (untilSession === undefined || s.number <= untilSession))
  if (!shared.length) return []
  const nights = new Map(nightsOf(universe, groupId, codex).map((n) => [n.session.id, n]))
  return shared
    .sort((a, b) => a.number - b.number)
    .map((s) => {
      // Uma sessão ainda aberta pode ter o resumo publicado: vai só o texto.
      const n = nights.get(s.id)
      return {
        number: s.number,
        title: s.title,
        when: s.playedOn,
        text: s.recap.trim(),
        ...(n?.place?.known ? { place: n.place.name } : {}),
        ...(n?.who.length ? { who: n.who } : {}),
        ...(n?.found.length ? { found: n.found } : {}),
      }
    })
}

export function codexSnapshot(universe: Universe, groupId: string, untilSession?: number): CodexSnapshot {
  const codex = codexFor(universe, groupId, untilSession)
  const group = byId(universe, 'groups', groupId)
  const system = group?.systemId ? universe.systems.find((x) => x.id === group.systemId) : undefined
  const suffix = universe.settings.calendarSuffix
  const kinds = [...new Set(codex.entries.map((e) => e.entity.kind))]
  // A sessão em andamento: quem joga e os avisos do mestre (o Codex "até a sessão N" não tem).
  const live = untilSession === undefined ? universe.sessions.find((x) => x.groupId === groupId && x.status === 'em-andamento') : undefined

  return {
    v: 1,
    universe: universe.name,
    group: group?.name ?? '',
    theme: mesaTheme(group?.theme),
    ...(system ? { rules: { resolution: system.resolution, successTarget: system.successTarget } } : {}),
    // O Codex "até a sessão N" é só para ver; no de agora, o jogador pode criar o próprio personagem.
    ...(untilSession === undefined
      ? {
          create: {
            attrs: (system?.attributes ?? []).map((a) => ({ id: a.id, abbr: a.abbr, name: a.name, def: a.default, min: a.min, max: a.max })),
            fields: system?.fields ?? [],
            ...(playerSheetsFull(universe, groupId) ? { full: true } : {}),
          },
        }
      : {}),
    session: liveSession(universe, groupId),
    ended: untilSession === undefined ? endedSession(universe, groupId) : null,
    shown: lastShown(universe, codex, live?.id),
    notices: recentNotices(live),
    scene: (() => {
      const beat = currentBeat(live)
      if (!beat) return null
      const { scenery, image } = beatScenery(universe, beat)
      return { title: beat.title, mood: beat.mood, scenery, ...(image ? { image } : {}) }
    })(),
    clocks: untilSession === undefined ? sharedClocks(group).map(({ id, name, size, filled }) => ({ id, name, size, filled })) : [],
    requests: live
      ? openRequests(live).map((r) => ({
          id: r.id,
          kind: r.kind,
          name: r.name,
          expression: r.expression,
          who: r.sheetIds.length ? requestTargets(universe, live, r).map((p) => p.name) : [],
          done: r.results.map((x) => byId(universe, 'sheets', x.sheetId)?.name ?? '').filter(Boolean),
        }))
      : [],
    journal: journalOf(universe, groupId, codex, untilSession),
    combat: combatOf(universe, groupId),
    at: new Date().toISOString(),
    party: codex.sheets.map((s) => {
      const system = universe.systems.find((x) => x.id === s.systemId)
      const res = (id: string, def: number) => s.resources[id] ?? { current: def, max: def }
      const cost = costResource(system)
      const signed = (n: number) => (n >= 0 ? `+${n}` : String(n))
      const portrait = s.image ?? (s.entityId ? byId(universe, 'entities', s.entityId)?.image : null)
      const away = attendanceOf(live, s.id)
      return {
        name: s.name,
        player: s.player,
        ...(away !== 'joga' ? { away } : {}),
        fields: Object.entries(s.fields).filter(([, v]) => v.trim()),
        attrs: (system?.attributes ?? []).map((a) => [a.abbr, system ? attributeOf(system, s, a.id) : (s.attributes[a.id] ?? a.default)] as [string, number]),
        ...(portrait ? { image: portrait } : { color: faceColor(s.entityId ?? s.id, 'personagem') }),
        pools: (system?.resources ?? []).filter(isPool).map((r) => [r.abbr, res(r.id, r.default).current, res(r.id, r.default).max] as [string, number, number]),
        values: (system?.resources ?? []).filter((r) => !isPool(r)).map((r) => [r.abbr, res(r.id, r.default).current] as [string, number]),
        conditions: s.conditions,
        skills: system ? system.skills.filter((k) => (s.skills[k.id] ?? 0) !== 0).map((k) => [k.name, bonusLabel(skillExpression(system, s, k.id))] as [string, string]) : [],
        attacks: (s.attacks ?? []).map((a) => ({ name: a.name, test: system?.resolution === 'total' ? signed(a.bonus) : '', damage: damageExpression(system, s, a.damage), critical: a.critical })),
        abilities: (s.abilities ?? []).map((a) => ({ name: a.name, cost: a.cost > 0 && cost ? `${a.cost} ${cost.abbr}` : '', text: a.text })),
        inventory: (s.inventory ?? []).map((i) => [i.name, i.qty] as [string, number]),
        ...(system ? { rolls: rollsOf(system, s) } : {}),
      }
    }),
    sections: kinds.map((k) => ({
      title: kindPlural(k),
      entries: codex.entries
        .filter((e) => e.entity.kind === k)
        .map(({ entity, depth }) => ({
          name: entity.name,
          depth,
          fresh: codex.fresh.has(entity.id),
          summary: depth === 'nome' ? '' : unmarkReveals(stripSecrets(entity.summary)),
          description: depth === 'completo' ? unmarkReveals(stripSecrets(entity.description)) : '',
          // O retrato aparece quando a mesa já sabe mais que o nome.
          ...(depth !== 'nome' && entity.image ? { image: entity.image } : {}),
        })),
    })),
    events: codex.events.map((e) => ({
      when: e.endYear !== null ? `${formatYear(e.year, suffix)} – ${formatYear(e.endYear, suffix)}` : formatYear(e.year, suffix),
      title: e.title,
      year: e.year,
      fresh: codex.fresh.has(e.id),
    })),
    relations: codex.relations.map((r) => {
      // Quem está por trás só aparece se a mesa já conhece essa ficha.
      const known = new Set(codex.entries.map((e) => e.entity.id))
      const via = r.via.filter((v) => known.has(v.entityId)).map((v) => `${v.role || 'com'} ${entityName(universe, v.entityId)}`)
      const from = entityName(universe, r.fromId)
      const to = entityName(universe, r.toId)
      return { from, to, text: `${from} ${r.type} ${to}${listPart(universe, r)}${via.length ? `, ${via.join(', ')}` : ''}`, fresh: codex.fresh.has(r.id) }
    }),
    facts: codex.facts.map((f) => ({ text: factSentence(universe, f), tag: playerTag(universe, f) })),
    clues: codex.clues.map(({ seed, clue }) => ({ text: clue.text, mystery: seed.kind === 'misterio' ? seed.title : '' })),
    maps: codex.maps.map(({ map, pins }) => ({
      name: map.name,
      image: map.image,
      width: map.width,
      height: map.height,
      pins: pins.map((p) => ({ x: p.x, y: p.y, label: p.label || entityName(universe, p.entityId) })),
    })),
  }
}

export const isEmptySnapshot = (s: CodexSnapshot) =>
  !s.party.length && !s.sections.length && !s.events.length && !s.facts.length && !s.clues.length && !s.maps.length && !(s.relations ?? []).length && !(s.journal ?? []).length

/** Mudou algo revelado (não só a vida do grupo ou a vez no combate): vale o aviso de novidades. */
export const sameReveals = (a: CodexSnapshot, b: CodexSnapshot) => {
  const pick = (c: CodexSnapshot) => JSON.stringify([c.sections, c.events, c.relations ?? [], c.facts, c.clues, c.maps.map((m) => [m.name, m.pins]), c.party.map((p) => p.name)])
  return pick(a) === pick(b)
}

export const DEPTH_RANK = { nome: 0, resumo: 1, completo: 2 } as const

/** O que a mesa ficou sabendo de um retrato para o outro, em textos curtos ("Homem Pálido", "mais sobre Rhea"). */
export function revealedSince(a: CodexSnapshot, b: CodexSnapshot): string[] {
  const depth = new Map(a.sections.flatMap((s) => s.entries.map((e) => [e.name, e.depth] as const)))
  const out: string[] = []
  for (const e of b.sections.flatMap((s) => s.entries)) {
    const was = depth.get(e.name)
    if (!was) out.push(e.name)
    else if (DEPTH_RANK[e.depth] > DEPTH_RANK[was]) out.push(`mais sobre ${e.name}`)
  }
  const newOnes = <T>(before: T[], after: T[], key: (x: T) => string) => {
    const had = new Set(before.map(key))
    return after.filter((x) => !had.has(key(x)))
  }
  out.push(...newOnes(a.facts, b.facts, (f) => f.text).map((f) => f.text))
  out.push(...newOnes(a.events, b.events, (e) => e.title).map((e) => e.title))
  out.push(...newOnes(a.relations ?? [], b.relations ?? [], (r) => r.text).map((r) => r.text))
  out.push(...newOnes(a.clues, b.clues, (c) => c.text).map((c) => (c.mystery ? `uma pista: ${c.mystery}` : 'uma pista')))
  out.push(...newOnes(a.maps, b.maps, (m) => m.name).map((m) => `o mapa ${m.name}`))
  out.push(...newOnes(a.journal ?? [], b.journal ?? [], (j) => String(j.number)).map((j) => `o diário da Sessão ${j.number}`))
  return out
}

/** Compara dois retratos ignorando a hora, para saber se vale publicar de novo. */
export const sameContent = (a: CodexSnapshot, b: CodexSnapshot) => JSON.stringify({ ...a, at: '' }) === JSON.stringify({ ...b, at: '' })
