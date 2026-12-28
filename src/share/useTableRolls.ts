import { useEffect, useRef } from 'react'
import { physicalRandom } from '../logic/dice'
import type { Universe } from '../model/schema'
import { newId, patch } from '../model/universe'
import { combatTargets } from '../rpg/combat'
import { aimAt, describeOutcome, resolveRoll, type RollOutcome } from '../rpg/rolls'
import { makeSystem } from '../rpg/systems'
import { addVoice } from '../rpg/road'
import { judge, recordResult } from '../rpg/requests'
import { playerStep } from '../rpg/board'
import { playerTurn } from '../rpg/fight'
import type { Prefs } from '../state/prefs'
import { acceptSheet } from '../rpg/joinSheets'
import { forgetGroup, noteLeft, notePresence, PRESENCE_EVERY } from './presence'
import { joinTable, type TableNotice, type TableRoll } from './server'
import { serverFrom } from './useCodexSync'

const FALLBACK = makeSystem('narrativo')

/** Uma rolagem que chegou do celular de um jogador, já conferida pelo Papirus do mestre. */
export interface IncomingRoll {
  groupId: string
  outcome: RollOutcome
  who: string
  logged: boolean
}

const listeners = new Set<(r: IncomingRoll) => void>()
/** Os canais abertos agora, por mesa: por aqui o mestre manda os avisos na hora. */
const open = new Map<string, ReturnType<typeof joinTable>>()

/** Manda um aviso para os celulares da mesa agora. Sem canal, ele chega com o Codex (em poucos segundos). */
export function sendNoticeNow(groupId: string, n: TableNotice) {
  void open
    .get(groupId)
    ?.sendNotice(n)
    .catch(() => undefined)
}

/** Um personagem que um jogador criou pelo convite e já entrou no grupo. */
export interface IncomingSheet {
  groupId: string
  sheetId: string
  name: string
  player: string
}

const sheetListeners = new Set<(s: IncomingSheet) => void>()
/** O Papirus do mestre avisa por aqui quando um jogador cria o próprio personagem. */
export function onIncomingSheet(fn: (s: IncomingSheet) => void): () => void {
  sheetListeners.add(fn)
  return () => sheetListeners.delete(fn)
}

