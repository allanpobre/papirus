import { ArrowLeft, ArrowLeftRight, BookMarked, BookOpen, ChevronDown, ChevronsLeft, Dices, House, LayoutGrid, ChevronsRight, Eye, GraduationCap, Moon, Sparkles, Sun, Library as LibraryIcon, LibraryBig, Menu, Search, Users, X, type LucideIcon } from 'lucide-react'
import { ConfirmButton } from '../ui/ConfirmButton'
import { ErrorBoundary } from '../ui/ErrorBoundary'
import { Picture } from '../images/Picture'
import { relativeDate } from '../logic/relativeDate'
import { canCreateAU, createAU } from '../logic/au'
import { AUBanner } from '../views/AUBanner'
import { keepVersion, versionLabel } from '../persistence/versions'
import { createPortal } from 'react-dom'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { withDailyStart } from '../logic/stats'
import { MANY_BARE, bareCount } from '../logic/tidy'
import { purgeTrash, track } from '../logic/history'
import { addBook, shelf } from '../export/shelf'
import { authClient, useAccount } from '../account/auth'
import { syncedMap } from '../account/cloud'
import type { Scene, Universe } from '../model/schema'
import { addScene, draftInbox, insert, manuscriptOrder, updateScene, patch, inBook, bookIdsOf, seriesId, isSeries, bookOnly, chosenBook } from '../model/universe'
import { marcarFala } from '../logic/novela'
import type { Library } from '../persistence/repository'
import { downloadText, fileNameFor } from '../export/download'
import { useFolderSync } from '../persistence/useFolderSync'
import { useUniverse, type SaveStatus } from '../persistence/useUniverse'
import { recall, remember, type usePrefs } from '../state/prefs'
import { WorkspaceContext, useWorkspace, type Nav, type ToastOptions, type View, type Workspace } from '../state/workspace'
import { useMediaQuery } from '../ui/useMediaQuery'
import { useCodexSync } from '../share/useCodexSync'
import { useTvFeed } from '../share/tvWindow'
import { setOutsideSession } from '../rpg/sessionFocus'
import { sendToRoteiro } from '../rpg/sessionLife'
import { sceneFromTreino } from '../treino/sceneFromTreino'
import { onIncomingSheet, useTableRolls } from '../share/useTableRolls'
import { openSheetInMesa } from '../views/rpg/openInMesa'
import { isLocalOnly, isSample } from '../model/sample'
import { wordsToday } from '../logic/stats'
import { recordToday } from '../social/dailyWords'
import { progressToShare, shareProgress } from '../social/activity'
import { useCommunityAge } from '../social/useCommunityAge'
import { ShelfSync } from '../social/useShelfSync'
import { AccountButton } from '../account/AccountButton'
import { Tour } from './Tour'
import { usePlay } from './usePlay'
import { backState, backTo, navigateTo, onBackNavigate } from './backStack'
import { useBackLayer } from '../ui/useBackLayer'
import { useImageSync } from '../images/useImageSync'
import { backupOf } from '../persistence/backupFile'
import { onSceneImageError } from '../editor/imageErrors'
import { guessGuide } from '../oficina/guides'
import { isReadOnly, useLiveSync, type LiveSource } from '../share/useLiveSync'
import { MobileSaveStatus } from '../ui/MobileSaveStatus'
import { useSlide } from '../ui/useSlide'
import { useReadOnlyInputs } from './useReadOnlyInputs'
import { shortName } from '../share/sharing'
import { readerCopy } from '../share/readerCopy'
import type { SendComment } from '../reader/ReaderComment'
import { commentSender } from '../share/feedback'
import { Brand } from './Brand'
import { WritingGate } from './WritingGate'
import { useMesaSector } from '../rpg/useMesaSector'
import { useNovaFlag, useWorldClimate } from '../ui/useWorldClimate'
import { BAND_HIDDEN, BookBand, BookCovers } from '../ui/BookShelf'
import { GeneratedCover } from '../ui/GeneratedCover'
import { MovedHint } from '../ui/MovedHint'
import { Modal } from '../ui/Modal'
import { TOOL_HINTS } from './toolsList'
import { NovidadesDialog } from '../novidades/NovidadesDialog'
import { takeUnseen } from '../novidades/novidades'
import { climaOf } from '../model/climas'
import { linkPlayerSheets } from '../rpg/oneCharacter'
import { mesaTheme } from '../rpg/themes'
import { syncWorldBonuses } from '../rpg/worldBonuses'
import { syncMonstersFromWorld } from '../rpg/bestiary'
import { newlyReady, waitingViews } from '../logic/firstSteps'
import { firstView, hiddenViewsFor, menuToSave, universeKind } from '../model/kind'
import { ALL_ITEMS, CONFIG_ITEM, TOOLS, type NavItem } from './nav'
import { OtherUniverses } from './OtherUniverses'
import { menuFacts } from './menuFacts'
import { cleanModo, firstModo, fitModo, hasWriting, markedView, modeHome, modeOf, modeOwner, modesShown, modeViews, MODOS, withWorldHome, type Modo } from './modes'
import { OPEN_SECTIONS, OPEN_UNIVERSE_SHEET, openSections } from './universeSheetEvent'
import { MESA_PARTS, MESA_PARTS_PHONE, openMesaPart, openMesaTab, type RpgPart } from '../views/rpg/mesaParts'
import { CaptureDialog } from './CaptureDialog'
import { ChangesModal } from '../views/WhatChanged'
import { deviceKind } from '../logic/device'
import { findCopies } from '../logic/copies'
import { PeekDrawer } from './PeekDrawer'
import { SearchPalette } from './SearchPalette'
import { ReplaceHost } from '../views/write/ReplaceHost'
import { CareHost } from '../views/CareHost'
import { DayCloseHost } from '../views/DayCloseHost'
import { openVisit } from '../state/visit'
import { VisitStamp } from '../views/VisitStamp'
import { migrateParents } from '../model/lists'
import { modKey } from '../ui/keys'
import { typingOrDialog } from './keys'
import { ShortcutsDialog } from './ShortcutsDialog'

const OficinaPage = lazy(() => import('../oficina/OficinaPage').then((m) => ({ default: m.OficinaPage })))
const ShareDialog = lazy(() => import('../share/ShareDialog').then((m) => ({ default: m.ShareDialog })))
const AccountDialog = lazy(() => import('../account/AccountDialog').then((m) => ({ default: m.AccountDialog })))
const ReaderView = lazy(() => import('../reader/ReaderView').then((m) => ({ default: m.ReaderView })))
const HomeView = lazy(() => import('../views/HomeView'))
const WriteView = lazy(() => import('../views/write/WriteView'))
const WorldHome = lazy(() => import('../views/WorldHome'))
const EntitiesView = lazy(() => import('../views/EntitiesView'))
const GraphView = lazy(() => import('../views/GraphView'))
const TimelineView = lazy(() => import('../views/TimelineView'))
const AtlasView = lazy(() => import('../views/AtlasView'))
const StoryView = lazy(() => import('../views/StoryView'))
const SeedsView = lazy(() => import('../views/SeedsView'))
const KnowledgeView = lazy(() => import('../views/KnowledgeView'))
const OrganizeView = lazy(() => import('../views/OrganizeView'))
const TidyView = lazy(() => import('../views/TidyView'))
const CompleteQueue = lazy(() => import('../views/CompleteQueue'))
const NamesView = lazy(() => import('../views/NamesView'))
const TrazerView = lazy(() => import('../views/TrazerView'))
const RpgView = lazy(() => import('../views/rpg/RpgView'))
const InboxView = lazy(() => import('../views/InboxView'))
const ArchivistView = lazy(() => import('../views/ArchivistView'))
const SettingsView = lazy(() => import('../views/SettingsView'))
const BookView = lazy(() => import('../views/BookView'))
const WikiView = lazy(() => import('../views/WikiView'))
const GuideView = lazy(() => import('../views/GuideView'))
const BookDesigner = lazy(() => import('../book/BookDesigner'))

const STATUS_LABEL: Record<SaveStatus, string> = {
  salvo: 'Salvo',
  pendente: 'Alterações não salvas',
  salvando: 'Salvando…',
  erro: 'Erro ao salvar — tentando de novo',
}

interface Props {
  library: Library
  initial: Universe
  /** A tela que a pessoa pediu ao abrir; com ela, o universo não abre no Início. */
  askedView?: View
  recovered: boolean
  prefsApi: ReturnType<typeof usePrefs>
  onClose: () => void
  onOpenOther: (u: Universe) => void
  /** Abre outro universo da biblioteca direto daqui (a folha do universo, no celular). */
  onSwitch: (id: string) => void
  /** Universo de outra pessoa ou aberto pelo link de leitura. Padrão: deste navegador. */
  source?: LiveSource
}

const OWN: LiveSource = { kind: 'proprio' }

interface ToastItem extends ToastOptions {
  id: number
  message: string
}

/** Universos que já avisaram das cópias de conflitos antigos nesta abertura do app. */
const copiesWarned = new Set<string>()

