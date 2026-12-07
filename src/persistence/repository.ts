import { mesaTheme, NO_THEME } from '../rpg/themes'
import { universeKind, type UniverseKind } from '../model/kind'
import { isLocalOnly, sampleKindOf, type SampleKind } from '../model/sample'
import { migrate } from '../model/migrations'
import { CURRENT_SCHEMA_VERSION, type SavedFile, type Universe } from '../model/schema'
import { cleanName, hasOldCopyName, originalOf } from './cloudCopy'
import type { KeyValueStore } from './storage'

const keys = (universeId: string) => ({
  current: `universe:${universeId}:current`,
  previous: `universe:${universeId}:previous`,
  snapshots: `universe:${universeId}:snapshots`,
  /** O universo como estava na última vez em que este aparelho e a nuvem ficaram iguais. */
  base: `universe:${universeId}:base`,
  /** A data dessa base (para saber se existe sem ler o universo inteiro). */
  baseAt: `universe:${universeId}:base-at`,
  emergency: `papirus:emergency:${universeId}`,
})
const snapshotKey = (snapshotId: string) => `snapshot:${snapshotId}`

/** Chave usada pela primeira versão, quando só existia um universo. */
const LEGACY_CURRENT = 'universe:current'
const LEGACY_EMERGENCY = 'papirus:emergency'
const LIBRARY_KEY = 'library:index'

/** Snapshots automáticos mantidos por universo. Os nomeados nunca são apagados sozinhos. */
const AUTO_SNAPSHOT_LIMIT = 12
/** Intervalo mínimo entre snapshots automáticos. */
const AUTO_SNAPSHOT_INTERVAL_MS = 30 * 60 * 1000

export interface SnapshotInfo {
  id: string
  name: string
  at: string
  auto: boolean
  words: number
}

/** A cópia de emergência lida, com a marca da última mudança que ela tem (ausente nas cópias de antes). */
interface Rescue {
  file: SavedFile
  changeAt: number | undefined
}

/** A marca de mudança guardada ao lado do arquivo (o esquema descarta o que não conhece, por isso lê-se antes). */
const stampOf = (raw: unknown): number | undefined => {
  const at = (raw as { changeAt?: unknown } | null | undefined)?.changeAt
  return typeof at === 'number' && Number.isFinite(at) ? at : undefined
}

/**
 * A cópia de emergência é mais nova que o que está salvo? Com a marca dos dois lados, vale a marca (exata: o que
 * mudou sem mexer na data do universo também conta; marcas iguais são o mesmo conteúdo). Sem marca em algum lado
 * (cópias de antes, ou gravações de fora do editor), vale a data do universo, como sempre foi.
 */
function rescueIsNewer(rescue: Rescue, saved: Universe, savedAt: number | undefined): boolean {
  if (rescue.changeAt !== undefined && savedAt !== undefined) return rescue.changeAt > savedAt
  return rescue.file.universe.updatedAt > saved.updatedAt
}

/**
 * Lê e grava um universo. Antes de cada gravação, a versão anterior é preservada
 * em uma segunda chave, para recuperação em caso de problema.
 *
 * Gravações em IndexedDB são assíncronas e podem não terminar quando a página
 * é fechada. Por isso existe também uma cópia de emergência síncrona, gravada
 * no localStorage ao sair da página e usada no próximo carregamento se for
 * mais recente que a cópia principal.
 */
export class UniverseRepository {
  private revision = 0
  /** Verdadeiro se o último `load` usou a cópia de emergência, que ainda precisa ser salva. */
  recoveredFromEmergency = false
  private readonly store: KeyValueStore
  private readonly emergency: Storage | null
  private readonly k: ReturnType<typeof keys>
  readonly universeId: string

  constructor(store: KeyValueStore, universeId: string, emergency: Storage | null = null) {
    this.store = store
    this.emergency = emergency
    this.universeId = universeId
    this.k = keys(universeId)
  }

  get storeKind() {
    return this.store.kind
  }

