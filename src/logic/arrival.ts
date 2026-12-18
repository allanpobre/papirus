/*
 * A Chegada (plano 11, fase 5a): a primeira tela ao abrir um universo, uma vez por sessão (decisão D9): na primeira
 * abertura do dia, ou depois de algumas horas fora. No resto do tempo o universo abre onde a pessoa estava.
 * Aqui fica só a conta: quando aparece, a saudação, a luz da hora e as escolhas do "Hoje é dia de…".
 */

/** Horas fora a partir das quais a Chegada volta, mesmo no mesmo dia (D9). */
export const AWAY_HOURS = 4

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`

/**
 * A Chegada aparece quando a pessoa já esteve aqui (sem registro, o universo é novo neste aparelho: nada de recepção
 * logo depois de criar) e: é outro dia, ou faz `awayHours` horas ou mais. Registro estranho = não aparece.
 */
export function shouldArrive(lastSeenIso: string | null, now = new Date(), awayHours = AWAY_HOURS): boolean {
  if (!lastSeenIso) return false
  const seen = new Date(lastSeenIso)
  if (Number.isNaN(seen.getTime()) || seen.getTime() > now.getTime()) return false
  if (dayKey(seen) !== dayKey(now)) return true
  return now.getTime() - seen.getTime() >= awayHours * 3_600_000
}

export type Light = 'manha' | 'tarde' | 'noite'

/** A luz da hora do dia: manhã clara, tarde dourada, noite quente (só na Chegada). */
export function lightOf(now = new Date()): Light {
  const h = now.getHours()
  return h >= 5 && h < 12 ? 'manha' : h >= 12 && h < 18 ? 'tarde' : 'noite'
}

export function greetingOf(now = new Date()): string {
  const l = lightOf(now)
  return l === 'manha' ? 'Bom dia' : l === 'tarde' ? 'Boa tarde' : 'Boa noite'
}

export type ChoiceId = 'escrever' | 'mundo' | 'mesa'

export interface ArrivalChoice {
  id: ChoiceId
  label: string
  hint: string
}

/**
 * As escolhas do "Hoje é dia de…" (até 3), pela ordem que o universo e o perfil pedem: quem escreve começa por
 * Escrever, quem cria mundos por Cuidar do mundo, quem mestra (ou uma campanha) pela mesa. Só entra o que existe.
 */
export function arrivalChoices(opts: { hasText: boolean; hasGroups: boolean; campaign: boolean; perfil?: string | null; sceneTitle?: string | null; entityName?: string | null }): ArrivalChoice[] {
  const escrever: ArrivalChoice = { id: 'escrever', label: 'Escrever', hint: opts.sceneTitle ? `Continuar “${opts.sceneTitle}”` : 'Uma cena de cada vez' }
  const mundo: ArrivalChoice = { id: 'mundo', label: 'Cuidar do mundo', hint: opts.entityName ? `Voltar à ficha de ${opts.entityName}` : 'Fichas, ligações e mapas' }
  const mesa: ArrivalChoice = { id: 'mesa', label: 'A mesa', hint: 'Preparar ou jogar a próxima sessão' }
  const all: ArrivalChoice[] = []
  if (!opts.campaign || opts.hasText) all.push(escrever)
  all.push(mundo)
  if (opts.hasGroups) all.push(mesa)
  const first: ChoiceId | null = opts.campaign || opts.perfil === 'mestre' ? 'mesa' : opts.perfil === 'mundo' ? 'mundo' : null
  const sorted = first ? [...all.filter((c) => c.id === first), ...all.filter((c) => c.id !== first)] : all
  return sorted.slice(0, 3)
}

/** O fim da cena, para lembrar onde parou: as últimas frases, até `size` letras (sem cortar no meio de uma frase se der). */
export function tailOf(text: string, size = 170): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= size) return clean
  const tail = clean.slice(-size)
  const start = tail.search(/[.!?…]\s+\S/)
  return start >= 0 && start < size - 40 ? tail.slice(start + 1).trim() : `…${tail.trim()}`
}