export function WorkspaceShell({ library, initial, askedView, recovered, prefsApi, onClose, onOpenOther, onSwitch, source = OWN }: Props) {
  const { universe, status, saveError, update: write, flush, repo, parked, resume, reloads } = useUniverse(library, initial, recovered)
  // Parado: o mesmo universo foi aberto em outra aba (só leitura aqui até "Continuar aqui").
  const readOnly = isReadOnly(source) || parked
  // Quem só vê pode criar um AU se o autor autorizou (Compartilhar › "Pode ver e criar um AU").
  const [auAllowed, setAuAllowed] = useState(false)
  // "Fica dentro de" agora é só de lugar: quem não é lugar passa para uma lista da ficha (uma vez, ao abrir).
  useEffect(() => {
    if (!readOnly) write((u) => migrateParents(u))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [shareOpen, setShareOpen] = useState(false)
  const [shareLink, setShareLink] = useState<'wiki' | 'livro' | undefined>(undefined)
  // Lê sem apagar e apaga depois de montar (apagar dentro do useState perdia o pedido numa montagem dupla).
  const [readerOpen, setReaderOpen] = useState(() => Boolean(recall('abrir-leitor')))
  // Quem chegou da apresentação só para ler (“Ou só ler o livro”): fechar o leitor volta para lá, não para a área de
  // quem escreve (feedback das personas, Beto).
  const readerFromLink = useRef(
    (() => {
      if (!readerOpen || !document.referrer) return false
      const from = new URL(document.referrer, location.href)
      // Só a apresentação (fora de /app): uma recarga dentro do app não conta.
      return from.origin === location.origin && !/\/app(\/|$)/.test(from.pathname)
    })(),
  )
  // Guardado uma vez: fechar esse leitor volta à apresentação, então vale para a vida da tela.
  const [veioSoLer] = useState(() => readerFromLink.current)
  useEffect(() => {
    if (readerOpen) remember('abrir-leitor', null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // A Oficina é uma página à parte, por cima da área de trabalho.
  const [oficinaOpen, setOficinaOpen] = useState(false)
  const [bookOpen, setBookOpen] = useState<string | null>(null)
  const [bookFocus, setBookFocus] = useState<'grafica' | undefined>()
  const closeBook = useCallback(() => setBookOpen(null), [])
  const [sampleNoteClosed, setSampleNoteClosed] = useState(() => recall('exemplo-aviso') === 'fechado')
  // O livro escolhido no alto. Um livro que não existe mais (apagado, ou de outra versão) vale como "todos".
  const [bookPick, setBookPick] = useState<string | null>(() => recall(`livro:${initial.id}`))
  // Um livro ou uma série (ids com vírgula): valem só os livros que ainda existem; uma série que ficou com um só vira esse livro.
  const bookId = bookPick && universe.stories.length > 1 ? seriesId(universe, bookIdsOf(bookPick) ?? []) : null
  const setBookId = useCallback(
    (id: string | null) => {
      setBookPick(id)
      remember(`livro:${universe.id}`, id)
    },
    [universe.id],
  )
  const [editingScene, setEditingScene] = useState<string | null>(null)
  const [remoteRev, setRemoteRev] = useState<Record<string, number>>({})
  // Releu o que outra aba salvou: cada cena aberta recomeça com o texto de lá.
  useEffect(() => {
    if (!reloads) return
    setRemoteRev((r) => Object.fromEntries(universe.scenes.map((sc) => [sc.id, (r[sc.id] ?? 0) + 1])))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloads])
  const { prefs, setPref } = prefsApi
  const folder = useFolderSync(library, repo, universe, status)
  useCodexSync(universe, prefs)
  useTvFeed(universe, !parked)
  // Palavras de hoje deste universo, para os desafios de escrita (somam todos os universos).
  useEffect(() => {
    // Palavras do exemplo não contam para a meta nem para os desafios.
    if (readOnly || isLocalOnly(universe)) return
    const t = setTimeout(() => recordToday(universe.id, wordsToday(universe)), 1500)
    return () => clearTimeout(t)
  }, [universe, readOnly])
  const [accountOpen, setAccountOpen] = useState(false)
  const [tourOpen, setTourOpen] = useState(false)
  const [toolsOpen, setToolsOpen] = useState(() => recall('rail-ferramentas') !== 'fechado')
  // O tour não abre sozinho: a primeira vez começa pelos Primeiros passos do Início. Ele fica no
  // (?) de cada tela, no "Refazer o tour" dos Ajustes e no fim dos Primeiros passos.
  const [nav, setNav] = useState<Nav>(() => {
    // Reaberto pelo Android (ou recarregado): volta para a mesma tela e o mesmo registro.
    const back = backState()
    const last = recall(`vista:${initial.id}`) as View | null
    const usual: Nav = back.u === initial.id && back.view && back.view !== 'oficina' ? { view: back.view, id: back.id ?? null } : { view: last && last !== 'oficina' ? last : firstView(initial) }
    // Primeira vez no dia (ou depois de horas fora): o universo abre no Início, que recebe a pessoa. Desliga-se em Ajustes.
    const visit = openVisit(initial, { enabled: prefs.chegada !== false && !askedView, wouldOpen: usual.view })
    return visit.arrived ? { view: 'inicio' } : usual
  })
  const navRef = useRef(nav)
  // A tela em que o universo abriu (decide a animação de entrada).
  const [openedIn] = useState(nav.view)
  // O passo atual do histórico passa a ser este universo, nesta tela.
  useEffect(() => {
    navigateTo({ u: initial.id, view: navRef.current.view, id: navRef.current.id ?? null }, true)
  }, [initial.id])
  // "Voltar" do aparelho: a tela (e o registro) do passo anterior.
  useEffect(
    () =>
      onBackNavigate((st) => {
        if (st.u !== initial.id || !st.view) return
        const next = { view: st.view, id: st.id ?? null }
        navRef.current = next
        setNav(next)
        remember(`vista:${initial.id}`, st.view)
      }),
    [initial.id],
  )
  const [peekId, setPeekId] = useState<string | null>(null)
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [searchOpen, setSearchOpen] = useState(false)
  const [captureOpen, setCaptureOpen] = useState(false)
  // "O que mudou": aberta pelo aviso (com a mudança já aberta) ou pelos Ajustes.
  const [changesOpen, setChangesOpen] = useState<{ focusId: string | null } | null>(null)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  // Alt+1…9: as áreas na ordem do menu (preenchida a cada desenho).
  const areaOrder = useRef<View[]>([])
  const toastSeq = useRef(0)

  // Registra o total de palavras no início do dia, para a meta diária. Sem mexer na data: não é mudança da pessoa.
  useEffect(() => {
    if (!readOnly) write((u) => purgeTrash(withDailyStart(u)), { keepDate: true })
  }, [write, readOnly])

  // Repetir uma nova tentativa de salvar se a anterior falhou (sem inventar mudança: a data não muda).
  useEffect(() => {
    if (status !== 'erro') return
    const t = setTimeout(() => void flush(), 5000)
    return () => clearTimeout(t)
  }, [status, flush])

  // O mais novo do universo e do livro escolhido, para o `go` saber sem mudar a cada letra digitada.
  const latest = useRef({ universe, bookId })
  useEffect(() => {
    latest.current = { universe, bookId }
  })
  const go = useCallback(
    (view: View, id: string | null = null, options: { replace?: boolean } = {}) => {
      if (view === 'oficina') return setOficinaOpen(true)
      // Ir a uma cena de outro livro (o bilhete, a busca, "onde parei"): o livro escolhido passa a ser o dela
      // (ou "todos", se a cena é solta), para a cena aparecer na lista e o resto da tela seguir com ela.
      if (view === 'escrever' && id) {
        const { universe: u, bookId: chosen } = latest.current
        const scene = chosen ? u.scenes.find((s) => s.id === id) : undefined
        if (scene && !inBook(chosen, scene.storyId)) setBookId(scene.storyId)
      }
      navigateTo({ u: initial.id, view, id }, options.replace)
      navRef.current = { view, id }
      setNav({ view, id })
      remember(`vista:${initial.id}`, view)
    },
    [initial.id, setBookId],
  )
  // O tour passeia pelas telas sem encher o "voltar" de passos.
  const tourGo = useCallback((view: View) => go(view, null, { replace: true }), [go])
  const goBack = useCallback(
    (view: View, id: string | null = null) =>
      backTo({ u: initial.id, view, id }, () => {
        navRef.current = { view, id }
        setNav({ view, id })
      }),
    [initial.id],
  )

  const toast = useCallback((message: string, options: ToastOptions = {}) => {
    const id = ++toastSeq.current
    setToasts((t) => [...t.slice(-2), { id, message, ...options }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), options.action ? 7000 : 3500)
  }, [])

  // Só leitura: nenhuma mudança passa (e um aviso explica, no máximo a cada poucos segundos).
  const lastBlocked = useRef(0)
  // Cada mudança feita aqui passa pela lixeira e pelo histórico, com o nome de quem fez.
  const account = useAccount()
  const myEmail = account.user?.email
  const auKey = (universe.settings.au?.allowed ?? []).join(',')
  useEffect(() => {
    if (source.kind !== 'ver') return
    let off = false
    void canCreateAU(universe, myEmail).then((ok) => !off && setAuAllowed(ok))
    return () => {
      off = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só a lista de autorizados importa
  }, [source.kind, auKey, myEmail])
  // Desafio do dia, meta e medalhas: comemora o que for novo.
  usePlay(universe, library, readOnly, prefs.celebrate, prefs.medalhas !== false, toast)
  const community = useCommunityAge().answer
  // Meta do dia batida: os amigos ficam sabendo (uma vez por dia; dá para desligar no perfil).
  const goal = universe.settings.dailyWordGoal
  const userId = account.user?.id
  const accountServer = account.server
  useEffect(() => {
    if (!userId || !accountServer || !prefs.shareProgress || community === 'nao' || readOnly || isLocalOnly(universe)) return
    const t = setTimeout(() => {
      if (progressToShare(userId, goal)) void authClient(accountServer).then((sb) => shareProgress(sb, userId, goal)).catch(() => undefined)
    }, 3000)
    return () => clearTimeout(t)
  }, [universe, userId, accountServer, goal, prefs.shareProgress, readOnly, community])
  // Imagens: vêm do servidor da conta (ou do link de leitura) e, com conta, sobem sozinhas.
  useImageSync({
    universe,
    server: source.kind === 'link' ? source.server : accountServer,
    userId: userId ?? null,
    canUpload: !readOnly && !isLocalOnly(universe),
    onError: (m) => toast(m, { tone: 'erro' }),
    update: readOnly ? undefined : write,
  })
  // Erros ao colar ou arrastar imagem no texto da cena.
  useEffect(() => {
    onSceneImageError((m) => toast(m, { tone: 'erro' }))
  }, [toast])
  const me = useRef<string | null>(null)
  useEffect(() => {
    me.current = account.user?.email ? shortName(account.user.email) : null
  }, [account.user?.email])
  const tracked = useCallback(
    (change: (u: Universe) => Universe) =>
      write((before) => {
        // Aberto de um dia para o outro: a primeira mudança do dia marca de onde ele começou.
        const u = withDailyStart(before)
        return track(u, change(u), me.current, undefined, deviceKind())
      }),
    [write],
  )
  const update = useMemo(() => {
    if (!readOnly) return tracked
    return () => {
      if (Date.now() - lastBlocked.current < 4000) return
      lastBlocked.current = Date.now()
      toast(
        parked
          ? 'Este universo está aberto em outra aba. Toque em “Continuar aqui” para escrever nesta.'
          : source.kind === 'link'
            ? 'Você está lendo pelo link: aqui nada pode ser mudado.'
            : 'Este universo foi compartilhado só para ver. Peça a quem é dono para poder editar.',
      )
    }
  }, [readOnly, tracked, toast, source.kind, parked])
  useReadOnlyInputs(readOnly)
  // Rolagens feitas pelos jogadores no Codex chegam aqui, vão para o registro e para a bandeja da mesa.
  useTableRolls(universe, prefs, tracked, !readOnly)
  // Um jogador criou o próprio personagem pelo convite: o mestre fica sabendo, com um atalho para a ficha.
  const universeId = universe.id
  useEffect(
    () =>
      onIncomingSheet((s) =>
        toast(`${s.player || 'Um jogador'} criou ${s.name} pelo convite.`, {
          action: {
            label: 'Abrir',
            run: () => {
              openSheetInMesa(universeId, s.groupId, s.sheetId)
              go('rpg')
            },
          },
        }),
      ),
    [toast, go, universeId],
  )
  // Bônus do mundo na ficha de jogo (espécie, cultura): sempre em dia com as fichas e ligações.
  useEffect(() => {
    if (readOnly || universe.sheets.length === 0) return
    if (syncWorldBonuses(universe) !== universe) tracked((u) => syncWorldBonuses(u))
  }, [universe, readOnly, tracked])
  // E os inimigos do bestiário que vieram de uma ficha do Mundo acompanham o "No jogo" dela.
  useEffect(() => {
    if (readOnly || !universe.monsters.some((m) => m.entityId)) return
    if (syncMonstersFromWorld(universe) !== universe) tracked((u) => syncMonstersFromWorld(u))
  }, [universe, readOnly, tracked])
  // Um personagem só: uma vez por universo, os personagens de jogador de antes ganham a ficha no Mundo.
  const playersLinked = universe.settings.playersLinked
  const hasSheets = universe.sheets.length > 0
  useEffect(() => {
    if (readOnly || playersLinked || !hasSheets) return
    tracked((u) => {
      const next = linkPlayerSheets(u)
      return { ...next, settings: { ...next.settings, playersLinked: true } }
    })
  }, [readOnly, playersLinked, hasSheets, tracked])

  const applyRemote = useCallback(
    (next: Universe, changedScenes: string[]) => {
      write(() => next)
      if (changedScenes.length)
        setRemoteRev((r) => {
          const out = { ...r }
          for (const id of changedScenes) out[id] = (out[id] ?? 0) + 1
          return out
        })
    },
    [write],
  )
  const others = useLiveSync({
    lib: library,
    universe,
    status,
    source,
    sceneId: editingScene,
    entityId: nav.view === 'fichas' ? (nav.id ?? null) : null,
    applyRemote,
    notify: (message, tone, action) => toast(message, { tone, action }),
    showChanges: (focusId) => setChangesOpen({ focusId }),
  })

  // Cópias "(versão de …)" de conflitos antigos: um aviso por universo em cada abertura do app, com o caminho para arrumar.
  useEffect(() => {
    if (readOnly || copiesWarned.has(initial.id)) return
    const n = findCopies(universe).length
    if (!n) return
    copiesWarned.add(initial.id)
    toast(`Há ${n === 1 ? 'uma cópia' : `${n} cópias`} “(versão de …)” de conflitos antigos neste universo.`, { action: { label: 'Arrumar', run: () => go('config', 'historico') } })
  }, [readOnly, universe, initial.id, toast, go])

  const undoable = useCallback(
    (message: string, change: (u: Universe) => Universe) => {
      let before: Universe | undefined
      update((u) => {
        before = u
        return change(u)
      })
      toast(message, {
        action: {
          label: 'Desfazer',
          run: () => before && update(() => ({ ...before!, updatedAt: new Date().toISOString() })),
        },
      })
    },
    [update, toast],
  )

  const markBackup = useCallback(
    (changes: { last?: string; snoozeUntil?: string }) =>
      setPref('backups', { ...prefs.backups, [initial.id]: { ...prefs.backups[initial.id], ...changes } }),
    [prefs.backups, initial.id, setPref],
  )

  const downloadBackup = useCallback(async () => {
    const date = new Date().toISOString().slice(0, 10)
    // Tudo dentro do arquivo (imagens, versões guardadas, o livro escolhido): o backup sozinho basta para ter tudo de volta.
    try {
      const file = await backupOf(repo, universe)
      downloadText(fileNameFor(`${universe.name}-backup-${date}`, 'json'), JSON.stringify(file, null, 2), 'application/json')
    } catch {
      toast('Não deu para baixar a cópia. Tente de novo ou guarde na sua conta.')
      return false
    }
    markBackup({ last: new Date().toISOString() })
    return true
  }, [universe, repo, markBackup, toast])

  // Momento de abertura do universo: o lembrete é avaliado uma vez por visita.
  const [openedAt] = useState(() => Date.now())
  // Lembrete de backup: universo com conteúdo, sem backup há 7 dias e sem pasta sincronizada.
  const backupInfo = prefs.backups[initial.id] ?? {}
  const lastBackup = Date.parse(backupInfo.last ?? universe.createdAt)
  const hasContent = universe.scenes.some((s) => s.text.trim()) || universe.entities.length > 0
  // Na conta (já sincronizado), a cópia na nuvem é o backup.
  const inCloud = Boolean(account.user && syncedMap(account.user.id)[initial.id])
  const backupDue =
    source.kind === 'proprio' && !isLocalOnly(universe) && hasContent && !inCloud && folder.state !== 'ok' && folder.state !== 'escrevendo' && openedAt - lastBackup > 7 * 24 * 3600 * 1000
  const needsBackup = backupDue && !prefs.autoBackup && (!backupInfo.snoozeUntil || openedAt > Date.parse(backupInfo.snoozeUntil))
  // Backup automático: uma vez por semana, ao abrir, o arquivo baixa sozinho.
  const autoDone = useRef(false)
  useEffect(() => {
    if (!backupDue || !prefs.autoBackup || autoDone.current) return
    const t = setTimeout(() => {
      autoDone.current = true
      downloadBackup()
      toast('Backup da semana baixado (veja em Downloads).')
    }, 2500)
    return () => clearTimeout(t)
  }, [backupDue, prefs.autoBackup, downloadBackup, toast])

  const kind = universeKind(universe)
  /**
   * O clima da Mesa (cores e letras do tema): numa campanha, o universo inteiro; num livro, só
   * dentro da Mesa. O menu não muda com o caminho: a ordem é a do tipo do universo.
   */
  const mesaClimate = kind === 'campanha' || nav.view === 'rpg'
  // Numa campanha, o universo inteiro fica no clima da mesa (o tema do grupo aberto).
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')
  const campaignGroup = universe.groups.find((g) => g.id === recall(`rpg-grupo:${universe.id}`)) ?? universe.groups[0]
  // A tela da Mesa no celular fica no escuro; a moldura pede o mesmo, para não depender de qual das duas pede por último.
  const mesaNight = useMediaQuery('(max-width: 760px)') && nav.view === 'rpg'
  useMesaSector(mesaTheme(campaignGroup?.theme), mesaNight || prefs.theme === 'escuro' || (prefs.theme === 'sistema' && systemDark), { enabled: mesaClimate, night: mesaNight })
  // Novidades: depois de uma atualização, um aviso leva a "O que mudou" (que também fica no Menu).
  const [newsOpen, setNewsOpen] = useState(false)
  const [newsUnseen, setNewsUnseen] = useState(false)
  useEffect(() => {
    if (!takeUnseen()) return
    setNewsUnseen(true)
    toast('O Papirus mudou. Veja o que há de novo.', { action: { label: 'Ver', run: () => setNewsOpen(true) } })
    // Só na abertura do universo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // Nova cara: o clima do mundo vale no app inteiro.
  useWorldClimate(climaOf(universe), universe.settings.climaModo ?? 'escuro')
  useNovaFlag(true)
  // Primeira vez mais curta: partes que esperam o uso (ex.: Ligações até haver duas fichas).
  const waiting = useMemo(() => waitingViews(universe, prefs.firstSteps), [universe, prefs.firstSteps])
  // No Simples, o Organizar aparece com muita ficha só com o nome e, depois de aparecer, fica (nada some no meio do trabalho,
  // mesmo que as fichas só com o nome baixem de 5 ao completá-las). Guardado no aparelho, por universo.
  const manyBare = useMemo(() => bareCount(universe) >= MANY_BARE, [universe])
  const organizeKey = `organizar:${universe.id}`
  const [organizeTick, setOrganizeTick] = useState(0)
  const organizeSeen = useMemo(() => recall(organizeKey) === '1', [organizeKey, organizeTick]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (manyBare && !organizeSeen) {
      remember(organizeKey, '1')
      setOrganizeTick((t) => t + 1)
    }
  }, [manyBare, organizeSeen, organizeKey])
  const organize = manyBare || organizeSeen
  // O Início do Mundo segue as Fichas: escondidas elas, ele sai junto (nunca se guarda sozinho).
  const hidden = useMemo(() => withWorldHome([...hiddenViewsFor(universe, prefs.menus, prefs.hiddenViews, { organize }), ...waiting]), [universe, prefs.menus, prefs.hiddenViews, waiting, organize])
  // O que ficou pronto aparece e não some mais (mesmo que a ficha seja apagada depois).
  useEffect(() => {
    const fresh = newlyReady(universe, prefs.firstSteps)
    if (fresh.length && prefs.firstSteps) setPref('firstSteps', { ...prefs.firstSteps, revealed: [...prefs.firstSteps.revealed, ...fresh] })
  }, [universe, prefs.firstSteps, setPref])
  // Os modos (Escrita, Mundo, Mesa, Organizar): o menu mostra só as partes do modo aberto, e o modo segue a tela.
  const [lastMode, setLastMode] = useState<Modo>(() => cleanModo(recall(`modo:${initial.id}`)) ?? firstModo(universeKind(initial) === 'campanha'))
  const phone = useMediaQuery('(max-width: 760px)')
  // No celular, o Início tem sempre a mesma barra: a da Escrita (numa campanha, a da Mesa), venha de onde vier.
  const mode = phone && nav.view === 'inicio' ? fitModo('escrita', hidden) : modeOf(nav.view, fitModo(lastMode, hidden), hasWriting(hidden))
  useEffect(() => {
    if (mode === lastMode) return
    setLastMode(mode)
    remember(`modo:${universe.id}`, mode)
  }, [mode, lastMode, universe.id])
  const [modeSlot, setModeSlot] = useState<HTMLElement | null>(null)
  const ws: Workspace = useMemo(
    () => ({
      universe,
      update,
      status,
      flush,
      repo,
      library,
      prefs,
      setPref,
      nav,
      go,
      goBack,
      peek: setPeekId,
      toast,
      undoable,
      closeUniverse: async () => {
        await flush()
        onClose()
      },
      openCapture: () => setCaptureOpen(true),
      openSearch: () => setSearchOpen(true),
      startTour: () => setTourOpen(true),
      folder,
      downloadBackup,
      openAccount: () => setAccountOpen(true),
      source,
      readOnly,
      others,
      remoteRev,
      setEditingScene,
      openShare: (link?: 'wiki' | 'livro') => {
        setShareLink(link)
        setShareOpen(true)
      },
      openReader: () => setReaderOpen(true),
      showChanges: (focusId = null) => setChangesOpen({ focusId }),
      openBookDesigner: (bookId?: string, focus?: 'grafica') => {
        setBookFocus(focus)
        // Sem livro escolhido: o primeiro da estante, ou um novo.
        let id = bookId ?? shelf(universe)[0]?.id
        if (!id)
          update((u) => {
            const [next, b] = addBook(u)
            id = b.id
            return next
          })
        setBookOpen(id ?? null)
      },
      kind,
      hiddenViews: hidden,
      setHiddenViews: (views: View[]) => setPref('menus', { ...prefs.menus, [kind]: menuToSave(universe, prefs.menus, prefs.hiddenViews, views, hidden) }),
      waitingViews: waiting,
      showAllParts: () => setPref('firstSteps', { active: false, revealed: prefs.firstSteps?.revealed ?? [] }),
      bookId,
      setBookId,
      mode,
      modeSlot,
    }),
    [universe, update, status, flush, repo, library, prefs, setPref, nav, go, goBack, toast, undoable, onClose, folder, downloadBackup, source, readOnly, others, remoteRev, kind, hidden, waiting, bookId, setBookId, mode, modeSlot],
  )

  // Arrastar texto selecionado sem querer inicia o "arrastar e soltar" do navegador, e alguns
  // visualizadores (como o app do Claude) cobrem a tela com uma camada de soltar arquivo.
  // Só o editor e o que é arrastável de propósito podem arrastar.
  useEffect(() => {
    const onDragStart = (e: DragEvent) => {
      const el = e.target instanceof Element ? e.target : (e.target as Node | null)?.parentElement
      if (el?.closest('.ProseMirror, [draggable="true"]')) return
      e.preventDefault()
    }
    document.addEventListener('dragstart', onDragStart, true)
    return () => document.removeEventListener('dragstart', onDragStart, true)
  }, [])

  // Atalhos globais.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'i') {
        e.preventDefault()
        setCaptureOpen(true)
      } else if (mod && e.key.toLowerCase() === 's') {
        // O salvamento é automático; Ctrl+S só antecipa.
        e.preventDefault()
        void flush()
      } else if (e.altKey && !mod && /^Digit[1-9]$/.test(e.code)) {
        // Alt+1…9: vai para a área nessa posição do menu.
        const view = areaOrder.current[Number(e.code.slice(5)) - 1]
        if (view) {
          e.preventDefault()
          go(view)
        }
      } else if (e.key === '?' && !mod && !e.altKey && !typingOrDialog(e)) {
        e.preventDefault()
        setShortcutsOpen(true)
      }
    }
    const onOpen = () => setShortcutsOpen(true)
    window.addEventListener('keydown', onKey)
    window.addEventListener('papirus:atalhos', onOpen)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('papirus:atalhos', onOpen)
    }
  }, [flush, go])

  const openInbox = universe.inbox.filter((i) => i.status === 'aberto').length
  // Em telas médias (tablet), o menu começa recolhido para sobrar espaço para o texto.
  const medium = useMediaQuery('(min-width: 761px) and (max-width: 1180px)')
  const [mediumOpen, setMediumOpen] = useState(false)
  const collapsed = medium ? !mediumOpen : prefs.railCollapsed
  // A folha do universo (celular): o livro, o exemplo e a saída para Seus universos.
  const [chipOpen, setChipOpen] = useState(false)
  const closeSheet = useCallback(() => setChipOpen(false), [])
  useEffect(() => {
    const open = () => setChipOpen(true)
    addEventListener(OPEN_UNIVERSE_SHEET, open)
    return () => removeEventListener(OPEN_UNIVERSE_SHEET, open)
  }, [])
  // Uma sessão de RPG ao vivo: de qualquer área, um toque volta para ela.
  const liveSession = universe.sessions.find((x) => x.status === 'em-andamento')
  // Num livro sem Mesa: o caminho para jogar no mesmo mundo, com as fichas do livro.
  const canPlayHere = kind === 'escrita' && universe.groups.length === 0 && !readOnly && nav.view !== 'rpg'
  // As áreas que aparecem (a aberta sempre aparece; os Ajustes também).
  const visibleItems = ALL_ITEMS.filter((item) => !item.inside && (item.view === 'config' || !hidden.includes(item.view) || nav.view === item.view))
  // A área marcada no menu: o Mapa, por exemplo, fica dentro de Escrever.
  // (No computador, o Início do Mundo mostra as Fichas.)
  const area = markedView(!phone && nav.view === 'mundo' ? 'fichas' : nav.view, mode, ALL_ITEMS.find((item) => item.view === nav.view)?.inside, hasWriting(hidden))
  // Com os modos: as áreas do modo aberto (a aberta sempre aparece) e os modos que aparecem.
  const shownModes = modesShown(hidden, mode)
  const partsOfMode = modeViews(mode, hidden, area)
  const pickMode = (m: Modo) => go(modeHome(m, hidden, phone))
  // No celular, cada seção volta para onde se estava nela (a ficha, a cena). Tocar na seção já aberta leva ao começo dela.
  const placeIn = useRef<Partial<Record<Modo, Nav>>>({})
  useEffect(() => {
    if (modeOwner(nav.view)) placeIn.current[mode] = nav
  }, [mode, nav])
  const pickSection = (m: Modo) => {
    const last = placeIn.current[m]
    const here = m === mode && !!modeOwner(nav.view)
    if (!last || here || hidden.includes(last.view)) return pickMode(m)
    // O id só vai junto onde ele é um lugar (a ficha, a cena). No tempo e nas pistas ele abre uma janela, que voltaria sozinha.
    // E, se o livro foi trocado no meio do caminho, a cena de antes é de outro: voltar a ela desfaria a troca.
    const scene = last.view === 'escrever' ? universe.scenes.find((s) => s.id === last.id) : undefined
    const keep = last.view === 'fichas' || (scene && inBook(bookId, scene.storyId))
    go(last.view, keep ? (last.id ?? null) : null)
  }
  // O Menu do celular com os mesmos grupos dos modos, cada um com as partes na ordem da barra (plano 08, fase 2).
  const menuGroups = modeMenuGroups(shownModes, hidden, nav.view)
  // Alt+1…9: a área nessa posição do menu (com os modos, o Início e as partes do modo aberto).
  areaOrder.current = ['inicio', ...partsOfMode.filter((v) => v !== 'inicio' && v !== 'mundo')]
  const modeParts = (phone: boolean) => (
    <ModeParts mode={mode} views={phone ? partsOfMode : partsOfMode.filter((v) => v !== 'inicio' && v !== 'mundo')} area={area} phone={phone} onRpg={nav.view === 'rpg'} slotRef={setModeSlot} inboxCount={openInbox} onGo={go} />
  )

  return (
    <WorkspaceContext.Provider value={ws}>
      <ShelfSync />
      <div className={`shell${collapsed ? ' rail-collapsed' : ''}`} data-view={nav.view} inert={readerOpen || oficinaOpen || bookOpen !== null || undefined}>
        <a href="#conteudo" className="skip-link">
          Pular para o conteúdo
        </a>
        {phone ? (
          <PhoneNav
            items={visibleItems}
            current={area}
            inboxCount={openInbox}
            universeName={universe.name}
            mode={mode}
            modes={shownModes}
            onMode={pickSection}
            bar={{ node: modeParts(true), views: mode === 'mesa' ? ['rpg'] : partsOfMode }}
            groups={menuGroups}
            facts={() => menuFacts(universe)}
            mapImage={universe.maps[0]?.image}
            onOpen={go}
            onGo={(v) => go(v === 'fichas' && universe.maps.length > 0 && nav.view !== 'fichas' && nav.view !== 'atlas' ? 'atlas' : v)}
            onTools={() => go('config', 'ferramentas')}
            onPlay={canPlayHere ? () => go('rpg') : undefined}
            onSearch={() => setSearchOpen(true)}
            onLibrary={() => void ws.closeUniverse()}
            onShare={source.kind === 'proprio' ? () => setShareOpen(true) : undefined}
            extras={
              <>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setNewsOpen(true)
                    setNewsUnseen(false)
                  }}
                >
                  <Sparkles size={15} aria-hidden="true" /> Novidades{newsUnseen && <span className="novidades-dot" aria-label="(há novidades)" />}
                </button>
                <AccountButton onClick={() => setAccountOpen(true)} />
                <ThemeToggle prefs={prefs} setPref={setPref} />
              </>
            }
          />
        ) : (
        <nav className="rail" aria-label="Áreas" data-tour="menu">
          <div className="rail-top">
            <button type="button" className="rail-brand" title="Trocar de universo" onClick={() => void ws.closeUniverse()}>
              <Brand compact={collapsed} />
            </button>
            <button
              type="button"
              className="rail-universe"
              title="Trocar de universo"
              aria-label={`${universe.name || 'Sem nome'}: trocar de universo`}
              data-tour="universos"
              onClick={() => void ws.closeUniverse()}
            >
              <LibraryIcon size={14} aria-hidden="true" />
              <span className="rail-label rail-universe-name">{universe.name || 'Sem nome'}</span>
              <ArrowLeftRight size={13} aria-hidden="true" className="rail-label rail-universe-switch" />
            </button>
          </div>

          <button type="button" className="rail-search" data-tour="busca" aria-label="Buscar" title="Buscar" onClick={() => setSearchOpen(true)}>
            <Search size={16} aria-hidden="true" />
            <span className="rail-label">Buscar</span>
            <kbd className="kbd rail-label">{modKey} K</kbd>
          </button>

          <div className="rail-groups">
            {!hidden.includes('inicio') || area === 'inicio' ? (
              <div className="rail-group">
                <RailButton item={ALL_ITEMS.find((i) => i.view === 'inicio')!} active={area === 'inicio'} onClick={() => go('inicio')} />
              </div>
            ) : null}
            <ModeSwitch modes={shownModes} current={mode} onPick={pickMode} />
            <div className="rail-group rail-mode-group">{modeParts(false)}</div>
            {canPlayHere && (
              <div className="rail-group">
                <button type="button" className="rail-item rail-play" title="Usar este mundo numa Mesa de RPG, com as fichas do livro" onClick={() => go('rpg')}>
                  <Dices size={18} aria-hidden="true" />
                  <span className="rail-label">Jogar neste mundo</span>
                </button>
              </div>
            )}
            <div className="rail-group rail-group-end">
              {/* Ferramentas (Ideias, Perguntar ao mundo, Oficina, Guia) num grupo com nome, que se recolhe e o app lembra. */}
              {(() => {
                const tools = TOOLS.filter((t) => !hidden.includes(t.view) || nav.view === t.view)
                const inside = tools.some((t) => nav.view === t.view)
                // Aberto se foi o jeito escolhido, se a área aberta é uma delas, se o tour está passando ou se o menu está recolhido (só ícones).
                const open = toolsOpen || inside || tourOpen || collapsed
                return (
                  <>
                    {tools.length > 0 && !collapsed && (
                      <button
                        type="button"
                        className="rail-group-label rail-tools-toggle"
                        aria-expanded={open}
                        aria-controls="rail-ferramentas"
                        onClick={() => {
                          setToolsOpen(!open)
                          remember('rail-ferramentas', open ? 'fechado' : 'aberto')
                        }}
                      >
                        <span>Ferramentas</span>
                        {!open && openInbox > 0 && <span className="rail-badge" aria-label={`${openInbox} ideias esperando`}>{openInbox}</span>}
                        <ChevronDown size={14} aria-hidden="true" className="rail-tools-chevron" />
                      </button>
                    )}
                    {open && (
                      <div id="rail-ferramentas" className="rail-tools">
                        {tools.map((t) => (
                          <RailButton key={t.view} item={t} active={nav.view === t.view} badge={t.view === 'inbox' ? openInbox || undefined : undefined} onClick={() => go(t.view)} />
                        ))}
                      </div>
                    )}
                  </>
                )
              })()}
              <RailButton item={CONFIG_ITEM} active={nav.view === 'config'} onClick={() => go('config')} />
            </div>
          </div>

          <div className="rail-bottom">
            {others.length > 0 && <OthersHere others={others} compact={collapsed} />}
            {source.kind === 'proprio' && (
              <button type="button" className="rail-item rail-share" data-tour="compartilhar" title="Compartilhar este universo" aria-label="Compartilhar" onClick={() => setShareOpen(true)}>
                <Users size={18} aria-hidden="true" />
                <span className="rail-label">Compartilhar</span>
              </button>
            )}
            <AccountButton compact={collapsed} onClick={() => setAccountOpen(true)} />
            <ThemeToggle prefs={prefs} setPref={setPref} />
            <span className="save-status" data-tour="salvo" role="status" data-status={status} title={status === 'erro' && saveError === 'espaco' ? 'Sem espaço neste aparelho — baixe um backup e limpe imagens sem uso (Ajustes › Dados)' : STATUS_LABEL[status]}>
              <span className="save-dot" aria-hidden="true" />
              <span className="rail-label">{status === 'erro' && saveError === 'espaco' ? 'Sem espaço — não salvou' : STATUS_LABEL[status]}</span>
            </span>
            <button
              type="button"
              className="btn-icon rail-collapse"
              aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}
              onClick={() => (medium ? setMediumOpen(collapsed) : setPref('railCollapsed', !collapsed))}
            >
              {collapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
            </button>
          </div>
        </nav>
        )}

        <main id="conteudo" className="stage" tabIndex={-1}>
          {/* Celular com os modos: no alto, uma linha só, com o modo (um toque troca) e o livro. */}
          {phone && (
            <div className="phone-top">
              {/* Plano 11, fase 2: um topo só. O universo vira um botão pequeno, que abre a folha com o livro,
                  o exemplo e a saída (antes eram três faixas: os modos, o livro e o aviso do exemplo). */}
              <UniverseChip open={() => setChipOpen(true)} view={nav.view} />
            </div>
          )}
          {phone && (
            <MovedHint id="secoes-na-barra" action={{ label: 'Mostrar', run: openSections }}>
              Escrita, Mundo, Mesa e Organizar agora ficam no primeiro botão da barra, embaixo. O resto do Menu está em “Mais”.
            </MovedHint>
          )}
          {phone && chipOpen && (
            <UniverseSheet
              onClose={() => setChipOpen(false)}
              onRead={() => (setChipOpen(false), setReaderOpen(true))}
              onLeave={() => (setChipOpen(false), void ws.closeUniverse())}
              others={
                source.kind !== 'link' && (
                  <OtherUniverses
                    library={library}
                    onClose={closeSheet}
                    onOpen={async (id) => {
                      // Grava o que faltava deste universo antes de abrir o outro.
                      await flush()
                      onSwitch(id)
                    }}
                  />
                )
              }
            />
          )}
          {phone && !chipOpen && <MobileSaveStatus status={status} saveError={saveError} cloud={!!userId && !isLocalOnly(universe)} onFreeSpace={() => go('config')} />}
          {parked && (
            <div className="tab-parked" role="alert">
              <p>
                <strong>Este universo está aberto em outra aba.</strong> O que você escreveu aqui foi salvo. Para uma aba não apagar a outra, esta fica só para ler.
              </p>
              <button type="button" className="btn btn-primary btn-sm" onClick={resume}>
                Continuar aqui
              </button>
            </div>
          )}
          {/* A capa do livro ao abrir um livro (não ao abrir direto na Mesa). A Mesa não tem porta: a abertura é a da sessão. */}
          {kind !== 'campanha' && openedIn !== 'rpg' && <WritingGate id={universe.id} name={universe.name || 'Sem nome'} cover={universe.settings.cover} />}
          {source.kind !== 'proprio' && (
            <SharedBanner
              source={source}
              onLeave={() => void ws.closeUniverse()}
              onRead={() => setReaderOpen(true)}
              onCreateAU={auAllowed && source.kind === 'ver' ? () => onOpenOther(createAU(universe, { id: source.ownerId, email: source.ownerEmail })) : undefined}
            />
          )}
          {source.kind === 'proprio' && universe.derivedFrom && <AUBanner />}
          {/* Uma versão guardada aberta: fica claro que não é o universo, e dá para ficar com ela daqui. */}
          {universe.cloudCopyOf && source.kind === 'proprio' && (
            <div className="sample-banner version-banner" role="status">
              <span className="sample-banner-text">
                <strong>Versão guardada</strong>
                <span className="sample-banner-more">
                  {' '}
                  · {versionLabel(universe.versionKind)} de {relativeDate(universe.updatedAt)}; fica só neste aparelho
                </span>
              </span>
              <ConfirmButton
                className="btn btn-sm btn-primary"
                question="Trocar o universo por esta versão? O que está no universo agora fica guardado como versão."
                confirmLabel="Ficar com esta"
                onConfirm={async () => {
                  const mainId = universe.cloudCopyOf!
                  // Grava o que falta desta versão antes da troca; depois, abre o universo já com ela.
                  await flush()
                  try {
                    await keepVersion(library, mainId, universe.id)
                  } catch (err) {
                    toast(err instanceof Error ? err.message : String(err))
                    return
                  }
                  const main = await library.repository(mainId).load()
                  if (main) onOpenOther(main)
                }}
              >
                Ficar com esta versão
              </ConfirmButton>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => void ws.closeUniverse()}>
                Sair
              </button>
            </div>
          )}
          {/* No celular, o aviso do exemplo mora na folha do universo (o botão no alto). */}
          {isSample(universe) && !sampleNoteClosed && !phone && (
            <div className="sample-banner" role="status">
              <span className="sample-banner-text">
                <strong>Mundo de exemplo</strong>
                <span className="sample-banner-more"> · mexa à vontade, nada aqui é seu</span>
              </span>
              <button type="button" className="btn btn-sm btn-primary" onClick={() => setReaderOpen(true)}>
                <BookOpen size={14} /> Ler como livro
              </button>
              <button type="button" className="btn btn-sm btn-ghost" aria-label="Sair do exemplo" onClick={() => void ws.closeUniverse()}>
                Sair
              </button>
              <button
                type="button"
                className="btn-icon btn-sm"
                aria-label="Esconder este aviso"
                title="Esconder este aviso"
                onClick={() => {
                  remember('exemplo-aviso', 'fechado')
                  setSampleNoteClosed(true)
                }}
              >
                <X size={14} />
              </button>
            </div>
          )}
          {needsBackup && (
            <div className="backup-banner" role="status">
              <span>
                Faz {Math.floor((openedAt - lastBackup) / 86400000)} dias sem backup de “{universe.name}”. Tudo está só neste navegador.
              </span>
              <button type="button" className="btn btn-sm btn-primary" onClick={downloadBackup}>
                Baixar backup
              </button>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => {
                  downloadBackup()
                  setPref('autoBackup', true)
                  toast('Pronto: toda semana o backup baixa sozinho. Dá para desligar em Ajustes → Seus dados.')
                }}
              >
                Baixar toda semana sozinho
              </button>
              {folder.supported && (
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => void folder.connect()}>
                  Salvar numa pasta
                </button>
              )}
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => markBackup({ snoozeUntil: new Date(Date.now() + 3 * 86400000).toISOString() })}>
                Lembrar em 3 dias
              </button>
            </div>
          )}
          {folder.state === 'pendente' && (
            <div className="backup-banner" role="status">
              <span>O navegador pede permissão de novo para salvar na pasta “{folder.name}”.</span>
              <button type="button" className="btn btn-sm btn-primary" onClick={() => void folder.reconnect()}>
                Reconectar pasta
              </button>
            </div>
          )}
          <Suspense
            fallback={
              <div className="view-loading" role="status">
                <span className="sr-only">Carregando…</span>
                <span className="skeleton skeleton-title" aria-hidden="true" />
                <span className="skeleton" aria-hidden="true" />
                <span className="skeleton skeleton-short" aria-hidden="true" />
              </div>
            }
          >
            {/* Sem faixa fixa: o livro se escolhe no Início e na lista de cenas; aqui, só um selo quando há um escolhido. */}
            {!phone && <BookBand view={nav.view} />}
            {/* Cada área tem o seu próprio aviso de erro: se uma tela quebrar, o menu e o resto do app continuam. */}
            <ErrorBoundary resetKey={nav.view} label="Esta parte deu erro" onHome={nav.view === 'inicio' ? undefined : () => go('inicio')} copyDetails>
              <ViewSwitch phone={phone} view={nav.view} navId={nav.id ?? null} onOpenOther={onOpenOther} />
            </ErrorBoundary>
          </Suspense>
        </main>

        {liveSession && nav.view !== 'rpg' && (
          <button
            type="button"
            className="live-return"
            onClick={() => {
              // De volta ao modo sessão, na mesa da sessão ao vivo.
              setOutsideSession(null)
              if (liveSession.groupId) remember(`rpg-grupo:${universe.id}`, liveSession.groupId)
              go('rpg')
            }}
          >
            <span className="live-return-dot" aria-hidden="true" /> Sessão {liveSession.number} ao vivo · <strong>Voltar</strong>
          </button>
        )}
        {peekId && <PeekDrawer entityId={peekId} onClose={() => setPeekId(null)} />}
        {searchOpen && <SearchPalette onClose={() => setSearchOpen(false)} />}
        {tourOpen && (
          <Tour
            onGo={tourGo}
            hidden={hidden}
            campaign={kind === 'campanha'}
            onClose={() => {
              setTourOpen(false)
              setPref('tourDone', true)
            }}
          />
        )}
        <Suspense fallback={null}>
          {accountOpen && <AccountDialog library={library} prefs={prefs} setPref={setPref} onClose={() => setAccountOpen(false)} />}
          {newsOpen && <NovidadesDialog onClose={() => { setNewsOpen(false); setNewsUnseen(false) }} />}
          {shareOpen && <ShareDialog linkFocus={shareLink} onClose={() => setShareOpen(false)} onAccount={() => setAccountOpen(true)} />}
        </Suspense>
        {captureOpen && <CaptureDialog onClose={() => setCaptureOpen(false)} />}
        {changesOpen && <ChangesModal focusId={changesOpen.focusId} onClose={() => setChangesOpen(null)} />}
        {shortcutsOpen && <ShortcutsDialog onClose={() => setShortcutsOpen(false)} />}

        {/* Fora da moldura: dentro dela, nenhuma camada passa por cima das janelas (o "Desfazer" do Dez minutos precisa). */}
        {createPortal(
          <div className="toasts" aria-live="polite">
            {toasts.map((t) => (
              <div key={t.id} className={`toast${t.tone === 'erro' ? ' toast-error' : ''}`}>
                <span>{t.message}</span>
                {t.action && (
                  <button
                    type="button"
                    className="toast-action"
                    onClick={() => {
                      t.action!.run()
                      setToasts((all) => all.filter((x) => x.id !== t.id))
                    }}
                  >
                    {t.action.label}
                  </button>
                )}
              </div>
            ))}
          </div>,
          document.body,
        )}
      </div>
      {bookOpen !== null &&
        createPortal(
          <Suspense fallback={<div className="book-designer view-loading">Abrindo a diagramação…</div>}>
            <BookDesigner bookId={bookOpen} focus={bookFocus} onClose={closeBook} />
          </Suspense>,
          document.body,
        )}
      {oficinaOpen && (
        <Suspense fallback={null}>
        <OficinaPage
          genre={kind === 'campanha' ? 'mestrar' : guessGuide(universe.settings.fieldTemplates)}
          onClose={() => setOficinaOpen(false)}
          onKeep={readOnly ? undefined : (text) => update((u) => insert(u, 'inbox', draftInbox(text))[0])}
          onKeepScene={
            readOnly
              ? undefined
              : (t) => {
                  update((u) => sceneFromTreino(u, t))
                  toast('O texto virou uma cena (em Escrever, fora dos capítulos).')
                }
          }
          onRoteiro={
            readOnly || kind !== 'campanha'
              ? undefined
              : (kindOf, text) => {
                  let label: string | null = null
                  update((u) => {
                    const sent = sendToRoteiro(u, kindOf, text)
                    label = sent?.[1] ?? null
                    return sent ? sent[0] : u
                  })
                  return label
                }
          }
          onPractice={
            readOnly
              ? undefined
              : (title, prompt) => {
                  // O exercício vira uma cena solta, com o enunciado na sinopse.
                  let created: Scene | undefined
                  update((u) => {
                    const [next, sc] = addScene(u, null, `Exercício: ${title}`)
                    created = sc
                    return updateScene(next, sc.id, { synopsis: prompt })
                  })
                  if (created) go('escrever', created.id)
                }
          }
        />
        </Suspense>
      )}
      {!readOnly && <ReplaceHost />}
      <DayCloseHost />
      <CareHost />
      <VisitStamp />
      {readerOpen &&
        createPortal(
          <ReaderOverlay
            universe={universe}
            bookId={bookId}
            preview={source.kind === 'proprio' || source.kind === 'editar'}
            // Quem veio da apresentação só para ler não vê as ferramentas do autor (o "Quem fala?" da novela).
            onEdit={readOnly || veioSoLer ? undefined : write}
            onComment={commentSender(source, universe.id, account.server)}
            commenterName={account.user?.email ? shortName(account.user.email) : undefined}
            onClose={() => {
              if (readerFromLink.current) {
                readerFromLink.current = false
                // Volta ao endereço de onde veio (o leitor também ocupa uma entrada do “voltar”, então não é history.back()).
                location.assign(document.referrer)
                return
              }
              setReaderOpen(false)
            }}
          />,
          document.body,
        )}
    </WorkspaceContext.Provider>
  )
}