  async load(): Promise<Universe | null> {
    const raw = await this.store.get(this.k.current)
    const main = raw === undefined ? null : migrate(raw)
    const rescue = this.readEmergency()

    const file = rescue && (!main || rescueIsNewer(rescue, main.universe, stampOf(raw))) ? rescue.file : main
    this.recoveredFromEmergency = file !== null && file === rescue?.file
    if (!file) return null
    this.revision = Math.max(main?.revision ?? 0, file.revision)
    return file.universe
  }

  /**
   * `changeAt` é o instante da última mudança que este universo já tem (a "marca"): quem grava de dentro do
   * editor passa a marca do que está gravando. É ela, e não a data do universo, que diz qual cópia é mais nova:
   * há mudanças (nome, ajustes) que não mexem na data do universo.
   */
  async save(universe: Universe, changeAt?: number): Promise<void> {
    const previous = await this.store.get(this.k.current)
    if (previous !== undefined) {
      await this.store.set(this.k.previous, previous)
      // Outra instância pode ter salvo antes: a revisão nunca volta para trás.
      const prevRevision = (previous as { revision?: unknown }).revision
      if (typeof prevRevision === 'number' && prevRevision > this.revision) this.revision = prevRevision
    }
    await this.store.set(this.k.current, { ...this.toFile(universe, ++this.revision), ...(changeAt === undefined ? {} : { changeAt }) })
    // Só descarta a cópia de emergência se ela não for mais nova que o que acabou de ser salvo.
    const rescue = this.readEmergency()
    if (rescue && !rescueIsNewer(rescue, universe, changeAt)) this.clearEmergency()
    await this.maybeAutoSnapshot(universe)
  }

  /** Grava de forma síncrona uma cópia de emergência. Seguro para chamar em `pagehide`. */
  saveEmergency(universe: Universe, changeAt?: number): void {
    try {
      this.emergency?.setItem(this.k.emergency, JSON.stringify({ ...this.toFile(universe), ...(changeAt === undefined ? {} : { changeAt }) }))
    } catch {
      // Sem espaço ou sem acesso: a gravação principal ainda pode concluir.
    }
  }

  /** Arquivo completo, no formato salvo, para exportação/backup. */
  toFile(universe: Universe, revision = this.revision): SavedFile {
    return { schemaVersion: CURRENT_SCHEMA_VERSION, revision, universe }
  }

  // -------------------------------------------------------------------------
  // A base: o ponto em comum com a nuvem

  /**
   * Guarda o universo como o ponto em comum entre este aparelho e a nuvem (os dois estão iguais
   * agora). Se depois os dois lados mudarem, é a partir daqui que se sabe quem mexeu em quê, para
   * juntar as mudanças em vez de escolher um lado.
   */
  async saveBase(universe: Universe): Promise<void> {
    await this.store.set(this.k.base, this.toFile(universe, 0))
    await this.store.set(this.k.baseAt, universe.updatedAt)
  }

  /** A data da base guardada, ou `null` se não há. */
  async baseAt(): Promise<string | null> {
    return ((await this.store.get(this.k.baseAt)) as string | undefined) ?? null
  }

  async loadBase(): Promise<Universe | null> {
    const raw = await this.store.get(this.k.base)
    if (raw === undefined) return null
    try {
      return migrate(raw).universe
    } catch {
      // Base ilegível: como se não houvesse (o conflito vira uma pergunta, em vez de juntar).
      return null
    }
  }

  // -------------------------------------------------------------------------
  // Snapshots

  async listSnapshots(): Promise<SnapshotInfo[]> {
    return ((await this.store.get(this.k.snapshots)) as SnapshotInfo[] | undefined) ?? []
  }

  async createSnapshot(universe: Universe, name: string, auto = false): Promise<SnapshotInfo> {
    const info: SnapshotInfo = {
      id: crypto.randomUUID(),
      name,
      at: new Date().toISOString(),
      auto,
      words: countWords(universe),
    }
    await this.store.set(snapshotKey(info.id), this.toFile(universe))
    let list = [info, ...(await this.listSnapshots())]
    const autos = list.filter((s) => s.auto)
    for (const old of autos.slice(AUTO_SNAPSHOT_LIMIT)) {
      await this.store.delete(snapshotKey(old.id))
      list = list.filter((s) => s.id !== old.id)
    }
    await this.store.set(this.k.snapshots, list)
    return info
  }

