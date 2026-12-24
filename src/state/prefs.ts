import { useCallback, useEffect, useRef, useState } from 'react'
import type { QuestionType } from '../logic/continuity'
import { cleanFirstSteps, type FirstSteps } from '../logic/firstSteps'
import { cleanPerfil, type Perfil } from '../logic/perfil'
import type { View } from './workspace'
import { cleanPlan, type WritePlan } from '../logic/writePlan'
import { type UniverseKind } from '../model/kind'

/** Preferências deste navegador (não fazem parte do universo). */
export interface Prefs {
  theme: 'sistema' | 'claro' | 'escuro'
  editorFont: 'serifa' | 'sem-serifa' | 'maquina'
  editorSize: number
  /** Tamanho da letra do app inteiro (menus, listas, fichas), além do texto da cena. Sem valor: normal. */
  appScale?: 'normal' | 'grande' | 'maior'
  /** No celular, as partes de cada área (Fichas, Ligações, Mapas…) ficam embaixo, perto do polegar. */
  tabsBottom?: boolean
  editorWidth: 'estreita' | 'media' | 'larga'
  /** Destacar nomes de fichas conhecidas no texto. */
  detection: boolean
  /** Procurar nomes ainda não cadastrados. */
  discovery: boolean
  /** Margem viva ao lado do editor. */
  margin: boolean
  /** Barra de formatação acima do texto. */
  toolbar: boolean
  continuity: Record<QuestionType, boolean>
  railCollapsed: boolean
  /** Áreas escondidas do menu de antes dos setores (vale como ponto de partida para a escrita). */
  hiddenViews: View[]
  /** Áreas escondidas do menu, por tipo de universo (continuam acessíveis pela busca e por links). */
  menus: Partial<Record<UniverseKind, View[]>>
  /** O setor aberto no início do app. */
  sector: 'escrita' | 'rpg' | 'oficina' | 'comunidade'
  /** O que a pessoa veio fazer (a pergunta da primeira tela; "nenhum" é quem pulou). Sem valor: ainda não respondeu. */
  perfil?: Perfil
  /** A Chegada ao abrir o universo (primeira vez do dia, ou horas fora). Sem valor ou true: aparece; false: desligada. */
  chegada?: boolean
  /** A Pergunta do dia dentro das boas-vindas. Sem valor ou true: aparece; false: desligada. */
  pergunta?: boolean
  /** O dia da semana de cuidar do mundo (0 = domingo … 6 = sábado). Sem valor: nenhum dia em especial. */
  cuidar?: number
  /** A pausa sem culpa: uma folga a cada 7 dias não quebra a sequência. Sem valor ou true: ligada; false: desligada. */
  folga?: boolean
  /** Medalhas e nível de escritor. Sem valor ou true: aparecem; false: desligados. */
  medalhas?: boolean
  /** O combinado de escrever ("Depois do café, escrever 10 minutos"). Sem valor: nenhum. */
  combinado?: WritePlan
  /** Já viu a apresentação da primeira vez. */
  onboarded: boolean
  /** Primeira vez mais curta: partes que esperam o uso no primeiro universo (sem valor: nunca ligou). */
  firstSteps?: FirstSteps
  /** O convite "Seus universos em todos os aparelhos" da tela inicial foi fechado. */
  contaConvite?: 'fechado'
  /** Último backup baixado e "lembrar depois", por universo (ISO). */
  backups: Record<string, { last?: string; snoozeUntil?: string }>
  /** Servidor do Codex ao vivo (Supabase). Vazio = usa o da publicação, se houver. */
  server: { url: string; anonKey: string }
  /** Endereço público do Papirus, usado nos links dos jogadores. Vazio = o padrão. */
  publicUrl: string
  /** Já fez (ou pulou) o tour guiado. */
  tourDone: boolean
  /** As cores do app (o tema): Noite (padrão), Vinho e ouro ou Floresta (a cara de antes). */
  accent: Accent
  /** Modo máquina de escrever: a linha em que se escreve fica no meio da tela. */
  typewriter: boolean
  /** Só o parágrafo atual em destaque; os outros ficam claros. */
  focusParagraph: boolean
  /** Som ao digitar (só no editor). */
  keySound: 'nenhum' | 'suave' | 'maquina'
  /** Contar aos amigos quando bater a meta do dia (e os dias seguidos). */
  shareProgress: boolean
  /** Comemorar meta batida, desafio feito e medalhas novas. */
  celebrate: boolean
  /** Ficha criada e aberta nasce em cartas (rosto, faíscas, ligações). */
  birthCards: boolean
  /** Baixar o backup sozinho, uma vez por semana, ao abrir um universo com novidades. */
  autoBackup: boolean
}