/** No celular a faixa de partes é apertada: estes rótulos encurtam (o nome acessível e a dica continuam inteiros). */
const PHONE_SHORT: Partial<Record<View, string>> = { timeline: 'Tempo', mundo: 'Início', arrumar: 'Início' }

function RailButton({ item, active, onClick, badge, short }: { item: NavItem; active: boolean; onClick: () => void; badge?: number; short?: string }) {
  const Icon = item.icon
  return (
    <button
      type="button"
      className="rail-item"
      data-tour={`nav-${item.view}`}
      aria-current={active ? 'page' : undefined}
      aria-label={badge ? `${item.label} (${badge})` : item.label}
      title={item.label}
      onClick={onClick}
    >
      <Icon size={18} aria-hidden="true" />
      <span className="rail-label">{short ?? item.label}</span>
      {badge !== undefined && (
        <span className="rail-badge" aria-hidden="true">
          {badge}
        </span>
      )}
    </button>
  )
}

/** Os modos (Escrita, Mundo, Mesa): um toque troca o modo e abre a tela dele. */
/**
 * O universo no alto (celular): a capa pequena e o nome. Num universo com vários livros, mostra o livro e é a
 * região "Livro atual" (o que era a faixa do livro). Um toque abre a folha do universo.
 */
function UniverseChip({ open, view }: { open: () => void; view: View }) {
  const { universe, bookId } = useWorkspace()
  const book = chosenBook(universe, bookId)
  const name = universe.name || 'Sem nome'
  const multi = universe.stories.length > 1 && !BAND_HIDDEN.includes(view)
  const shown = multi ? (book?.title ?? 'Todos os livros') : shortUniverseName(name)
  const button = (
    <button
      type="button"
      className="universe-chip"
      data-tour="universos"
      aria-haspopup="dialog"
      aria-label={multi ? `Trocar livro (${name} › ${shown}) ou sair do universo` : `${name}: sair do universo`}
      title={multi ? `${name} › ${shown}` : name}
      onClick={open}
    >
      <span className="universe-chip-cover" aria-hidden="true">
        {multi && book ? <GeneratedCover name={book.title} /> : <GeneratedCover name={name} />}
      </span>
      <span className="universe-chip-name" aria-hidden="true">
        {shown}
      </span>
      <ChevronDown size={14} aria-hidden="true" />
    </button>
  )
  return multi ? (
    <div className="universe-chip-wrap" role="region" aria-label="Livro atual" data-tour="livro-atual">
      {button}
    </div>
  ) : (
    button
  )
}

