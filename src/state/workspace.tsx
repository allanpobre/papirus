import { createContext, useContext, useMemo } from 'react'
import { bookOnly } from '../model/universe'
import type { Universe } from '../model/schema'
import type { Library, UniverseRepository } from '../persistence/repository'
import type { FolderSync } from '../persistence/useFolderSync'
import type { SaveStatus } from '../persistence/useUniverse'
import type { LiveSource, Presence } from '../share/useLiveSync'
import type { Prefs } from './prefs'
import type { UniverseKind } from '../model/kind'
import type { Modo } from '../shell/modes'

export type View =
  | 'inicio'
  | 'escrever'
  | 'livro'
  /** O Início da seção Mundo (celular). */
  | 'mundo'
  | 'fichas'
  | 'relacoes'
  | 'timeline'
  | 'atlas'
  /** A História vista de cima (a Visão); na campanha, abre as pistas. */
  | 'historia'
  | 'tramas'
  | 'conhecimento'
  /** As cenas da história (até dez/2026, a “Estrutura”). O modo Organizar são as outras quatro, de baixo. */
  | 'organizar'
  | 'arrumar'
  | 'completar'
  | 'nomes'
  | 'trazer'
  | 'archivist'
  | 'oficina'
  | 'rpg'
  | 'inbox'
  | 'config'
  | 'wiki'
  | 'guia'

export interface Nav {
  view: View
  /** Registro aberto na vista (ficha, cena, sessão…). */
  id?: string | null
}

export interface ToastOptions {
  /** Ação oferecida no aviso, como "Desfazer". */
  action?: { label: string; run: () => void }
  tone?: 'info' | 'erro'
}

export interface Workspace {
  universe: Universe
  update: (change: (u: Universe) => Universe) => void
  status: SaveStatus
  flush: () => Promise<void>
  repo: UniverseRepository
  library: Library
  prefs: Prefs
  setPref: <K extends keyof Prefs>(key: K, value: Prefs[K]) => void
  nav: Nav
  /** Vai para uma tela (e registro). Vira um passo do "voltar"; `replace` troca o passo atual (ex.: depois de apagar). */
  go: (view: View, id?: string | null, options?: { replace?: boolean }) => void
  /** A seta "voltar" do próprio app: volta de verdade se o passo anterior for esse lugar. */
  goBack: (view: View, id?: string | null) => void
  /** Mostra o resumo de uma ficha num painel lateral, sem sair do lugar. */
  peek: (entityId: string | null) => void
  toast: (message: string, options?: ToastOptions) => void
  /**
   * Aplica uma mudança e oferece "Desfazer" por alguns segundos.
   * O desfazer restaura o universo inteiro de antes da mudança.
   */
  undoable: (message: string, change: (u: Universe) => Universe) => void
  closeUniverse: () => void
  /** Cópia do universo numa pasta do computador. */
  folder: FolderSync
  /** Baixa o backup completo em JSON e registra a data. */
  /** Baixa o backup deste universo; `false` se não deu para montar a cópia (a pessoa já foi avisada). */
  downloadBackup: () => Promise<boolean>
  /** Abre a janela da conta (entrar ou criar). */
  openAccount: () => void
  openCapture: () => void
  openSearch: () => void
  /** Abre o tour guiado pela tela. */
  startTour: () => void
  /** De onde veio o universo: deste navegador, compartilhado por alguém ou pelo link de leitura. */
  source: LiveSource
  /** Só leitura: nada pode ser mudado (o servidor também não aceitaria). */
  readOnly: boolean
  /** Outras pessoas com este universo aberto agora. */
  others: Presence[]
  /** Muda quando o texto de uma cena chega de fora, para o editor recarregar. */
  remoteRev: Record<string, number>
  setEditingScene: (sceneId: string | null) => void
  /** Abre a janela de compartilhar este universo. */
  /** Abre a janela de compartilhar; `link` já escolhe o jeito do link (da página Wiki, a wiki). */
  openShare: (link?: 'wiki' | 'livro') => void
  /** Abre o modo leitor (o livro com o caderno sem spoiler). */
  openReader: () => void
  /** Abre a janela "O que mudou" (com uma mudança já aberta, se vier o id dela no histórico). */
  showChanges: (focusId?: string | null) => void
  /** Abre a diagramação do livro (PDF para imprimir); `focus` abre direto numa parte. */
  openBookDesigner: (bookId?: string, focus?: 'grafica') => void
  /** Escrita ou campanha: decide o menu e a tela de abertura. */
  kind: UniverseKind
  /** Áreas escondidas do menu neste universo. */
  hiddenViews: View[]
  /** Muda as áreas escondidas (vale para todos os universos deste tipo). */
  setHiddenViews: (views: View[]) => void
  /** Primeira vez: as partes que ainda esperam o uso (já estão em `hiddenViews`). */
  waitingViews: View[]
  /** "Mostrar todas": desliga a primeira vez de vez. */
  showAllParts: () => void
  /**
   * O livro escolhido no alto (uma história do universo), ou null para todos. Escrever, Trama, Mundo
   * e Publicar mostram só o que é dele. Fica guardado neste aparelho, por universo.
   */
  bookId: string | null
  setBookId: (id: string | null) => void
  /** O modo aberto (Escrita, Mundo, Mesa, Organizar). */
  mode: Modo
  /** O lugar no menu onde a tela aberta põe as partes dela (a Mesa põe as quatro abas). */
  modeSlot: HTMLElement | null
}

export const WorkspaceContext = createContext<Workspace | null>(null)

export function useWorkspace(): Workspace {
  const ws = useContext(WorkspaceContext)
  if (!ws) throw new Error('useWorkspace fora do WorkspaceContext')
  return ws
}

/** O universo como as telas do manuscrito o mostram: só o livro escolhido no alto (ou tudo). */
export function useBookUniverse(): Universe {
  const { universe, bookId } = useWorkspace()
  return useMemo(() => bookOnly(universe, bookId), [universe, bookId])
}
