import type { Universe } from '../model/schema'
import { shouldArrive } from '../logic/arrival'
import { recall } from './prefs'
import type { View } from './workspace'

/** Quando a pessoa esteve neste universo por último (guardado no aparelho). */
export const seenKey = (id: string) => `visto:${id}`

/** Esta abertura do universo: quando foi a anterior e se é uma chegada (primeira do dia, ou depois de horas fora). */
export interface Visit {
  lastSeen: string | null
  arrived: boolean
  /** A tela em que o universo abriria se não fosse uma chegada, para o "Voltar para…". */
  backTo: View | null
}

const NONE: Visit = { lastSeen: null, arrived: false, backTo: null }
let current: { id: string; visit: Visit } | null = null

/** Chamado uma vez ao abrir o universo, antes de o registro "visto" ser trocado pelo de agora. */
export function openVisit(universe: Universe, opts: { enabled: boolean; wouldOpen: View }): Visit {
  const lastSeen = recall(seenKey(universe.id))
  const arrived = opts.enabled && shouldArrive(lastSeen)
  const visit: Visit = { lastSeen, arrived, backTo: arrived && opts.wouldOpen !== 'inicio' ? opts.wouldOpen : null }
  current = { id: universe.id, visit }
  return visit
}

export const visitOf = (id: string): Visit => (current?.id === id ? current.visit : NONE)