/** "Exemplo — Terra de Oz" vira "Terra de Oz": no botão pequeno, só o nome do mundo. */
function shortUniverseName(name: string): string {
  const parts = name.split(/\s+[—–-]\s+/)
  return parts[parts.length - 1] || name
}

/** A folha do universo (celular): em qual livro se está, o aviso do exemplo e a saída para Seus universos. */
function UniverseSheet({ others, onClose, onRead, onLeave }: { others?: ReactNode; onClose: () => void; onRead: () => void; onLeave: () => void }) {
  const { universe } = useWorkspace()
  const sample = isSample(universe)
  const books = universe.stories.length > 1
  return (
    <Modal title={books ? 'Trocar de livro' : universe.name || 'Sem nome'} size="sm" onClose={onClose} className="universe-sheet">
      {books && <p className="universe-sheet-name">{universe.name || 'Sem nome'}</p>}
      {sample && (
        <p className="universe-sheet-note">
          <strong>Mundo de exemplo.</strong> Mexa à vontade: nada aqui é seu.
        </p>
      )}
      {books && (
        <section className="universe-sheet-books" aria-label="Em qual livro você está">
          <h3 className="section-label">Em qual livro você está</h3>
          <BookCovers onPicked={onClose} />
        </section>
      )}
      {others}
      <div className="universe-sheet-actions">
        {sample && (
          <button type="button" className="btn btn-primary" onClick={onRead}>
            <BookOpen size={16} aria-hidden="true" /> Ler como livro
          </button>
        )}
        <button type="button" className="btn btn-ghost" onClick={onLeave}>
          <LibraryBig size={16} aria-hidden="true" /> {sample ? 'Sair do exemplo' : 'Sair deste universo'}
        </button>
      </div>
    </Modal>
  )
}

