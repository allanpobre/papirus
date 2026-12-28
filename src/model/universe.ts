import { cachedBy, identityCache } from './memo'
import { AUTO_VERSION_PREFIX, AUTO_VERSIONS_KEPT, type SceneVersion, type StoredVersion } from './stored'
import type {
  AtlasMap,
  CollectionKey,
  Entity,
  Fact,
  Group,
  InboxItem,
  Knowledge,
  RecordOf,
  Relation,
  Revelation,
  Scene,
  SceneDoc,
  Seed,
  Session,
  Story,
  TimelineEvent,
  Universe,
} from './schema'

/** Operações puras sobre o universo. Nunca alteram o objeto recebido. */

export const EMPTY_DOC: SceneDoc = { type: 'doc', content: [{ type: 'paragraph' }] }

export const now = () => new Date().toISOString()
export const newId = () => crypto.randomUUID()

export function createUniverse(name = 'Meu universo'): Universe {
  const t = now()
  return {
    id: newId(),
    name,
    description: '',
    stories: [],
    collections: [],
    scenes: [],
    entities: [],
    relations: [],
    events: [],
    facts: [],
    knowledge: [],
    seeds: [],
    groups: [],
    sessions: [],
    revelations: [],
    inbox: [],
    maps: [],
    continuity: [],
    systems: [],
    sheets: [],
    tables: [],
    monsters: [],
    boards: [],
    trash: [],
    history: [],
    cloudCopyOf: null,
    versionKind: null,
    book: null,
    books: [],
    settings: { calendarSuffix: '', dailyWordGoal: 0, ignoredNames: [], calendarMonths: [], fieldTemplates: {}, deadline: null, nextNote: null },
    dailyStart: {},
    createdAt: t,
    updatedAt: t,
  }
}

// ---------------------------------------------------------------------------
// Coleções genéricas

export type Draft<K extends CollectionKey> = Omit<RecordOf<K>, 'id' | 'createdAt' | 'updatedAt'>

export function insert<K extends CollectionKey>(
  universe: Universe,
  key: K,
  draft: Draft<K>,
): [Universe, RecordOf<K>] {
  const t = now()
  let filled = draft
  // Ficha nova sem campos: ganha os campos sugeridos para o tipo dela (modelos de universo).
  if (key === 'entities') {
    const e = draft as Draft<'entities'>
    const keys = universe.settings.fieldTemplates?.[e.kind] ?? []
    if (!e.fields.length && keys.length) filled = { ...e, fields: keys.map((k) => ({ key: k, value: '' })) } as unknown as Draft<K>
  }
  const record = { ...filled, id: newId(), createdAt: t, updatedAt: t } as RecordOf<K>
  const list = universe[key] as RecordOf<K>[]
  return [{ ...universe, [key]: [...list, record], updatedAt: t }, record]
}

/** Uma cena que fica pronta (ou uma pista resolvida) ganha a data; se deixar de estar, a data sai. */
function stampDone(key: CollectionKey, before: object, changes: object, after: object, t: string): object {
  const end = key === 'scenes' ? 'pronta' : key === 'seeds' ? 'resolvida' : null
  const statusOf = (x: object) => ('status' in x ? x.status : undefined)
  const status = statusOf(after)
  // Quem desfaz devolve a data de antes: vale a que veio.
  if (!end || 'doneAt' in changes || status === statusOf(before)) return after
  return { ...after, doneAt: status === end ? t : undefined }
}

export function patch<K extends CollectionKey>(
  universe: Universe,
  key: K,
  id: string,
  changes: Partial<Draft<K>>,
): Universe {
  const t = now()
  const list = universe[key] as RecordOf<K>[]
  return {
    ...universe,
    [key]: list.map((r) => (r.id === id ? stampDone(key, r, changes, { ...r, ...changes, updatedAt: t }, t) : r)),
    updatedAt: t,
  }
}

export function remove<K extends CollectionKey>(universe: Universe, key: K, id: string): Universe {
  const list = universe[key] as RecordOf<K>[]
  return { ...universe, [key]: list.filter((r) => r.id !== id), updatedAt: now() }
}