export type Accent = 'vinho' | 'floresta' | 'noite'

/**
 * As nove cores de destaque de antes (até 03/12/2026) viraram três temas. A viridiana era o padrão de todo
 * mundo (sem escolha), então vai para o padrão novo; as frias vão para a Noite; as quentes, para o Vinho.
 * Valor desconhecido (de outra versão) também cai no padrão. A cara de antes continua em "Floresta".
 * O padrão é a Noite desde 24/12/2026; quem já usava ficou com o Vinho, que estava guardado.
 */
export function cleanAccent(v: unknown): Accent {
  if (v === 'floresta' || v === 'noite' || v === 'vinho') return v
  if (v === 'rosa' || v === 'violeta' || v === 'terracota' || v === 'ocre') return 'vinho'
  return 'noite'
}

/** O atributo data-accent da página (o Vinho e ouro é o que não tem atributo; as páginas já chegam com o da Noite). */
export const accentAttr = (a: Accent) => (a === 'vinho' ? null : a)

export const DEFAULT_PREFS: Prefs = {
  theme: 'sistema',
  editorFont: 'serifa',
  editorSize: 19,
  editorWidth: 'media',
  detection: true,
  discovery: true,
  margin: true,
  toolbar: true,
  continuity: {
    'presenca-dupla': true,
    'apos-fim': true,
    'antes-inicio': true,
    'fatos-divergentes': true,
    'descricao-divergente': true,
    'morto-reaparece': true,
    'nome-parecido': true,
    'data-impossivel': true,
    'difere-da-lista': true,
  },
  railCollapsed: false,
  hiddenViews: [],
  menus: {},
  sector: 'escrita',
  onboarded: false,
  backups: {},
  server: { url: '', anonKey: '' },
  publicUrl: '',
  tourDone: false,
  accent: 'noite',
  typewriter: false,
  focusParagraph: false,
  keySound: 'nenhum',
  shareProgress: true,
  celebrate: true,
  birthCards: true,
  autoBackup: false,
}

const KEY = 'papirus:prefs'
const SECTORS: Prefs['sector'][] = ['escrita', 'rpg', 'oficina', 'comunidade']