function ModeSwitch({ modes, current, onPick }: { modes: Modo[]; current: Modo; onPick: (m: Modo) => void }) {
  if (modes.length < 2) return null
  return (
    <nav className="app-modes" aria-label="Modos" data-tour="modos-app" data-count={modes.length}>
      {MODOS.filter((m) => modes.includes(m.id)).map(({ id, label, icon: Icon, hint }) => (
        <button key={id} type="button" className="app-mode" data-tour={`modo-${id}`} aria-current={current === id ? 'true' : undefined} title={`${label}: ${hint.toLowerCase()}`} onClick={() => onPick(id)}>
          <Icon size={16} aria-hidden="true" />
          <span className="app-mode-label">{label}</span>
        </button>
      ))}
    </nav>
  )
}

/** Os nomes das áreas dentro de um modo (a lista de áreas, `nav.ts`, junta o Mundo numa entrada só). */
const MODE_ITEM: Partial<Record<View, Partial<NavItem>>> = {
  fichas: { label: 'Fichas', icon: BookMarked },
  tramas: { label: 'História' },
  arrumar: { label: 'Para arrumar' },
}

/** No celular, a primeira parte do Organizar é o Início da seção (como na Escrita, no Mundo e na Mesa). */
const PHONE_HOME: Partial<Record<View, Partial<NavItem>>> = { mundo: { label: 'Mundo: início' }, arrumar: { label: 'Para arrumar: início', icon: House } }

