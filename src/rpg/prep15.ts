import type { Session, Universe } from '../model/schema'

/*
 * Preparar em 15 minutos (plano 11, fase 10): os seis passos que deixam uma sessão pronta para jogar,
 * lidos do que a sessão já guarda. Nada é inventado: cada passo só diz se já tem algo.
 */

export type PrepKey = 'comeco' | 'cenas' | 'pistas' | 'quem' | 'lugares' | 'monstros'

export interface PrepStep {
  key: PrepKey
  label: string
  /** Uma frase curta do que pôr, para quem não sabe por onde ir. */
  hint: string
  count: number
  done: boolean
}

const PLACE_KINDS = new Set(['lugar', 'reino'])

/** As fichas da sessão, separadas em gente (e o resto) e lugares. */
export function castSplit(u: Universe, s: Session): { people: string[]; places: string[] } {
  const people: string[] = []
  const places: string[] = []
  for (const id of s.cast ?? []) {
    const e = u.entities.find((x) => x.id === id)
    if (!e) continue
    ;(PLACE_KINDS.has(e.kind) ? places : people).push(id)
  }
  return { people, places }
}

export function prepSteps(u: Universe, s: Session): PrepStep[] {
  const { people, places } = castSplit(u, s)
  const monsters = new Set(s.initiative.map((i) => i.monsterId).filter(Boolean)).size
  const seeds = (s.seedIds ?? []).filter((id) => u.seeds.some((x) => x.id === id)).length
  const steps: Omit<PrepStep, 'done'>[] = [
    { key: 'comeco', label: 'Um começo forte', hint: 'A primeira cena, já com algo acontecendo.', count: s.strongStart.trim() ? 1 : 0 },
    { key: 'cenas', label: 'Cenas possíveis', hint: 'Três ou quatro lugares aonde a noite pode ir.', count: s.beats.length },
    { key: 'pistas', label: 'Segredos e pistas', hint: 'O que o grupo pode descobrir hoje.', count: seeds },
    { key: 'quem', label: 'Quem aparece', hint: 'Personagens que o grupo pode encontrar.', count: people.length },
    { key: 'lugares', label: 'Lugares', hint: 'Onde as cenas acontecem.', count: places.length },
    { key: 'monstros', label: 'Monstros do bestiário', hint: 'Inimigos já prontos para o combate.', count: monsters },
  ]
  return steps.map((x) => ({ ...x, done: x.count > 0 }))
}

/** O relógio só dá ritmo: diz quanto passou, nunca cobra. */
export function clockText(startedAt: number, now: number): string {
  const min = Math.floor((now - startedAt) / 60000)
  if (min < 1) return 'Começou agora'
  if (min < 15) return `${min} de 15 minutos`
  return 'Passou dos 15 minutos, tudo bem'
}