export function byId<K extends CollectionKey>(
  universe: Universe,
  key: K,
  id: string | null | undefined,
): RecordOf<K> | undefined {
  if (!id) return undefined
  const list = universe[key] as RecordOf<K>[]
  if (list.length < 32) return list.find((r) => r.id === id)
  let index = indexes.get(list)
  if (!index) {
    index = new Map(list.map((r) => [r.id, r]))
    indexes.set(list, index)
  }
  return index.get(id) as RecordOf<K> | undefined
}

/** Índice por id de cada coleção. As listas são imutáveis, então o índice vale enquanto a lista existir. */
const indexes = new WeakMap<readonly { id: string }[], Map<string, { id: string }>>()

// ---------------------------------------------------------------------------
// Rascunhos padrão de cada tipo de registro

export const draftEntity = (kind: string, name: string): Draft<'entities'> => ({
  kind,
  name,
  aliases: [],
  summary: '',
  description: '',
  tags: [],
  canon: 'estabelecido',
  editorial: 'rascunho',
  parentId: null,
  startYear: null,
  endYear: null,
  fields: [],
})

export const GENERAL_SCOPE = { kind: 'geral' as const, fromYear: null, toYear: null, storyIds: [], sceneIds: [] }

export const draftRelation = (fromId: string, toId: string, type: string): Draft<'relations'> => ({
  fromId,
  toId,
  type,
  note: '',
  canon: 'estabelecido',
  via: [],
  scope: GENERAL_SCOPE,
})

export const draftEvent = (title: string, year: number): Draft<'events'> => ({
  title,
  kind: 'evento',
  year,
  endYear: null,
  description: '',
  entityIds: [],
  placeId: null,
  importance: 2,
  canon: 'estabelecido',
})

export const draftFact = (fields: Partial<Draft<'facts'>> = {}): Draft<'facts'> => ({
  subjectId: null,
  predicate: '',
  value: '',
  objectId: null,
  speakerId: null,
  sourceSceneId: null,
  quote: '',
  canon: 'estabelecido',
  editorial: 'provisorio',
  note: '',
  ...fields,
})

export const draftSeed = (title: string, kind: Seed['kind'] = 'semente'): Draft<'seeds'> => ({
  kind,
  title,
  description: '',
  status: 'aberta',
  setupSceneId: null,
  payoffSceneId: null,
  entityIds: [],
  clues: [],
})

export const draftSession = (number: number, groupId: string | null): Draft<'sessions'> => ({
  number,
  title: `Sessão ${number}`,
  playedOn: new Date().toISOString().slice(0, 10),
  groupId,
  status: 'planejada',
  prep: '',
  log: [],
  fight: '',
  fightMode: 'classica',
  sides: null,
  turnId: null,
  acted: [],
  strongStart: '',
  beats: [],
  beatId: null,
  initiative: [],
  startedAt: null,
  attendance: {},
  notices: [],
  requests: [],
  effects: [],
  worldYear: null,
  recap: '',
  recapShared: false,
  turn: 0,
  round: 1,
})

export const draftInbox = (
  text: string,
  source: InboxItem['source'] = 'captura',
  sourceName = '',
): Draft<'inbox'> => ({ text, source, sourceName, status: 'aberto' })

export const draftKnowledge = (holderId: string, factId: string): Draft<'knowledge'> => ({
  holderId,
  factId,
  state: 'sabe',
  sinceSceneId: null,
  note: '',
})

export const draftRevelation = (
  groupId: string,
  target: Revelation['target'],
  targetId: string,
  sessionId: string | null,
): Draft<'revelations'> => ({
  groupId,
  target,
  targetId,
  depth: target === 'entidade' ? 'resumo' : 'completo',
  sessionId,
})

export const draftGroup = (name: string, systemId: string | null = null): Draft<'groups'> => ({ name, systemId, showSheetsInCodex: true, share: null, theme: null, initiativeMode: 'classica', clocks: [] })

