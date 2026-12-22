import type { AtlasMap, Entity, Session, Universe } from '../model/schema'
import { byId, newId, patch } from '../model/universe'
import { sessionName } from './sessionLife'

/*
 * Estrelas e desejos, e a estrada do grupo (plano 11, desenho "r-estrada").
 * Ao fim da sessão, cada um diz do que gostou (a estrela) e o que quer ver (o desejo), no próprio celular ou pela voz
 * do mestre. Cada sessão jogada vira um trecho da estrada: no mapa, quando dá para saber onde o grupo parou.
 */

export type Voice = NonNullable<Session['voices']>[number]

export const VOICE_MAX = 160

/** Guarda a estrela e o desejo de alguém. A mesma pessoa de novo troca o que tinha dito; vazio não guarda nada. */
export function addVoice(u: Universe, sessionId: string, who: string, star: string, wish: string, messageId?: string): Universe {
  const s = byId(u, 'sessions', sessionId)
  const name = who.trim()
  const said = (['estrela', 'desejo'] as const).flatMap((kind) => {
    const text = (kind === 'estrela' ? star : wish).trim().slice(0, VOICE_MAX)
    return text ? [{ id: messageId ? `${messageId}:${kind}` : newId(), kind, who: name, text }] : []
  })
  if (!s || !said.length) return u
  // O celular repete até saber que chegou: a mesma mensagem não entra duas vezes.
  if (messageId && (s.voices ?? []).some((v) => said.some((x) => x.id === v.id))) return u
  const kinds = new Set(said.map((v) => v.kind))
  // Sem nome ("o grupo"), cada um soma: não dá para saber se é a mesma pessoa.
  const keep = (s.voices ?? []).filter((v) => !name || v.who !== name || !kinds.has(v.kind))
  return patch(u, 'sessions', s.id, { voices: [...keep, ...said].slice(-40) })
}

export const dropVoice = (u: Universe, sessionId: string, voiceId: string): Universe =>
  patch(u, 'sessions', sessionId, { voices: (byId(u, 'sessions', sessionId)?.voices ?? []).filter((v) => v.id !== voiceId) })

export const starsOf = (s: Session): Voice[] => (s.voices ?? []).filter((v) => v.kind === 'estrela')
export const wishesOf = (s: Session): Voice[] => (s.voices ?? []).filter((v) => v.kind === 'desejo')

const isPlace = (e: Entity | undefined): e is Entity => e?.kind === 'lugar' || e?.kind === 'reino'

/** Onde a sessão parou: o que o mestre disse; senão, o último lugar que ele pôs na sessão; senão, o último revelado nela. */
export function sessionPlace(u: Universe, s: Session): Entity | null {
  const said = byId(u, 'entities', s.placeId ?? '')
  if (said) return said
  const last = (ids: string[]) => ids.map((id) => byId(u, 'entities', id)).filter(isPlace).at(-1)
  return (
    last(s.cast ?? []) ??
    last(
      u.revelations
        .filter((r) => r.sessionId === s.id && r.target === 'entidade')
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .map((r) => r.targetId),
    ) ??
    null
  )
}

export interface RoadStep {
  session: Session
  number: number
  name: string | null
  /** Quanto durou, em minutos (sessões antigas não guardavam a hora do fim). */
  minutes: number | null
  clues: number
  revelations: number
  /** A estrela da noite: a primeira que alguém deu. */
  star: Voice | null
  place: Entity | null
}

export interface RoadPoint {
  number: number
  x: number
  y: number
}

export interface Road {
  steps: RoadStep[]
  /** O mapa em que mais sessões aparecem, com um ponto por sessão (de 0 a 1). */
  map: { map: AtlasMap; points: RoadPoint[] } | null
  /** Os desejos da última sessão jogada: o que o grupo quer ver na próxima. */
  wishes: Voice[]
}

/** O ponto do lugar neste mapa: o marcador, o meio da região pintada ou, sem nenhum dos dois, o do lugar maior onde ele fica. */
function pointOf(u: Universe, map: AtlasMap, place: Entity | null) {
  let e = place ?? undefined
  for (let hops = 0; e && hops < 8; hops++) {
    const pin = map.pins.find((p) => p.entityId === e!.id)
    if (pin) return { x: pin.x, y: pin.y }
    const area = map.regions?.find((r) => r.entityId === e!.id && r.points.length > 0)?.points
    if (area) return { x: area.reduce((n, p) => n + p[0], 0) / area.length, y: area.reduce((n, p) => n + p[1], 0) / area.length }
    e = e.parentId ? byId(u, 'entities', e.parentId) : undefined
  }
  return undefined
}

/** A estrada do grupo: as sessões jogadas, na ordem. As planejadas ainda não têm trecho. */
export function roadOf(u: Universe, groupId: string): Road {
  const played = u.sessions.filter((s) => s.groupId === groupId && s.status === 'encerrada').sort((a, b) => a.number - b.number)
  const steps = played.map((s): RoadStep => {
    const shown = u.revelations.filter((r) => r.sessionId === s.id)
    const span = s.startedAt && s.endedAt ? Math.round((Date.parse(s.endedAt) - Date.parse(s.startedAt)) / 60_000) : null
    return {
      session: s,
      number: s.number,
      name: sessionName(s.number, s.title),
      minutes: span !== null && span > 0 ? span : null,
      clues: shown.filter((r) => r.target === 'pista').length,
      revelations: shown.length,
      star: starsOf(s)[0] ?? null,
      place: sessionPlace(u, s),
    }
  })
  let best: Road['map'] = null
  for (const map of u.maps) {
    if (!map.image) continue
    const points = steps.flatMap((st) => {
      const at = pointOf(u, map, st.place)
      return at ? [{ number: st.number, ...at }] : []
    })
    if (points.length > (best?.points.length ?? 0)) best = { map, points }
  }
  return { steps, map: best, wishes: played.length ? wishesOf(played.at(-1)!) : [] }
}
