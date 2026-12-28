import { Crown, Eye, House, Settings2, Users, type LucideIcon } from 'lucide-react'
import { recall, remember } from '../../state/prefs'

export type RpgTab = 'mestre' | 'sessoes' | 'personagens' | 'sistemas' | 'codex' | 'dados'

/** A Mesa em quatro partes. Preparar e Regras têm duas abas cada uma. */
export type RpgPart = 'preparar' | 'grupo' | 'codex' | 'regras'
export const MESA_PARTS: [RpgPart, string, LucideIcon, RpgTab[]][] = [
  ['preparar', 'Preparar', Crown, ['mestre', 'sessoes']],
  // “Personagens” (feedback das personas, Rafa): “Grupo” aparecia três vezes na Mesa (aba, cartão e lista de grupos).
  ['grupo', 'Personagens', Users, ['personagens']],
  ['codex', 'O grupo sabe', Eye, ['codex']],
  ['regras', 'Regras', Settings2, ['sistemas', 'dados']],
]

/** Na barra do celular, Preparar é o Início da seção Mesa: o "Bom te ver, mestre" mora nele. */
export const MESA_PARTS_PHONE: typeof MESA_PARTS = MESA_PARTS.map(([id, label, icon, tabs]) => (id === 'preparar' ? [id, 'Início', House, tabs] : [id, label, icon, tabs]))

/** O nome de cada aba (Preparar e Regras mostram as duas no alto) e as palavras que a acham na busca. */
export const MESA_TABS: Record<RpgTab, { label: string; words: string }> = {
  mestre: { label: 'Painel', words: 'preparar próxima sessão escudo do mestre segredos grupo' },
  sessoes: { label: 'Sessões', words: 'preparar sessão diário resumo jogo anotações' },
  personagens: { label: 'Personagens', words: 'grupo fichas de jogo jogadores pc' },
  codex: { label: 'O grupo sabe', words: 'codex jogadores celular revelar link o que o grupo sabe' },
  sistemas: { label: 'Sistemas', words: 'regras sistema atributos perícias rolagem modelo' },
  dados: { label: 'Dados e tabelas', words: 'regras rolar dados tabela aleatória encontros rumores bestiário monstros inimigos' },
}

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

/** Abre uma aba exata (a busca leva a "Dados e tabelas", não só a "Regras"): vira a última usada na parte dela. */
export function openMesaTab(t: RpgTab) {
  const p = MESA_PARTS.find(([, , , tabs]) => tabs.includes(t))?.[0]
  if (!p) return
  remember(`rpg-aba:${p}`, t)
  openMesaPart(p)
}