export const draftMap = (name: string, image: string, width: number, height: number): Draft<'maps'> => ({
  name,
  image,
  width,
  height,
  pins: [],
})

// ---------------------------------------------------------------------------
// Manuscrito

export function scenesOf(universe: Universe, storyId: string | null): Scene[] {
  return universe.scenes.filter((s) => s.storyId === storyId).sort((a, b) => a.order - b.order)
}

const orderCache = identityCache()
const bookScenesCache = identityCache()
const bookStoriesCache = identityCache()
const bookOnlyScenesCache = identityCache()

/**
 * Todas as cenas na ordem de leitura: histórias em ordem, depois as cenas soltas.
 * O resultado é guardado enquanto as cenas e as histórias forem as mesmas: não altere o array devolvido.
 */
export function manuscriptOrder(universe: Universe): Scene[] {
  return cachedBy(orderCache, [universe.scenes, universe.stories], () => [...universe.stories.flatMap((s) => scenesOf(universe, s.id)), ...scenesOf(universe, null)])
}

/** As cenas do livro escolhido no alto, na ordem de leitura; sem livro (null), todas. (Guardado, como `manuscriptOrder`.) */
/*
 * O livro escolhido no alto pode ser um livro (o id da história) ou uma série: dois ou mais livros juntos,
 * guardados como os ids separados por vírgula (ids não têm vírgula). Sem nada (null), todos os livros.
 */

/** Os livros da escolha (null: todos). */
export const bookIdsOf = (bookId: string | null): string[] | null => (bookId ? bookId.split(',').filter(Boolean) : null)
/** Em que história nasce uma cena nova: a da última cena, a do livro escolhido (numa série, o primeiro) ou a única que existe. */
export const storyForNewScene = (universe: Universe, bookId: string | null, last?: Scene | null): string | null =>
  last?.storyId ?? bookIdsOf(bookId)?.[0] ?? (universe.stories.length === 1 ? universe.stories[0].id : null)
/** A escolha é uma série (mais de um livro)? */
export const isSeries = (bookId: string | null): boolean => (bookIdsOf(bookId)?.length ?? 0) > 1
/** A história faz parte da escolha? (sem escolha, todas fazem) */
export const inBook = (bookId: string | null, storyId: string | null | undefined): boolean => !bookId || (!!storyId && bookIdsOf(bookId)!.includes(storyId))
/** A série como valor guardado (na ordem do universo). Um livro só vira o id dele; nenhum, null. */
export const seriesId = (universe: Universe, ids: string[]): string | null => {
  const picked = universe.stories.map((s) => s.id).filter((id) => ids.includes(id))
  return picked.length ? picked.join(',') : null
}
/** As coleções dentro de outra (filhas, netas…), sem repetir (protege de um ciclo). */
export function collectionTree(universe: Pick<Universe, 'collections'>, collectionId: string): string[] {
  const out = [collectionId]
  for (let i = 0; i < out.length; i++) for (const c of universe.collections) if (c.parentId === out[i] && !out.includes(c.id)) out.push(c.id)
  return out
}
/** Os livros de uma coleção, com os das coleções que estão dentro dela (ex.: o Malkai dentro do Papilio). */
export function collectionStoryIds(universe: Pick<Universe, 'collections' | 'stories'>, collectionId: string): string[] {
  const inside = collectionTree(universe, collectionId)
  return universe.stories.filter((s) => s.collectionId && inside.includes(s.collectionId)).map((s) => s.id)
}
/** Escolher uma coleção = escolher os livros dela juntos (a série guardada). Sem livros, null. */
export const collectionBookId = (universe: Pick<Universe, 'collections' | 'stories'>, collectionId: string): string | null => seriesId(universe as Universe, collectionStoryIds(universe, collectionId))
/** A coleção que a escolha guardada representa (a mais ampla, se duas dão no mesmo), para mostrar o nome dela. */
export function collectionOfBook(universe: Pick<Universe, 'collections' | 'stories'>, bookId: string | null) {
  if (!bookId) return undefined
  const depth = (id: string) => collectionTree(universe, id).length
  return [...universe.collections].sort((a, b) => depth(b.id) - depth(a.id)).find((c) => collectionBookId(universe, c.id) === bookId)
}
/** Quem está solto: livros que não estão em coleção nenhuma. */
export const looseStories = (universe: Pick<Universe, 'collections' | 'stories'>) => universe.stories.filter((s) => !s.collectionId || !universe.collections.some((c) => c.id === s.collectionId))

