import {
  BookOpenText,
  CalendarRange,
  Dices,
  Earth,
  Feather,
  Globe,
  Compass,
  GraduationCap,
  House,
  Import,
  Inbox,
  Lightbulb,
  ListChecks,
  ClipboardCheck,
  MapIcon,
  MessageCircleQuestion,
  Network,
  PanelsTopLeft,
  Settings,
  Sprout,
  UserSearch,
  type LucideIcon,
} from 'lucide-react'
import type { View } from '../state/workspace'

/** Áreas do menu lateral, em grupos. */
export interface NavItem {
  view: View
  label: string
  icon: LucideIcon
  /** Outras palavras que acham a área na busca (nomes antigos, sinônimos). */
  words?: string
  /** Mora dentro de outra área do menu (que fica marcada quando esta está aberta); a busca ainda acha. */
  inside?: View
}

export const NAV: { group: string; items: NavItem[] }[] = [
  { group: '', items: [{ view: 'inicio', label: 'Início', icon: House }] },
  {
    group: 'Escrita',
    items: [
      { view: 'escrever', label: 'Escrever', icon: Feather },
      // A Estrutura é um dos três momentos de Escrever (Estrutura · Página · Revisão).
      { view: 'organizar', label: 'Estrutura', icon: PanelsTopLeft, inside: 'escrever', words: 'mapa da história mapa organizar quadro de cenas cortiça ritmo presença atos promessas' },
      { view: 'livro', label: 'Publicar', icon: BookOpenText, words: 'livro livros pdf epub word capa leitores beta exportar baixar' },
    ],
  },
  {
    // Mundo e Trama: cada um com as suas partes no alto da tela (como Estrutura · Página · Revisão na escrita).
    group: '',
    items: [
      { view: 'fichas', label: 'Mundo', icon: Earth, words: 'fichas personagens lugares wiki enciclopédia' },
      { view: 'relacoes', label: 'Ligações', icon: Network, inside: 'fichas', words: 'relações grafo árvore da família parentes' },
      { view: 'timeline', label: 'Linha do tempo', icon: CalendarRange, inside: 'fichas', words: 'timeline eventos calendário eras idades' },
      { view: 'atlas', label: 'Mapas', icon: MapIcon, inside: 'fichas', words: 'atlas lugares marcadores caminho' },
      { view: 'wiki', label: 'Wiki', icon: Globe, inside: 'fichas', words: 'wiki site exportar baixar enciclopédia' },
      { view: 'tramas', label: 'História', icon: Sprout, words: 'trama pistas e mistérios tramas sementes setup payoff' },
      { view: 'conhecimento', label: 'Quem sabe o quê', icon: Lightbulb, inside: 'tramas', words: 'conhecimento segredos fatos' },
    ],
  },
  { group: '', items: [{ view: 'rpg', label: 'Mesa', icon: Dices, words: 'rpg mesa de rpg campanha sessões dados codex grupo jogadores' }] },
  {
    // As partes chatas de arrumar o mundo (modo Organizar): o que falta e completar as fichas em rascunho.
    group: '',
    items: [
      { view: 'arrumar', label: 'Para arrumar', icon: ListChecks, words: 'organizar arrumar o que falta pendências tarefas rascunho limpar' },
      { view: 'completar', label: 'Completar', icon: ClipboardCheck, inside: 'arrumar', words: 'rascunho fichas vazias detalhar uma por uma fila preencher resumo pronta' },
      { view: 'nomes', label: 'Nomes', icon: UserSearch, inside: 'arrumar', words: 'nomes sem ficha texto citados personagens lugares parecidos repetidos duplicados erro de digitação apelido' },
      { view: 'trazer', label: 'Trazer', icon: Import, inside: 'arrumar', words: 'trazer importar obsidian kanka world anvil json markdown zip arquivo colar' },
    ],
  },
]

/** Ferramentas, no fim do menu (a Oficina tem um cartão próprio). */
export const TOOLS: NavItem[] = [
  { view: 'inbox', label: 'Ideias', icon: Inbox, words: 'inbox caixa de entrada anotações captura' },
  { view: 'archivist', label: 'Perguntar ao mundo', icon: MessageCircleQuestion, words: 'archivist ia inteligência artificial pergunta' },
  { view: 'oficina', label: 'Oficina', icon: GraduationCap, words: 'dicas escrita gêneros exercícios curiosidades aprender' },
  { view: 'guia', label: 'Guia', icon: Compass, words: 'ajuda manual como usar todas as ferramentas tutorial' },
]

export const CONFIG_ITEM: NavItem = { view: 'config', label: 'Ajustes e dados', icon: Settings, words: 'configurações preferências backup' }

/** Todas as áreas, na ordem do menu. */
export const ALL_ITEMS: NavItem[] = [...NAV.flatMap((g) => g.items), ...TOOLS, CONFIG_ITEM]

/** Atalhos da barra de baixo no celular, se a pessoa não escolher outros. */
export const DEFAULT_SHORTCUTS: View[] = ['inicio', 'escrever', 'fichas', 'tramas']