/** As partes do modo aberto, no menu (no celular, a barra de baixo). A Mesa põe ali as quatro abas dela. */
function ModeParts({
  mode,
  views,
  area,
  phone,
  onRpg,
  slotRef,
  inboxCount,
  onGo,
}: {
  mode: Modo
  views: View[]
  area: View
  phone: boolean
  /** A Mesa está aberta: ela mesma põe as abas no lugar (as partes ficam com ela). */
  onRpg: boolean
  slotRef: (el: HTMLElement | null) => void
  inboxCount: number
  onGo: (v: View) => void
}) {
  if (mode === 'mesa') {
    if (onRpg) return <div ref={slotRef} className="rail-mode-items rail-mesa-slot" />
    // Fora da Mesa (num Ajuste, por exemplo): as partes levam de volta a ela, já na parte escolhida.
    return (
      <div className="rail-mode-items" role="group" aria-label="Partes da Mesa">
        {(phone ? MESA_PARTS_PHONE : MESA_PARTS).map(([p, label, Icon]) => (
          <button
            key={p}
            type="button"
            className="rail-item"
            data-parte={p}
            title={label}
            aria-label={phone && p === 'preparar' ? 'Preparar: início' : undefined}
            onClick={() => {
              if (phone && p === 'preparar') openMesaTab('mestre')
              else openMesaPart(p)
              onGo('rpg')
            }}
          >
            <Icon size={18} aria-hidden="true" />
            <span className="rail-label">{label}</span>
          </button>
        ))}
      </div>
    )
  }
  const items = views.flatMap((v) => {
    const item = ALL_ITEMS.find((i) => i.view === v)
    return item ? [{ ...item, ...MODE_ITEM[v], ...(phone && PHONE_HOME[v]) }] : []
  })
  const buttons = items.map((item) => (
    <RailButton
      key={item.view}
      item={item}
      short={phone ? PHONE_SHORT[item.view] : undefined}
      active={area === item.view}
      badge={item.view === 'inbox' && inboxCount ? inboxCount : undefined}
      onClick={() => onGo(item.view)}
    />
  ))
  return mode === 'mundo' ? (
    <nav className="rail-mode-items" aria-label="Partes do mundo" data-tour="partes">
      {buttons}
    </nav>
  ) : (
    <div className={`rail-mode-items${mode === 'organizar' ? ' rail-organizar-parts' : ''}`}>{buttons}</div>
  )
}