/** O livro escolhido para mostrar (título): um livro, ou a série com os títulos juntos. */
export function chosenBook(universe: Universe, bookId: string | null): { id: string; title: string } | undefined {
  const ids = bookIdsOf(bookId)
  if (!ids) return undefined
  const stories = universe.stories.filter((s) => ids.includes(s.id))
  if (!stories.length) return undefined
  const collection = ids.length > 1 ? collectionOfBook(universe, bookId) : undefined
  if (collection) return { id: bookId!, title: collection.name }
  return { id: bookId!, title: stories.map((s) => s.title || 'Sem título').join(' + ') }
}

export function bookScenes(universe: Universe, bookId: string | null): Scene[] {
  const order = manuscriptOrder(universe)
  if (!bookId) return order
  const perBook = cachedBy(bookScenesCache, [order], () => new Map<string, Scene[]>())
  let list = perBook.get(bookId)
  if (!list) perBook.set(bookId, (list = order.filter((s) => inBook(bookId, s.storyId))))
  return list
}

/**
 * O universo só com o livro escolhido (a história e as cenas dele), para as telas que mostram o
 * manuscrito. Sem livro (null), o universo inteiro. Mudanças continuam sendo feitas no universo todo.
 */
export function bookOnly(universe: Universe, bookId: string | null): Universe {
  if (!bookId) return universe
  // Os arrays filtrados são guardados: assim as contas guardadas por array (quem aparece) valem de novo em outra tela.
  const stories = cachedBy(bookStoriesCache, [universe.stories], () => new Map<string, Universe['stories']>())
  const scenes = cachedBy(bookOnlyScenesCache, [universe.scenes], () => new Map<string, Scene[]>())
  if (!stories.has(bookId)) stories.set(bookId, universe.stories.filter((s) => inBook(bookId, s.id)))
  if (!scenes.has(bookId)) scenes.set(bookId, universe.scenes.filter((s) => inBook(bookId, s.storyId)))
  return { ...universe, stories: stories.get(bookId)!, scenes: scenes.get(bookId)! }
}

export function addStory(universe: Universe, title = 'Nova história'): [Universe, Story] {
  return insert(universe, 'stories', { title, synopsis: '', structure: 'livre' })
}

export function renameStory(universe: Universe, storyId: string, title: string): Universe {
  return patch(universe, 'stories', storyId, { title })
}

/** Remove a história. Suas cenas não são apagadas: viram cenas soltas. */
export function removeStory(universe: Universe, storyId: string): Universe {
  const t = now()
  let order = nextOrder(universe, null)
  return {
    ...universe,
    stories: universe.stories.filter((s) => s.id !== storyId),
    relations: universe.relations.map((r) =>
      r.scope.storyIds.includes(storyId) ? { ...r, scope: { ...r.scope, storyIds: r.scope.storyIds.filter((x) => x !== storyId) } } : r,
    ),
    scenes: universe.scenes.map((s) =>
      s.storyId === storyId ? { ...s, storyId: null, order: order++, updatedAt: t } : s,
    ),
    updatedAt: t,
  }
}

/** O título que uma cena nova recebe. Para mostrar, conta como "sem título" (veja `sceneTitle`). */
export const DEFAULT_SCENE_TITLE = 'Nova cena'

/** Só o título que a pessoa deu: vazio se a cena não tem. É o que vai para o leitor e para o livro. */
export function ownTitle(scene: { title: string }): string {
  const t = scene.title.trim()
  return t === DEFAULT_SCENE_TITLE ? '' : t
}

