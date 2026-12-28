import { Crown, Dices, Eye, House, Users, type LucideIcon } from 'lucide-react'
import { recall, remember } from '../../state/prefs'

export type RpgTab = 'mestre' | 'sessoes' | 'personagens' | 'sistemas' | 'codex' | 'dados'

/** A Mesa em quatro partes. Preparar tem duas abas; as regras do sistema (`sistemas`) abrem dela, sem aba (ver `RULES`). */
export type RpgPart = 'preparar' | 'grupo' | 'codex' | 'dados'
export const MESA_PARTS: [RpgPart, string, LucideIcon, RpgTab[]][] = [
  ['preparar', 'Preparar', Crown, ['mestre', 'sessoes', 'sistemas']],
  // “Personagens” (feedback das personas, Rafa): “Grupo” aparecia três vezes na Mesa (aba, cartão e lista de grupos).
  ['grupo', 'Personagens', Users, ['personagens']],
  ['codex', 'O grupo sabe', Eye, ['codex']],
  ['dados', 'Dados', Dices, ['dados']],
]
/** As regras do sistema: mexe-se uma vez, então não têm aba. Abrem do ⋯, do Painel (“Sistema e grupos”) e de Dados. */
export const RULES: RpgTab = 'sistemas'

/** Na barra do celular, Preparar é o Início da seção Mesa: o "Bom te ver, mestre" mora nele. */
export const MESA_PARTS_PHONE: typeof MESA_PARTS = MESA_PARTS.map(([id, label, icon, tabs]) => (id === 'preparar' ? [id, 'Início', House, tabs] : [id, label, icon, tabs]))

/** O nome de cada aba (Preparar mostra Painel e Sessões no alto) e as palavras que a acham na busca. */
export const MESA_TABS: Record<RpgTab, { label: string; words: string }> = {
  mestre: { label: 'Painel', words: 'preparar próxima sessão escudo do mestre segredos grupo' },
  sessoes: { label: 'Sessões', words: 'preparar sessão diário resumo jogo anotações' },
  personagens: { label: 'Personagens', words: 'grupo fichas de jogo jogadores pc' },
  codex: { label: 'O grupo sabe', words: 'codex jogadores celular revelar link o que o grupo sabe' },
  sistemas: { label: 'Regras do sistema', words: 'sistemas regras sistema fórmulas atributos perícias rolagem modelo' },
  dados: { label: 'Dados', words: 'regras tabelas rolar dados tabela aleatória encontros rumores bestiário monstros inimigos' },
}

/** A aba com que uma parte abre: a última usada nela (ou a primeira). */
export function mesaTabOf(p: RpgPart): RpgTab {
  const tabs = MESA_PARTS.find(([id]) => id === p)?.[3] ?? ['mestre']
  const last = recall(`rpg-aba:${p}`) as RpgTab | null
  return last && last !== RULES && tabs.includes(last) ? last : tabs[0]!
}

/** Pedido vindo do menu ou da busca: a Mesa aberta (ou ainda na tela, enquanto outra carrega) troca de aba na hora. */
export const MESA_TAB = 'papirus:mesa-aba'

/** Abre uma aba exata: guarda, para a Mesa abrir nela, e avisa a que ainda está na tela. */
export function openMesaTab(t: RpgTab) {
  remember('rpg-aba', t)
  dispatchEvent(new CustomEvent<RpgTab>(MESA_TAB, { detail: t }))
}

/** Abre uma parte, na última aba usada nela. */
export const openMesaPart = (p: RpgPart) => openMesaTab(mesaTabOf(p))