/** A bandeja de rolagens da mesa escuta por aqui. */
export function onIncomingRoll(fn: (r: IncomingRoll) => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

/**
 * Refaz a conta de uma rolagem do jogador com os dados que ele disse (ou que o celular sorteou),
 * pelas regras do sistema da mesa. Com um alvo na iniciativa, compara com a Defesa dele.
 */
export function readIncoming(universe: Universe, groupId: string, r: TableRoll): RollOutcome | null {
  const group = universe.groups.find((g) => g.id === groupId)
  const system = universe.systems.find((s) => s.id === group?.systemId)
  let o: RollOutcome
  try {
    o = { ...resolveRoll(system ?? FALLBACK, r.name, r.expression, r.target, physicalRandom(r.expression, r.faces), r.critFrom), physical: r.physical }
  } catch {
    return null
  }
  const session = universe.sessions.find((s) => s.groupId === groupId && s.status === 'em-andamento')
  const target = r.aim && session ? combatTargets(universe, session, system).find((t) => t.id === r.aim!.id) : undefined
  if (!target) return o
  return aimAt(o, r.kind === 'dano' ? { target, hurts: true } : { target })
}

/**
 * No Papirus do mestre: a mesa ao vivo de cada grupo com Codex compartilhado. Sabe quem
 * está com o Codex aberto e escuta as rolagens dos jogadores.
 * Cada uma vai para o registro da sessão e para a bandeja; num ataque com alvo, o mestre
 * confere contra a Defesa e devolve só o veredito (acerta ou erra) para a mesa.
 */
export function useTableRolls(universe: Universe, prefs: Prefs, update: (change: (u: Universe) => Universe) => void, enabled: boolean) {
  const latest = useRef({ universe, update })
  useEffect(() => {
    latest.current = { universe, update }
  })
  const server = serverFrom(prefs)
  const shared = enabled ? universe.groups.filter((g) => g.share).map((g) => [g.id, g.share!.id] as const) : []
  const key = JSON.stringify(shared)

  useEffect(() => {
    if (!server) return
    const groups = JSON.parse(key) as [string, string][]
    const seen = new Set<string>()
    const tables = groups.map(([groupId, codexId]) => {
      const t = joinTable(server, codexId, {
        roll: (r) => {
          if (seen.has(r.id)) return
          seen.add(r.id)
          const { universe: u, update: write } = latest.current
          const outcome = readIncoming(u, groupId, r)
          if (!outcome) return
          const group = u.groups.find((g) => g.id === groupId)
          const system = u.systems.find((s) => s.id === group?.systemId)
          const session = u.sessions.find((s) => s.groupId === groupId && s.status === 'em-andamento')
          const logged = Boolean(session && (system ? system.features.rollLog : true))
          // A resposta a um teste pedido: guarda no pedido (e no registro), e diz ao celular se passou.
          const request = r.request && session ? session.requests.find((x) => x.id === r.request && x.open) : undefined
          const sheet = request ? u.sheets.find((x) => x.groupId === groupId && x.role === 'pj' && x.name === r.who) : undefined
          if (request && sheet && session) {
            const rules = system ?? FALLBACK
            write((v) => recordResult(v, session.id, request.id, sheet, outcome, 'jogador', rules))
            const { pass } = judge(rules, outcome, request.dc)
            if (pass !== null) void t.sendCheck({ id: r.id, verdict: pass ? 'Passou' : 'Falhou', tone: pass ? 'sucesso' : 'falha' }).catch(() => undefined)
            for (const l of listeners) l({ groupId, outcome, who: r.who, logged: true })
            return
          }
          if (logged) {
            const at = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
            const text = `${describeOutcome(outcome, r.who)} · pelo celular`
            write((v) => {
              const s = v.sessions.find((x) => x.id === session!.id)
              return s ? patch(v, 'sessions', s.id, { log: [...s.log, { id: newId(), at, text, kind: 'rolagem' }] }) : v
            })
          }
          if (outcome.combat && !outcome.combat.hurts && outcome.verdict) void t.sendCheck({ id: r.id, verdict: outcome.verdict, tone: outcome.tone }).catch(() => undefined)
          for (const l of listeners) l({ groupId, outcome, who: r.who, logged })
        },
        // Um jogador criou o próprio personagem pelo convite: vira ficha de jogador do grupo (e ficha no Mundo).
        // O Codex vai de novo para os celulares, e o dele já abre na ficha nova.
        sheet: (incoming) => {
          if (seen.has(incoming.id)) return
          // A conta é feita dentro da gravação, com o universo de agora: um pedido repetido não duplica.
          let made: string | null = null
          latest.current.update((v) => {
            const got = acceptSheet(v, groupId, incoming)
            if (!got) return v
            made = got.sheetId
            return got.universe
          })
          if (!made) return
          seen.add(incoming.id)
          for (const l of sheetListeners) l({ groupId, sheetId: made, name: incoming.name.trim(), player: incoming.player.trim() })
        },
        // "Terminei" pelo celular: passa a vez (na pipoca, para quem o jogador escolheu).
        turn: (v) => {
          if (seen.has(v.id)) return
          seen.add(v.id)
          latest.current.update((w) => playerTurn(w, groupId, v.who, v.to))
        },
        // Andou no tabuleiro: só vale na vez dele, até onde a peça alcança.
        step: (p) => {
          if (seen.has(p.id)) return
          seen.add(p.id)
          latest.current.update((w) => playerStep(w, groupId, p.who, p.x, p.y))
        },
        // Estrelas e desejos, no fim da sessão. Confirma sempre (o celular manda de novo até saber que chegou).
        voice: (v) => {
          const s = latest.current.universe.sessions.find((x) => x.groupId === groupId && x.id === v.session)
          if (!s) return
          if (!seen.has(v.id)) {
            seen.add(v.id)
            latest.current.update((w) => addVoice(w, s.id, v.who, v.star, v.wish, v.id))
          }
          void t.sendCheck({ id: v.id, verdict: 'Recebido', tone: 'neutro' }).catch(() => undefined)
        },
        // Quem está na mesa: cada celular avisa; quem chega pergunta, e o mestre responde também.
        presence: (p) => notePresence(groupId, p),
        left: (id) => noteLeft(groupId, id),
        ask: () => void t.sendPresence(me).catch(() => undefined),
      })
      open.set(groupId, t)
      const me = { id: `mestre-${newId()}`, role: 'mestre' as const, who: null }
      void t.ask().catch(() => undefined)
      void t.sendPresence(me).catch(() => undefined)
      const beat = setInterval(() => void t.sendPresence(me).catch(() => undefined), PRESENCE_EVERY)
      return { t, me, beat, groupId }
    })
    return () =>
      tables.forEach(({ t, me, beat, groupId }) => {
        clearInterval(beat)
        void t.sendLeft(me.id).catch(() => undefined)
        forgetGroup(groupId)
        if (open.get(groupId) === t) open.delete(groupId)
        t.leave()
      })
  }, [server, key])
}