/**
 * O nome de uma cena para mostrar: o título que a pessoa deu, ou o começo do texto
 * ("Era noite em Ostria quando Kaya…") no lugar de "Nova cena".
 */
export function sceneTitle(scene: { title: string; text: string }): string {
  const t = scene.title.trim()
  if (t && t !== DEFAULT_SCENE_TITLE) return t
  const sentence = scene.text.trim().split(/(?<=[.!?…])\s/)[0] ?? ''
  const words = sentence.split(/\s+/).filter(Boolean)
  if (!words.length) return t || 'Sem título'
  if (words.length <= 8) return sentence.replace(/[.,;:]$/, '')
  return `${words.slice(0, 6).join(' ').replace(/[.,;:!?]+$/, '')}…`
}

export function addScene(
  universe: Universe,
  storyId: string | null,
  title = DEFAULT_SCENE_TITLE,
): [Universe, Scene] {
  return insert(universe, 'scenes', {
    title,
    storyId,
    order: nextOrder(universe, storyId),
    doc: EMPTY_DOC,
    text: '',
    synopsis: '',
    status: 'rascunho',
    povId: null,
    placeId: null,
    date: null,
    presentIds: [],
    notes: '',
    want: '',
    obstacle: '',
    outcome: '',
    shift: '',
    versions: [],
    comments: [],
  })
}

export function updateScene(
  universe: Universe,
  sceneId: string,
  changes: Partial<Omit<Scene, 'id' | 'createdAt' | 'updatedAt'>>,
): Universe {
  return patch(universe, 'scenes', sceneId, changes)
}

export function removeScene(universe: Universe, sceneId: string): Universe {
  const clear = (v: string | null) => (v === sceneId ? null : v)
  return {
    ...remove(universe, 'scenes', sceneId),
    facts: universe.facts.map((f) => ({ ...f, sourceSceneId: clear(f.sourceSceneId) })),
    knowledge: universe.knowledge.map((k) => ({ ...k, sinceSceneId: clear(k.sinceSceneId) })),
    seeds: universe.seeds.map((s) => ({
      ...s,
      setupSceneId: clear(s.setupSceneId),
      payoffSceneId: clear(s.payoffSceneId),
      clues: s.clues.map((c) => ({ ...c, sceneId: clear(c.sceneId) })),
    })),
    relations: universe.relations.map((r) =>
      r.scope.sceneIds.includes(sceneId) ? { ...r, scope: { ...r.scope, sceneIds: r.scope.sceneIds.filter((x) => x !== sceneId) } } : r,
    ),
  }
}

/** Guarda o texto atual da cena como uma versão nomeada. */
export function saveSceneVersion(universe: Universe, sceneId: string, name: string): Universe {
  const scene = byId(universe, 'scenes', sceneId)
  if (!scene) return universe
  const version = { id: newId(), name, at: now(), doc: scene.doc, text: scene.text }
  return patch(universe, 'scenes', sceneId, { versions: [version, ...scene.versions] })
}

export { AUTO_VERSION_PREFIX, isAutoVersion } from './stored'

/**
 * Na primeira mudança do dia numa cena, guarda como ela estava (uma versão por dia, as 14 últimas).
 * Assim dá para ver como a cena era ontem sem ter lembrado de guardar. Recebe e devolve a lista dessas versões
 * (que mora no aparelho, fora do universo); `null` quando não há o que guardar.
 */
export function withAutoVersion(list: StoredVersion[], scene: Pick<Scene, 'doc' | 'text'>, today = new Date()): StoredVersion[] | null {
  if (!scene.text.trim()) return null
  const name = `${AUTO_VERSION_PREFIX} em ${today.toLocaleDateString('pt-BR')}`
  if (list.some((v) => v.name === name)) return null
  return [{ id: newId(), name, at: today.toISOString(), doc: scene.doc }, ...list].slice(0, AUTO_VERSIONS_KEPT)
}