  /** Põe de volta uma versão que veio de um backup (com o nome e a data dela). Não repete a que já está. */
  async importSnapshot(info: SnapshotInfo, universe: Universe): Promise<boolean> {
    const list = await this.listSnapshots()
    if (list.some((s) => s.id === info.id)) return false
    await this.store.set(snapshotKey(info.id), this.toFile(universe))
    const next = [...list, { ...info, auto: false }].sort((a, b) => b.at.localeCompare(a.at))
    await this.store.set(this.k.snapshots, next)
    return true
  }

  async readSnapshot(snapshotId: string): Promise<Universe> {
    const raw = await this.store.get(snapshotKey(snapshotId))
    if (raw === undefined) throw new Error('Snapshot não encontrado.')
    return migrate(raw).universe
  }

  async deleteSnapshot(snapshotId: string): Promise<void> {
    await this.store.delete(snapshotKey(snapshotId))
    const list = (await this.listSnapshots()).filter((s) => s.id !== snapshotId)
    await this.store.set(this.k.snapshots, list)
  }

  /** Apaga o universo e tudo ligado a ele neste armazenamento. */
  async destroy(): Promise<void> {
    for (const s of await this.listSnapshots()) await this.store.delete(snapshotKey(s.id))
    await this.store.delete(this.k.snapshots)
    await this.store.delete(this.k.current)
    await this.store.delete(this.k.previous)
    await this.store.delete(this.k.base)
    await this.store.delete(this.k.baseAt)
    this.clearEmergency()
  }

  private async maybeAutoSnapshot(universe: Universe) {
    const last = (await this.listSnapshots()).find((s) => s.auto)
    if (last && Date.now() - Date.parse(last.at) < AUTO_SNAPSHOT_INTERVAL_MS) return
    await this.createSnapshot(universe, 'Automático', true)
  }

  private readEmergency(): Rescue | null {
    try {
      const raw = this.emergency?.getItem(this.k.emergency)
      if (!raw) return null
      const parsed: unknown = JSON.parse(raw)
      return { file: migrate(parsed), changeAt: stampOf(parsed) }
    } catch {
      // Cópia de emergência ilegível: ignorada, nunca sobrepõe a principal.
      return null
    }
  }

  private clearEmergency() {
    try {
      this.emergency?.removeItem(this.k.emergency)
    } catch {
      // Ignorado.
    }
  }
}

export interface LibraryEntry {
  id: string
  name: string
  updatedAt: string
  words: number
  /** Universo de exemplo: fica só neste aparelho. */
  sample?: boolean
  /** Qual exemplo (Oz ou O Alienista), para "Recomeçar" abrir o mesmo. */
  sampleKind?: SampleKind
  /** Capa do universo ("img:…"), para a lista de universos. */
  cover?: string
  /** Setor: escrita ou campanha (entradas antigas, sem isto, são de escrita até a próxima gravação). */
  kind?: UniverseKind
  /** Tem uma mesa de RPG (campanha, ou universo de escrita com mesa). */
  sessions?: number
  /** Personagens de jogadores (fichas de jogo). */
  sheets?: number
  /** Tema da mesa (o do primeiro grupo), para o cartão no setor RPG. "nenhum" = cores do app. */
  theme?: string
  /** É uma versão guardada de outro universo (o id dele): fica dentro dele na lista e não sobe para a nuvem. */
  cloudCopyOf?: string
  /** De onde veio a versão guardada. */
  versionKind?: 'nuvem' | 'backup' | 'anterior'
}

/** Índice dos universos guardados neste navegador. */
/** Um universo apagado, guardado por {@link TRASH_DAYS} dias. */
export interface TrashedUniverse {
  id: string
  name: string
  kind: string
  words: number
  deletedAt: string
  universe: Universe
}
export const TRASH_DAYS = 30
const TRASH_KEY = 'library:lixeira'

export class Library {
  readonly store: KeyValueStore
  private readonly emergency: Storage | null

  constructor(store: KeyValueStore, emergency: Storage | null = null) {
    this.store = store
    this.emergency = emergency
  }