/** As áreas que seguem o livro escolhido e mostram o selo dele (o Início e o Escrever têm o seletor próprio). */

function ViewSwitch({ view, phone, navId, onOpenOther }: { view: View; phone: boolean; navId: string | null; onOpenOther: (u: Universe) => void }) {
  switch (view) {
    case 'inicio':
      return <HomeView />
    case 'escrever':
      return <WriteView />
    case 'livro':
      return <BookView />
    case 'mundo':
      // No computador as partes do Mundo já estão no menu do lado: vale a lista das Fichas.
      return phone ? <WorldHome /> : <EntitiesView />
    case 'fichas':
      return <EntitiesView />
    case 'relacoes':
      return <GraphView />
    case 'timeline':
      return <TimelineView />
    case 'atlas':
      return <AtlasView />
    case 'historia':
      return <StoryView />
    case 'tramas':
      return <SeedsView />
    case 'conhecimento':
      return <KnowledgeView />
    case 'organizar':
      return <OrganizeView />
    case 'arrumar':
      return <TidyView />
    case 'completar':
      return <CompleteQueue />
    case 'nomes':
      return <NamesView />
    case 'trazer':
      return <TrazerView />
    case 'rpg':
      return <RpgView />
    case 'inbox':
      return <InboxView />
    case 'wiki':
      return <WikiView />
    case 'guia':
      return <GuideView />
    case 'archivist':
      return <ArchivistView />
    case 'config':
      // A categoria pedida (ex.: "conta") abre os Ajustes já nela.
      return <SettingsView key={navId ?? ''} onOpenOther={onOpenOther} />
  }
}

/** Uma entrada do Menu do celular: uma área (ou uma parte da Mesa, que mora dentro dela). */
interface MenuEntry {
  key: string
  label: string
  /** O nome lido em voz alta, quando o escrito se repete (o Início de cada seção). */
  name?: string
  icon: LucideIcon
  view: View
  mesa?: RpgPart
}

/** Um grupo do Menu: um modo (um bloco), as Ferramentas ou o Início sozinho de uma campanha. */
interface MenuGroup {
  label: string
  modo?: Modo
  entries: MenuEntry[]
  tools?: boolean
}

/**
 * Com os modos: os grupos do Menu são os modos que aparecem, com as partes de cada um na ordem da barra (a Wiki
 * no fim do Mundo, as quatro partes da Mesa), e as Ferramentas no fim. Os nomes são os da barra (Início, Fichas,
 * História). A Oficina tem o cartão dela, no alto.
 */
function modeMenuGroups(modes: Modo[], hidden: View[], open: View): MenuGroup[] {
  const entry = (v: View): MenuEntry[] => {
    const item = ALL_ITEMS.find((i) => i.view === v)
    if (!item) return []
    const { label, icon } = { ...item, ...MODE_ITEM[v], ...PHONE_HOME[v] }
    return [{ key: v, label: PHONE_HOME[v] ? 'Início' : label, name: PHONE_HOME[v] && label, icon, view: v }]
  }
  const groups = modes.map((m) => {
    const views = m === 'mundo' && (!hidden.includes('wiki') || open === 'wiki') ? [...modeViews(m, hidden, open), 'wiki' as View] : modeViews(m, hidden, open)
    const entries: MenuEntry[] = m === 'mesa' ? MESA_PARTS_PHONE.map(([p, label, icon]) => ({ key: `mesa-${p}`, label, name: p === 'preparar' ? 'Preparar: início' : undefined, icon, view: 'rpg' as View, mesa: p })) : views.flatMap(entry)
    return { label: MODOS.find((x) => x.id === m)!.label, modo: m, entries }
  })
  const tools = [...TOOLS, CONFIG_ITEM].filter((i) => i.view !== 'oficina' && (i.view === 'config' || !hidden.includes(i.view) || open === i.view)).flatMap((i) => entry(i.view))
  // Sem a Escrita (numa campanha), o Início não está em nenhum modo: fica sozinho no alto, sem título de grupo.
  const home = !groups.some((g) => g.entries.some((e) => e.view === 'inicio')) && !hidden.includes('inicio') ? [{ label: '', entries: entry('inicio') }] : []
  return [...home, ...groups, { label: 'Ferramentas', entries: tools, tools: true }].filter((g) => g.entries.length > 0)
}

/**
 * A barra do celular: o primeiro botão é a seção aberta (Escrita, Mundo, Mesa ou Organizar), com a cor dela, e os outros
 * são as partes dela. Tocar na seção abre uma janela curta: as seções, o Início, a busca e "Mais" (todas as partes de
 * todas as seções e as Ferramentas). Aberta uma área que não está na barra, o botão da seção ganha um contorno.
 */
function PhoneNav({
  items,
  current,
  inboxCount,
  universeName,
  mode,
  modes,
  onMode,
  bar,
  groups,
  facts,
  mapImage,
  onPlay,
  onGo,
  onOpen,
  onTools,
  onSearch,
  onLibrary,
  onShare,
  extras,
}: {
  items: NavItem[]
  current: View
  inboxCount: number
  universeName: string
  /** A seção aberta, as que aparecem e o que acontece ao escolher uma. */
  mode: Modo
  modes: Modo[]
  onMode: (m: Modo) => void
  /** A barra: as partes do modo aberto (e as áreas que elas cobrem). */
  bar: { node: ReactNode; views: View[] }
  /** Os grupos do Menu, iguais aos modos, e as Ferramentas. */
  groups: MenuGroup[]
  /** O que cada modo tem dentro ("24 cenas · 46 mil palavras"): só se conta com o Menu aberto. */
  facts: () => Record<Modo, string>
  /** O mapa do universo, no bloco do Mundo. */
  mapImage?: string | null
  /** Num livro sem Mesa: começar uma Mesa neste mesmo mundo. */
  onPlay?: () => void
  onGo: (v: View) => void
  /** Abre exatamente a área escolhida no Menu (a barra pode trocar o Mundo pelo Atlas). */
  onOpen: (v: View) => void
  /** Abre Ajustes › Todas as ferramentas. */
  onTools: () => void
  onSearch: () => void
  onLibrary: () => void
  onShare?: () => void
  /** Conta e tema, no fim do "Mais". */
  extras: ReactNode
}) {
  // Fechado, a janela curta das seções ou o Menu inteiro ("Mais").
  const [panel, setPanel] = useState<'secoes' | 'tudo' | null>(null)
  const open = panel !== null
  const setOpen = (v: boolean) => setPanel(v ? 'secoes' : null)
  // O "voltar" do aparelho fecha a janela.
  useBackLayer(() => setPanel(null), open)
  const section = MODOS.find((m) => m.id === mode)!
  // Ao passar para "Mais", o botão tocado some: o foco vai para o Menu inteiro (teclado e leitor de tela).
  const full = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (panel === 'tudo') full.current?.focus({ preventScroll: true })
  }, [panel])
  const byView = (v: View) => items.find((i) => i.view === v)
  // A área aberta fora da barra: o botão da seção ganha o contorno.
  const elsewhere = bar.views.includes(current) ? undefined : (byView(current) ?? ALL_ITEMS.find((i) => i.view === current))
  const choose = (v: View) => {
    setOpen(false)
    onGo(v)
  }
  const pick = (e: MenuEntry) => {
    setOpen(false)
    // O Início da Mesa é o Painel, mesmo que se tenha saído pelas Sessões.
    if (e.mesa === 'preparar') openMesaTab('mestre')
    else if (e.mesa) openMesaPart(e.mesa)
    onOpen(e.view)
  }
  const oficina = items.find((i) => i.view === 'oficina')
  // O fundo da área aberta desliza de um botão para o outro.
  const slide = useSlide<HTMLElement>('[aria-current="page"]', `${current}|${elsewhere?.view ?? ''}`)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPanel(null)
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [open])
  useEffect(() => {
    const show = () => setPanel('secoes')
    addEventListener(OPEN_SECTIONS, show)
    return () => removeEventListener(OPEN_SECTIONS, show)
  }, [])

  return (
    <nav ref={slide} className="rail rail-phone" aria-label="Áreas" data-tour="menu">
      <button
        type="button"
        className={`rail-item rail-more-btn${elsewhere ? ' is-elsewhere' : ''}`}
        data-modo={mode}
        data-tour="secao"
        aria-expanded={open}
        aria-controls="menu-mais"
        aria-current={elsewhere ? 'page' : undefined}
        aria-label={`${section.label}: seções e menu`}
        title="Trocar de seção e abrir o menu"
        onClick={() => setOpen(!open)}
      >
        <section.icon size={18} aria-hidden="true" className="rail-section-icon" />
        {/* Na Página, a barra é só este botão, sem nome: ali ele mostra o desenho do menu. */}
        <Menu size={18} aria-hidden="true" className="rail-menu-icon" />
        <span className="rail-label">{section.label}</span>
        <ChevronDown size={12} aria-hidden="true" className="rail-section-chevron" />
        {inboxCount > 0 && !bar.views.includes('inbox') && <span className="rail-badge" aria-hidden="true" />}
      </button>
      {bar.node}
      {open && (
        <>
          <div className="rail-more-backdrop" aria-hidden="true" onClick={() => setOpen(false)} />
          {panel === 'secoes' ? (
            <div id="menu-mais" className="rail-more is-short" role="group" aria-label="Seções e menu">
              <ModeSwitch
                modes={modes}
                current={mode}
                onPick={(m) => {
                  setPanel(null)
                  onMode(m)
                }}
              />
              {/* Na Página a barra não aparece: as partes da Escrita ficam aqui (só ali, pelo CSS). */}
              <div className="rail-more-parts" role="group" aria-label={`Partes de ${section.label}`}>
                {(groups.find((g) => g.modo === mode)?.entries ?? [])
                  .filter((e) => e.view !== 'inicio' && e.view !== current)
                  .map((e) => (
                    <button key={e.key} type="button" className="menu-pill" onClick={() => pick(e)}>
                      <e.icon size={16} aria-hidden="true" /> {e.label}
                    </button>
                  ))}
              </div>
              <div className="rail-more-quick">
                {(byView('inicio') || current === 'inicio') && (
                  <button type="button" className="menu-pill" aria-current={current === 'inicio' ? 'page' : undefined} onClick={() => choose('inicio')}>
                    <House size={16} aria-hidden="true" /> Início
                  </button>
                )}
                <button
                  type="button"
                  className="menu-pill"
                  data-tour="busca"
                  onClick={() => {
                    setPanel(null)
                    onSearch()
                  }}
                >
                  <Search size={16} aria-hidden="true" /> Buscar
                </button>
                <button type="button" className="menu-pill" title="Todas as partes, as ferramentas e os Ajustes" onClick={() => setPanel('tudo')}>
                  <LayoutGrid size={16} aria-hidden="true" /> Mais
                  {inboxCount > 0 && <span className="rail-more-dot" aria-hidden="true" />}
                </button>
              </div>
            </div>
          ) : (
            <div id="menu-mais" ref={full} tabIndex={-1} className="rail-more" role="group" aria-label="Todas as áreas">
              <div className="menu-head">
                <p className="menu-title">Menu</p>
                <button type="button" className="menu-leave" aria-label={`Seus universos (sair de ${universeName || 'Sem nome'})`} onClick={onLibrary}>
                  <ArrowLeft size={15} aria-hidden="true" /> Seus universos
                </button>
              </div>
              <button
                type="button"
                className="rail-more-search"
                data-tour="busca"
                onClick={() => {
                  setOpen(false)
                  onSearch()
                }}
              >
                <Search size={17} aria-hidden="true" />
                <span>Buscar em tudo: fichas, cenas, telas…</span>
              </button>
              <MenuBlocks groups={groups.filter((g) => !g.tools)} facts={facts} mapImage={mapImage} current={current} onPick={pick} />
              <div className="menu-pills" role="group" aria-label="Ferramentas">
                {oficina && (
                  <button type="button" className="menu-pill" data-tour="nav-oficina" title="Oficina: dicas, livros e exercícios de escrita" onClick={() => choose('oficina')}>
                    <GraduationCap size={15} aria-hidden="true" /> Oficina
                  </button>
                )}
                {groups
                  .filter((g) => g.tools)
                  .flatMap((g) => g.entries)
                  .map((e) => (
                    <button key={e.key} type="button" className="menu-pill" title={TOOL_HINTS[e.view]} aria-current={current === e.view ? 'page' : undefined} onClick={() => pick(e)}>
                      <e.icon size={15} aria-hidden="true" /> {e.view === 'inbox' && inboxCount > 0 ? `${e.label} (${inboxCount})` : e.label}
                    </button>
                  ))}
                {onPlay && (
                  <button
                    type="button"
                    className="menu-pill"
                    title="Uma Mesa de RPG com as fichas do livro"
                    onClick={() => {
                      setOpen(false)
                      onPlay()
                    }}
                  >
                    <Dices size={15} aria-hidden="true" /> Jogar neste mundo
                  </button>
                )}
                <button
                  type="button"
                  className="menu-pill"
                  title="Cada área com uma frase do que ela faz"
                  onClick={() => {
                    setOpen(false)
                    onTools()
                  }}
                >
                  <LayoutGrid size={15} aria-hidden="true" /> Todas as ferramentas
                </button>
              </div>
              <div className="rail-more-foot">
                {onShare && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    data-tour="compartilhar"
                    onClick={() => {
                      setOpen(false)
                      onShare()
                    }}
                  >
                    <Users size={16} aria-hidden="true" /> Compartilhar
                  </button>
                )}
                {extras}
              </div>
            </div>
          )}
        </>
      )}
    </nav>
  )
}