/** Troca o texto da cena por uma versão (dela ou uma guardada sozinha, passada inteira), guardando antes o texto atual. */
export function restoreSceneVersion(universe: Universe, sceneId: string, versionId: string, given?: SceneVersion): Universe {
  const scene = byId(universe, 'scenes', sceneId)
  const version = given ?? scene?.versions.find((v) => v.id === versionId)
  if (!scene || !version) return universe
  const saved = saveSceneVersion(universe, sceneId, `Antes de voltar para “${version.name}”`)
  return patch(saved, 'scenes', sceneId, { doc: version.doc, text: version.text })
}

/** Move a cena uma posição para cima (-1) ou para baixo (+1) dentro do seu grupo. */
export function moveScene(universe: Universe, sceneId: string, direction: -1 | 1): Universe {
  const scene = byId(universe, 'scenes', sceneId)
  if (!scene) return universe
  const siblings = scenesOf(universe, scene.storyId)
  const i = siblings.findIndex((s) => s.id === sceneId)
  const other = siblings[i + direction]
  if (!other) return universe
  return patch(patch(universe, 'scenes', scene.id, { order: other.order }), 'scenes', other.id, {
    order: scene.order,
  })
}

/** Põe a cena numa história (ou nas soltas), antes de outra cena (ou no fim, com `beforeId` nulo). */
export function placeScene(universe: Universe, sceneId: string, storyId: string | null, beforeId: string | null): Universe {
  const scene = byId(universe, 'scenes', sceneId)
  if (!scene || beforeId === sceneId) return universe
  const list = scenesOf(universe, storyId).filter((s) => s.id !== sceneId)
  const at = beforeId ? list.findIndex((s) => s.id === beforeId) : -1
  list.splice(at >= 0 ? at : list.length, 0, scene)
  const order = new Map(list.map((s, i) => [s.id, i]))
  const stamp = now()
  return {
    ...universe,
    scenes: universe.scenes.map((s) => (order.has(s.id) ? { ...s, order: order.get(s.id)!, ...(s.id === sceneId ? { storyId, updatedAt: stamp } : {}) } : s)),
    updatedAt: stamp,
  }
}

/** Cria uma cena logo depois de outra, na mesma história (no fim, se a outra não existir). */
export function addSceneAfter(universe: Universe, afterId: string, title = DEFAULT_SCENE_TITLE): [Universe, Scene] {
  const after = byId(universe, 'scenes', afterId)
  const storyId = after?.storyId ?? null
  const [added, scene] = addScene(universe, storyId, title)
  const list = scenesOf(added, storyId)
  const at = list.findIndex((s) => s.id === afterId)
  const beforeId = at >= 0 ? (list[at + 1]?.id ?? null) : null
  const placed = beforeId && beforeId !== scene.id ? placeScene(added, scene.id, storyId, beforeId) : added
  return [placed, byId(placed, 'scenes', scene.id) ?? scene]
}

/** Move a cena para outra história (ou para as cenas soltas), no fim da lista. */
export function moveSceneTo(universe: Universe, sceneId: string, storyId: string | null): Universe {
  return patch(universe, 'scenes', sceneId, { storyId, order: nextOrder(universe, storyId) })
}

function nextOrder(universe: Universe, storyId: string | null): number {
  const orders = universe.scenes.filter((s) => s.storyId === storyId).map((s) => s.order)
  return orders.length ? Math.max(...orders) + 1 : 0
}

// ---------------------------------------------------------------------------
// Fichas

/**
 * Remove uma ficha e as referências a ela. Relações e conhecimentos que só
 * existem por causa dela também saem; os demais registros ficam, sem o vínculo.
 */
