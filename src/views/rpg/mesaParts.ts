import { Crown, Eye, Settings2, Users, type LucideIcon } from 'lucide-react'
import { recall, remember } from '../../state/prefs'

export type RpgTab = 'mestre' | 'sessoes' | 'personagens' | 'sistemas' | 'codex' | 'dados'

/** A Mesa em quatro partes. Preparar e Regras têm duas abas cada uma. */
export type RpgPart = 'preparar' | 'grupo' | 'codex' | 'regras'
export const MESA_PARTS: [RpgPart, string, LucideIcon, RpgTab[]][] = [
  ['preparar', 'Preparar', Crown, ['mestre', 'sessoes']],
  // “Personagens” (feedback das personas, Rafa): “Grupo” aparecia três vezes na Mesa (aba, cartão e lista de grupos).
  ['grupo', 'Personagens', Users, ['personagens']],
  ['codex', 'Codex', Eye, ['codex']],
  ['regras', 'Regras', Settings2, ['sistemas', 'dados']],
]

/** A aba com que uma parte abre: a última usada nela (ou a primeira). */
export function mesaTabOf(p: RpgPart): RpgTab {
  const tabs = MESA_PARTS.find(([id]) => id === p)?.[3] ?? ['mestre']
  const last = recall(`rpg-aba:${p}`) as RpgTab | null
  return last && tabs.includes(last) ? last : tabs[0]!
}

/** Pedido de parte vindo do menu: a Mesa aberta (ou ainda na tela, enquanto outra carrega) troca na hora. */
export const MESA_PART = 'papirus:mesa-parte'

/** Fora da Mesa (no modo Mesa): guarda a parte escolhida, para a Mesa abrir nela, e avisa a que ainda está na tela. */
export function openMesaPart(p: RpgPart) {
  remember('rpg-aba', mesaTabOf(p))
  dispatchEvent(new CustomEvent<RpgPart>(MESA_PART, { detail: p }))
}