function read(): Prefs {
  try {
    // O Ler/Editar da ficha saiu (a ficha é uma página só): o modo antigo guardado não vale mais.
    localStorage.removeItem('papirus:ficha-modo')
    const raw = localStorage.getItem(KEY)
    // A chave dos testes antigos (da migração para a Nova cara) não vale mais.
    localStorage.removeItem('papirus:cara-antiga')
    // A grade "O que vamos criar hoje?" saiu do alto das Fichas (mora no "+"): o aberto/fechado guardado não vale mais.
    localStorage.removeItem('papirus:criar-hoje')
    if (!raw) return DEFAULT_PREFS
    const saved = JSON.parse(raw) as Partial<Prefs>
    // Os atalhos que se escolhiam para a barra de baixo (cara antiga) não valem mais: a barra é fixa.
    delete (saved as { phoneShortcuts?: unknown }).phoneShortcuts
    delete (saved as { campaignShortcuts?: unknown }).campaignShortcuts
    // Um setor que não existe mais (o "Mundos", que durou pouco) volta para a Escrita.
    if (saved.sector && !SECTORS.includes(saved.sector)) delete saved.sector
    // A Wiki deixou de ser área do menu: se ficou guardada como escondida, deixa de estar.
    // Primeira vez: lê sem quebrar (parte desconhecida, de outra versão, fica de fora).
    // O menu sem os modos saiu (plano 08, fase 5): o "Usar modos" desligado guardado não vale mais.
    delete (saved as { modos?: unknown }).modos
    if ('firstSteps' in saved) saved.firstSteps = cleanFirstSteps(saved.firstSteps)
    if (saved.menus) saved.menus = Object.fromEntries(Object.entries(saved.menus).map(([k, v]) => [k, (v ?? []).filter((x) => (x as string) !== 'wiki')]))
    // A Nova cara é a cara de todos (decisão de 30/11/2026): a chave antiga guardada não vale mais.
    delete (saved as { novaCara?: boolean }).novaCara
    // As nove cores de antes viraram três temas (03/12/2026).
    if ('accent' in saved) saved.accent = cleanAccent(saved.accent)
    if ('contaConvite' in saved && saved.contaConvite !== 'fechado') delete saved.contaConvite
    // A Chegada: só verdadeiro ou falso (qualquer outra coisa volta ao padrão, ligada).
    if ('chegada' in saved && typeof saved.chegada !== 'boolean') delete saved.chegada
    if ('pergunta' in saved && typeof saved.pergunta !== 'boolean') delete saved.pergunta
    if ('medalhas' in saved && typeof saved.medalhas !== 'boolean') delete saved.medalhas
    if ('folga' in saved && typeof saved.folga !== 'boolean') delete saved.folga
    if ('combinado' in saved) {
      const combinado = cleanPlan(saved.combinado)
      if (combinado) saved.combinado = combinado
      else delete saved.combinado
    }
    if ('cuidar' in saved) {
      const dia = saved.cuidar
      if (typeof dia !== 'number' || !Number.isInteger(dia) || dia < 0 || dia > 6) delete saved.cuidar
    }
    // O perfil: só os valores conhecidos (um de outra versão volta a perguntar, sem quebrar).
    if ('perfil' in saved) {
      const perfil = cleanPerfil(saved.perfil)
      if (perfil) saved.perfil = perfil
      else delete saved.perfil
    }
    return { ...DEFAULT_PREFS, ...saved, continuity: { ...DEFAULT_PREFS.continuity, ...saved.continuity } }
  } catch {
    return DEFAULT_PREFS
  }
}

export function usePrefs() {
  const [prefs, setPrefs] = useState<Prefs>(read)
  const themeSeen = useRef(false)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(prefs))
    } catch {
      // Sem armazenamento: as preferências valem só nesta visita.
    }
    const root = document.documentElement
    // Trocar claro/escuro (ou o tema) acontece com uma transição curta de cor, não de uma vez; na abertura, não.
    const before = root.getAttribute('data-theme')
    const now = prefs.theme === 'sistema' ? null : prefs.theme === 'escuro' ? 'dark' : 'light'
    if (themeSeen.current && before !== now && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.classList.add('theme-fade')
      window.setTimeout(() => root.classList.remove('theme-fade'), 320)
    }
    themeSeen.current = true
    if (prefs.theme === 'sistema') root.removeAttribute('data-theme')
    else root.setAttribute('data-theme', prefs.theme === 'escuro' ? 'dark' : 'light')
    // A letra do app inteiro cresce junto (tudo que é medido em rem): para quem lê de longe ou com letra grande.
    root.style.fontSize = prefs.appScale === 'maior' ? '125%' : prefs.appScale === 'grande' ? '112.5%' : ''
    if (prefs.tabsBottom) root.setAttribute('data-abas', 'baixo')
    else root.removeAttribute('data-abas')
    const accent = accentAttr(prefs.accent)
    if (accent) root.setAttribute('data-accent', accent)
    else root.removeAttribute('data-accent')
  }, [prefs])

  const setPref = useCallback(<K extends keyof Prefs>(key: K, value: Prefs[K]) => {
    setPrefs((p) => ({ ...p, [key]: value }))
  }, [])

  return { prefs, setPref, setPrefs }
}

/** Lembra pequenos valores por navegador (ex.: última cena aberta). */
export function remember(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(`papirus:${key}`)
    else localStorage.setItem(`papirus:${key}`, value)
  } catch {
    // Ignorado.
  }
}

export function recall(key: string): string | null {
  try {
    return localStorage.getItem(`papirus:${key}`)
  } catch {
    return null
  }
}