export function removeEntity(universe: Universe, entityId: string): Universe {
  const clear = (v: string | null) => (v === entityId ? null : v)
  const without = (ids: string[]) => ids.filter((x) => x !== entityId)
  const t = now()
  return {
    ...universe,
    entities: universe.entities
      .filter((e) => e.id !== entityId)
      .map((e) => (e.parentId === entityId ? { ...e, parentId: null } : e)),
    relations: universe.relations
      .filter((r) => r.fromId !== entityId && r.toId !== entityId)
      .map((r) => (r.via.some((v) => v.entityId === entityId) ? { ...r, via: r.via.filter((v) => v.entityId !== entityId) } : r)),
    scenes: universe.scenes.map((s) => ({
      ...s,
      povId: clear(s.povId),
      placeId: clear(s.placeId),
      presentIds: without(s.presentIds),
    })),
    events: universe.events.map((e) => ({
      ...e,
      entityIds: without(e.entityIds),
      placeId: clear(e.placeId),
    })),
    facts: universe.facts.map((f) => ({
      ...f,
      subjectId: clear(f.subjectId),
      objectId: clear(f.objectId),
      speakerId: clear(f.speakerId),
    })),
    knowledge: universe.knowledge.filter((k) => k.holderId !== entityId),
    seeds: universe.seeds.map((s) => ({ ...s, entityIds: without(s.entityIds) })),
    revelations: universe.revelations.filter(
      (r) => !(r.target === 'entidade' && r.targetId === entityId),
    ),
    maps: universe.maps.map((m) => ({ ...m, pins: m.pins.filter((p) => p.entityId !== entityId) })),
    sheets: universe.sheets.map((s) => (s.entityId === entityId ? { ...s, entityId: null } : s)),
    updatedAt: t,
  }
}

export function removeFact(universe: Universe, factId: string): Universe {
  return {
    ...remove(universe, 'facts', factId),
    knowledge: universe.knowledge.filter((k) => k.factId !== factId),
    revelations: universe.revelations.filter((r) => !(r.target === 'fato' && r.targetId === factId)),
  }
}

export function removeGroup(universe: Universe, groupId: string): Universe {
  return {
    ...remove(universe, 'groups', groupId),
    sheets: universe.sheets.map((s) => (s.groupId === groupId ? { ...s, groupId: null } : s)),
    sessions: universe.sessions.map((s) => (s.groupId === groupId ? { ...s, groupId: null } : s)),
    revelations: universe.revelations.filter((r) => r.groupId !== groupId),
  }
}

export function removeSession(universe: Universe, sessionId: string): Universe {
  return {
    ...remove(universe, 'sessions', sessionId),
    revelations: universe.revelations.map((r) =>
      r.sessionId === sessionId ? { ...r, sessionId: null } : r,
    ),
  }
}

/** Remove um sistema; mesas e fichas de jogo que o usavam ficam sem sistema. */
export function removeSystem(universe: Universe, systemId: string): Universe {
  return {
    ...remove(universe, 'systems', systemId),
    groups: universe.groups.map((g) => (g.systemId === systemId ? { ...g, systemId: null } : g)),
    sheets: universe.sheets.map((s) => (s.systemId === systemId ? { ...s, systemId: null } : s)),
  }
}

/** Remove uma ficha de jogo e tira o vínculo das iniciativas. */
export function removeSheet(universe: Universe, sheetId: string): Universe {
  return {
    ...remove(universe, 'sheets', sheetId),
    sessions: universe.sessions.map((s) => ({
      ...s,
      initiative: s.initiative.map((i) => (i.sheetId === sheetId ? { ...i, sheetId: null } : i)),
    })),
  }
}

/** Nome de exibição de uma ficha. */
export function entityName(universe: Universe, id: string | null | undefined): string {
  const e = byId(universe, 'entities', id)
  return e ? e.name || 'Sem nome' : ''
}

/** Todos os nomes pelos quais a entidade aparece. */
export function namesOf(entity: Entity): string[] {
  return [entity.name, ...entity.aliases].map((n) => n.trim()).filter(Boolean)
}

/** Uma cópia completa do universo com novo ID, para explorar um "E se…?". */
export function forkUniverse(universe: Universe, name: string): Universe {
  const t = now()
  return { ...structuredClone(universe), id: newId(), name, createdAt: t, updatedAt: t }
}

export type {
  AtlasMap,
  Entity,
  Fact,
  Group,
  InboxItem,
  Knowledge,
  Relation,
  Revelation,
  Scene,
  Seed,
  Session,
  Story,
  TimelineEvent,
  Universe,
}