  get storeKind() {
    return this.store.kind
  }

  repository(universeId: string) {
    return new UniverseRepository(this.store, universeId, this.emergency)
  }

  async list(): Promise<LibraryEntry[]> {
    await this.adoptLegacy()
    const list = ((await this.store.get(LIBRARY_KEY)) as LibraryEntry[] | undefined) ?? []
    // Entradas de antes dos setores: descobre uma vez se cada universo é escrita ou campanha.
    const missing = list.filter((e) => !e.kind || (e.sessions !== undefined && e.theme === undefined))
    if (missing.length) {
      for (const e of missing) {
        try {
          const u = await this.repository(e.id).load()
          e.kind = u ? universeKind(u) : 'escrita'
          if (u?.groups.length) Object.assign(e, tableInfo(u))
        } catch {
          e.kind = 'escrita'
        }
      }
      await this.store.set(LIBRARY_KEY, list)
    }
    await this.adoptOldCopies(list)
    return [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }

  /**
   * Cópias de antes da marca ("Nome (versão da nuvem)", um universo a mais a cada conflito): cada uma
   * vira versão guardada do universo dela, com o nome limpo. Marcada, ela não sobe mais para a nuvem
   * e aparece dentro do universo, não solta na lista. Sem original aqui, fica como está.
   */
  private async adoptOldCopies(list: LibraryEntry[]): Promise<void> {
    const loose = list.filter((e) => !e.cloudCopyOf && !e.sample && hasOldCopyName(e.name))
    if (!loose.length) return
    let changed = false
    for (const copy of loose) {
      try {
        const original = await originalOf(this, copy, list)
        if (!original) continue
        const repo = this.repository(copy.id)
        const u = await repo.load()
        if (!u) continue
        await repo.save({ ...u, name: cleanName(u.name), cloudCopyOf: original.id, versionKind: 'nuvem' })
        copy.name = cleanName(copy.name)
        copy.cloudCopyOf = original.id
        copy.versionKind = 'nuvem'
        changed = true
      } catch {
        // Não deu para ler ou gravar: fica como está e tenta de novo na próxima.
      }
    }
    if (changed) await this.store.set(LIBRARY_KEY, list)
  }

  /** Registra ou atualiza o universo no índice. */
  async touch(universe: Universe): Promise<void> {
    const list = ((await this.store.get(LIBRARY_KEY)) as LibraryEntry[] | undefined) ?? []
    const entry: LibraryEntry = {
      id: universe.id,
      name: universe.name,
      updatedAt: universe.updatedAt,
      words: countWords(universe),
      ...(isLocalOnly(universe) ? { sample: true, ...(sampleKindOf(universe) ? { sampleKind: sampleKindOf(universe)! } : {}) } : {}),
      ...(universe.settings.cover ? { cover: universe.settings.cover } : {}),
      kind: universeKind(universe),
      ...(universe.groups.length ? tableInfo(universe) : {}),
      ...(universe.cloudCopyOf ? { cloudCopyOf: universe.cloudCopyOf, versionKind: universe.versionKind ?? 'nuvem' } : {}),
    }
    const i = list.findIndex((e) => e.id === universe.id)
    if (i >= 0) list[i] = entry
    else list.push(entry)
    await this.store.set(LIBRARY_KEY, list)
  }

  /**
   * Apagar de verdade é para a lixeira: uma cópia do universo fica guardada por 30 dias (em Seus universos,
   * "Apagados recentemente"), e só então some. Antes, apagar não tinha volta.
   */
  async trash(universeId: string): Promise<void> {
    const u = await this.repository(universeId).load()
    const entry = (((await this.store.get(LIBRARY_KEY)) as LibraryEntry[] | undefined) ?? []).find((e) => e.id === universeId)
    if (u && !entry?.sample) {
      const bin = await this.trashed()
      const item: TrashedUniverse = { id: u.id, name: u.name || 'Sem nome', kind: entry?.kind ?? universeKind(u), words: countWords(u), deletedAt: new Date().toISOString(), universe: u }
      await this.store.set(TRASH_KEY, [item, ...bin.filter((t) => t.id !== u.id)])
    }
    await this.remove(universeId)
  }

  /** Os universos na lixeira (os de mais de 30 dias somem aqui). */
  async trashed(): Promise<TrashedUniverse[]> {
    const all = ((await this.store.get(TRASH_KEY)) as TrashedUniverse[] | undefined) ?? []
    const limit = Date.now() - TRASH_DAYS * 86_400_000
    const kept = all.filter((t) => Date.parse(t.deletedAt) >= limit)
    if (kept.length !== all.length) await this.store.set(TRASH_KEY, kept)
    return kept
  }

  /** Traz de volta da lixeira, com o mesmo id (e a nuvem, se houver conta, recebe de novo ao abrir). */
  async restore(universeId: string): Promise<Universe | null> {
    const bin = await this.trashed()
    const item = bin.find((t) => t.id === universeId)
    if (!item) return null
    await this.repository(item.id).save(item.universe)
    await this.touch(item.universe)
    await this.store.set(TRASH_KEY, bin.filter((t) => t.id !== universeId))
    return item.universe
  }

  /** Apaga de vez o que está na lixeira. */
  async forget(universeId: string): Promise<void> {
    const bin = await this.trashed()
    await this.store.set(TRASH_KEY, bin.filter((t) => t.id !== universeId))
  }

  async remove(universeId: string): Promise<void> {
    await this.repository(universeId).destroy()
    const list = ((await this.store.get(LIBRARY_KEY)) as LibraryEntry[] | undefined) ?? []
    await this.store.set(
      LIBRARY_KEY,
      list.filter((e) => e.id !== universeId),
    )
  }

  /** Importa o universo salvo pela primeira versão (uma única chave) para o índice. */
  private async adoptLegacy() {
    const legacy = await this.store.get(LEGACY_CURRENT)
    let legacyEmergency: string | null = null
    try {
      legacyEmergency = this.emergency?.getItem(LEGACY_EMERGENCY) ?? null
    } catch {
      legacyEmergency = null
    }
    if (legacy === undefined && !legacyEmergency) return

    const candidates: Universe[] = []
    if (legacy !== undefined) candidates.push(migrate(legacy).universe)
    if (legacyEmergency) {
      try {
        candidates.push(migrate(JSON.parse(legacyEmergency)).universe)
      } catch {
        // Ignorada.
      }
    }
    const newest = candidates.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
    if (newest) {
      await this.repository(newest.id).save(newest)
      await this.touch(newest)
    }
    await this.store.delete(LEGACY_CURRENT)
    try {
      this.emergency?.removeItem(LEGACY_EMERGENCY)
    } catch {
      // Ignorado.
    }
  }
}

// Contagem por cena, guardada enquanto a cena não muda: ao digitar, só a cena aberta é recontada.
const sceneWords = new WeakMap<Universe['scenes'][number], number>()

/** O que o cartão de uma mesa mostra: sessões, personagens e o tema do primeiro grupo. */
function tableInfo(u: Universe): Pick<LibraryEntry, 'sessions' | 'sheets' | 'theme'> {
  const g = u.groups[0]
  const system = g?.systemId ? u.systems.find((x) => x.id === g.systemId) : undefined
  return { sessions: u.sessions.length, sheets: u.sheets.length, theme: mesaTheme(g?.theme, system?.name) ?? NO_THEME }
}

export function countWords(universe: Universe): number {
  let n = 0
  for (const s of universe.scenes) {
    let w = sceneWords.get(s)
    if (w === undefined) {
      w = wordCount(s.text)
      sceneWords.set(s, w)
    }
    n += w
  }
  return n
}

/** Os textos longos contados por último: a mesma cena é contada por várias partes da tela a cada redesenho. */
const counted = new Map<string, number>()

export function wordCount(text: string): number {
  if (text.length < 2000) return countNow(text)
  const hit = counted.get(text)
  if (hit !== undefined) return hit
  const n = countNow(text)
  counted.set(text, n)
  if (counted.size > 24) counted.delete(counted.keys().next().value as string)
  return n
}

function countNow(text: string): number {
  const m = text.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)
  return m ? m.length : 0
}