/**
 * Os modos em blocos (plano 11, desenho "bancada"): cada um com a sua cor, o que tem dentro em números e as partes, a um
 * toque. O Mundo leva o mapa do próprio universo.
 */
function MenuBlocks({ groups, facts, mapImage, current, onPick }: { groups: MenuGroup[]; facts: () => Record<Modo, string>; mapImage?: string | null; current: View; onPick: (e: MenuEntry) => void }) {
  const [counts] = useState(facts)
  return (
    <div className="menu-blocks">
      {groups.map((g) => (
        <div key={g.label || 'inicio'} className={`menu-block${g.modo ? '' : ' is-home'}`} data-modo={g.modo} role="group" aria-label={g.label || 'Início'}>
          {g.modo && (
            <div className="menu-block-head">
              {g.modo === 'mundo' && mapImage && <Picture value={mapImage} alt="" className="menu-block-map" />}
              <p className="menu-block-title">{g.label}</p>
              {counts[g.modo] && <p className="menu-block-fact">{counts[g.modo]}</p>}
            </div>
          )}
          <ul>
            {g.entries.map((e) => (
              <li key={e.key}>
                <button type="button" aria-label={e.name} aria-current={!e.mesa && current === e.view ? 'page' : undefined} onClick={() => onPick(e)}>
                  <e.icon size={16} aria-hidden="true" /> {e.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

/** Faixa no topo de um universo de outra pessoa: de quem é e o que dá para fazer. */
function SharedBanner({ source, onLeave, onRead, onCreateAU }: { source: LiveSource; onLeave: () => void; onRead: () => void; onCreateAU?: () => void }) {
  if (source.kind === 'proprio') return null
  const owner = (source.kind !== 'link' && shortName(source.ownerEmail)) || 'outra pessoa'
  return (
    <div className={`shared-banner${source.kind === 'editar' ? ' shared-edit' : ''}`} role="status">
      {source.kind === 'editar' ? <Users size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
      <span>
        {source.kind === 'editar' ? (
          <>
            Universo de <strong>{owner}</strong>. Você pode editar: as mudanças chegam para todos em segundos.
          </>
        ) : source.kind === 'ver' ? (
          <>
            Universo de <strong>{owner}</strong>, compartilhado com você <strong>só para ver</strong>.
          </>
        ) : (
          <>
            Você está lendo <strong>pelo link</strong>. Nada aqui pode ser mudado.
          </>
        )}
      </span>
      {onCreateAU && (
        <button type="button" className="btn btn-sm btn-primary" onClick={onCreateAU} title="Um universo seu, a partir deste mundo, sem os segredos">
          <Sparkles size={14} /> Criar um AU
        </button>
      )}
      <button type="button" className="btn btn-sm" onClick={onRead}>
        <BookOpen size={14} /> Ler como livro
      </button>
      <button type="button" className="btn btn-sm btn-ghost" onClick={onLeave}>
        {source.kind === 'link' ? 'Abrir o Papirus' : 'Voltar aos meus universos'}
      </button>
    </div>
  )
}

/** O modo leitor por cima da área de trabalho. Para o autor, é a prévia do que o leitor vê. */
function ReaderOverlay({
  universe,
  bookId,
  preview,
  onEdit,
  onClose,
  onComment,
  commenterName,
}: {
  universe: Universe
  /** O autor pode corrigir quem fala na novela (só na prévia, no universo que ele edita). */
  onEdit?: (fn: (u: Universe) => Universe) => void
  /** O livro escolhido no alto: a leitura abre nele (e guarda onde parou, livro a livro). */
  bookId: string | null
  preview: boolean
  onClose: () => void
  onComment?: SendComment
  commenterName?: string
}) {
  // Uma coleção (ou série) é lida por si só: o leitor conhece só o que está nos livros dela, e a leitura não passa para os outros.
  // Um livro só continua no caderno do leitor dos de antes: quem lê o terceiro já leu os dois primeiros.
  const series = isSeries(bookId)
  // A cópia acompanha o universo enquanto o leitor está aberto: a correção de quem fala aparece na hora.
  const copy = useMemo(() => readerCopy(series ? bookOnly(universe, bookId) : universe, false), [universe, series, bookId])
  const autorNovela = useMemo(
    () =>
      preview && onEdit
        ? {
            // `par` vem da cópia do leitor: tirar segredos esvazia o texto, mas nunca tira um bloco do alto da cena,
            // então a posição é a mesma no original.
            onFala: (sceneId: string, par: number, fala: string | null) =>
              onEdit((u) => {
                const sc = u.scenes.find((x) => x.id === sceneId)
                return sc ? updateScene(u, sceneId, { doc: marcarFala(sc.doc, par, fala) }) : u
              }),
            onApelido: (entityId: string, apelido: string) =>
              onEdit((u) => {
                const e = u.entities.find((x) => x.id === entityId)
                return e && !e.aliases.includes(apelido) ? patch(u, 'entities', entityId, { aliases: [...e.aliases, apelido] }) : u
              }),
          }
        : undefined,
    [preview, onEdit],
  )
  const order = manuscriptOrder(copy)
  const start = bookId && !series ? order.findIndex((s) => inBook(bookId, s.storyId)) : -1
  // O fim do livro: o "Ouvir" para ali (numa coleção, o fim é o fim da leitura).
  const end = bookId && !series ? order.findLastIndex((s) => inBook(bookId, s.storyId)) : -1
  useBackLayer(onClose)
  return (
    <div className="leitor-overlay" role="dialog" aria-modal="true" aria-label="Modo leitor">
      <Suspense fallback={null}>
      <ReaderView
        universe={copy}
        storageKey={`leitor:${universe.id}:${preview ? 'previa' : 'leitura'}${start >= 0 || series ? `:${bookId}` : ''}`}
        startAt={start >= 0 ? start : undefined}
        endAt={end >= 0 ? end : undefined}
        onClose={onClose}
        onComment={onComment}
        commenterName={commenterName}
        closeLabel={preview ? 'Voltar ao universo' : 'Fechar o modo leitor'}
        autorNovela={autorNovela}
        footer={
          preview ? (
            <p className="leitor-preview-note muted tiny">
              Prévia: é assim que um leitor vê, sem nada secreto. Para esconder um spoiler numa ficha, selecione o trecho e use “Esconder do leitor até…”.
            </p>
          ) : undefined
        }
      />
      </Suspense>
    </div>
  )
}

/** Quem mais está com o universo aberto agora. */
function OthersHere({ others, compact }: { others: { key: string; who: string }[]; compact: boolean }) {
  const names = others.map((o) => o.who).join(', ')
  return (
    <span className="others-here" title={`Também aqui agora: ${names}`} aria-label={`Também aqui agora: ${names}`}>
      {others.slice(0, 3).map((o) => (
        <span key={o.key} className="others-avatar" aria-hidden="true">
          {o.who.slice(0, 1).toUpperCase()}
        </span>
      ))}
      {!compact && <span className="rail-label others-names">{names}</span>}
    </span>
  )
}

/** Troca claro/escuro na hora, sem ir aos Ajustes. */
function ThemeToggle({ prefs, setPref }: { prefs: Workspace['prefs']; setPref: Workspace['setPref'] }) {
  const dark = prefs.theme === 'escuro' || (prefs.theme === 'sistema' && matchMedia('(prefers-color-scheme: dark)').matches)
  return (
    <button
      type="button"
      className="btn-icon rail-theme"
      data-tour="tema"
      aria-label={dark ? 'Usar tema claro' : 'Usar tema escuro'}
      title={dark ? 'Tema claro' : 'Tema escuro'}
      onClick={() => setPref('theme', dark ? 'claro' : 'escuro')}
    >
      {dark ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  )
}
