import type { RollOutcome } from './rolls'
import { facesOf } from './rolls'

export interface ChatRoll {
  who?: string
  label: string
  total: number
  verdict: string | null
  expression: string
  faces: number[]
  physical?: boolean
}

/**
 * Uma rolagem para colar no chat (Discord, WhatsApp): "🎲 Brisa · Furtividade: 17 (Sucesso) — 1d20+5 [12]".
 * Texto puro, que se lê igual em qualquer lugar, e sem a Defesa do alvo, que os jogadores não veem.
 */
export const chatRoll = (r: ChatRoll) =>
  `🎲 ${r.who ? `${r.who} · ` : ''}${r.label}: ${r.total}${r.verdict ? ` (${r.verdict})` : ''} — ${r.expression}${r.faces.length ? ` [${r.faces.join(', ')}]` : ''}${r.physical ? ' · dado físico' : ''}`

export const chatOutcome = (o: RollOutcome, who?: string) =>
  chatRoll({ who, label: o.label, total: o.result.total, verdict: o.verdict, expression: o.expression, faces: facesOf(o), physical: o.physical })
