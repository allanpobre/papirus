import { CONTENT_BLOCKS } from '../model/blocks'
import type { Entity, Relation, Universe } from '../model/schema'
import { fold } from './text'

/*
 * Juntar duas fichas que são a mesma (Organizar › Nomes). A que fica recebe tudo da outra: as ligações, as cenas, as
 * datas, os fatos, o mapa, a ficha de jogo… O que estava escrito não se perde: o nome da que sai vira apelido e o texto
 * que não couber vai para o fim da descrição. A que sai vai para a Lixeira (30 dias), como qualquer ficha apagada.
 *
 * A troca de ids é geral (anda por todo o universo e troca todo valor igual ao id que sai), de propósito: assim, campo
 * novo do esquema que guarde o id de uma ficha já entra na junção sem ninguém lembrar dele. No fim, se sobrar alguma
 * referência à ficha que saiu, a junção não acontece (`null`): nunca deixa um id solto.
 */

/** Partes do universo em que a troca não mexe: a lixeira e o histórico guardam como as coisas eram, e `derivedFrom` é do universo de origem. */
const UNTOUCHED = new Set(['trash', 'history', 'derivedFrom'])
/** Ids são UUIDs (36 letras): texto mais longo que isto nunca é um id. */
const MAX_ID = 64

/** Troca ids (em valores e em chaves de objeto) em qualquer lugar do valor, devolvendo o mesmo objeto onde nada mudou. */
function remapDeep(value: unknown, map: ReadonlyMap<string, string>): unknown {
  if (typeof value === 'string') return value.length <= MAX_ID ? (map.get(value) ?? value) : value
  if (Array.isArray(value)) {
    let out: unknown[] | null = null
    value.forEach((item, i) => {
      const next = remapDeep(item, map)
      if (next !== item && !out) out = value.slice()
      if (out) out[i] = next
    })
    return out ?? value
  }
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>
    let changed = false
    const out: Record<string, unknown> = {}
    for (const [key, item] of Object.entries(obj)) {
      const next = remapDeep(item, map)
      const newKey = map.get(key) ?? key
      if (next !== item || newKey !== key) changed = true
      // Se a chave nova já existe, vale a que já estava (a ficha que fica).
      if (newKey in out && newKey !== key) continue
      out[newKey] = next
    }
    return changed ? out : value
  }
  return value
}

/** Onde um id de ficha ainda aparece no universo (caminhos), fora da lixeira, do histórico e do universo de origem. Para conferir a junção. */
export function findRefs(u: Universe, id: string, limit = 20): string[] {
  const found: string[] = []
  const walk = (value: unknown, path: string) => {
    if (found.length >= limit) return
    if (typeof value === 'string') {
      // As dispensas do Organizar guardam o id dentro do texto ("ficha:<id>", "par:<a>|<b>").
      if (value === id || ((value.startsWith('ficha:') || value.startsWith('par:')) && value.includes(id))) found.push(path)
    } else if (Array.isArray(value)) value.forEach((v, i) => walk(v, `${path}[${i}]`))
    else if (value && typeof value === 'object')
      for (const [k, v] of Object.entries(value)) {
        if (k === id) found.push(`${path}.${k} (chave)`)
        walk(v, `${path}.${k}`)
      }
  }
  for (const [k, v] of Object.entries(u)) if (!UNTOUCHED.has(k)) walk(v, k)
  return found
}

/** O que uma ficha tem pendurado no universo (para mostrar o que passa de uma para a outra). */
export interface Usage {
  relations: number
  scenes: number
  events: number
  facts: number
  knowledge: number
  maps: number
  sheets: number
  children: number
}

export function usageOf(u: Universe, id: string): Usage {
  return {
    relations: u.relations.filter((r) => r.fromId === id || r.toId === id).length,
    scenes: u.scenes.filter((s) => s.povId === id || s.placeId === id || s.presentIds.includes(id)).length,
    events: u.events.filter((e) => e.entityIds.includes(id) || e.placeId === id).length,
    facts: u.facts.filter((f) => f.subjectId === id || f.objectId === id || f.speakerId === id).length,
    knowledge: u.knowledge.filter((k) => k.holderId === id).length,
    maps: u.maps.filter((m) => m.pins.some((p) => p.entityId === id) || (m.regions ?? []).some((r) => r.entityId === id)).length,
    sheets: u.sheets.filter((s) => s.entityId === id).length,
    children: u.entities.filter((e) => e.parentId === id).length,
  }
}

/** Quanto a ficha tem de coisa ligada a ela (para sugerir qual das duas fica: a que já tem mais vida no mundo). */
export const usageTotal = (x: Usage) => Object.values(x).reduce((a, b) => a + b, 0)

/** O que a junção fez, em números (para dizer à pessoa). */
export interface MergeSummary {
  /** Ligações, cenas etc. que passaram para a ficha que fica (as da que saiu). */
  moved: Usage
  /** Ligações entre as duas fichas (somem: uma ligação de alguém com ela mesma não faz sentido). */
  between: number
  /** Ligações repetidas que viraram uma só. */
  repeated: number
}

const same = (x: string, y: string) => fold(x.trim()) === fold(y.trim())

/** A lista sem repetidos (sem ligar para maiúsculas, acentos e espaços nas pontas), na ordem em que apareceu. */
function uniqText(list: string[]): string[] {
  const seen = new Set<string>()
  return list.filter((t) => {
    const key = fold(t.trim())
    if (!key || seen.has(key)) return false
    seen.add(key)
    return true
  })
}

const uniqId = <T extends string>(list: T[]): T[] => [...new Set(list)]

/** As listas da ficha que sai passam para a que fica; a de mesmo nome (ou da mesma opção do "Quem é") vira uma só. */
function mergeLists(a: Entity, b: Entity): { lists: Entity['lists']; listMap: Map<string, string> } {
  const out = [...(a.lists ?? [])]
  const listMap = new Map<string, string>()
  for (const lb of b.lists ?? []) {
    const i = out.findIndex((l) => (lb.definer ? l.definer === lb.definer : !l.definer && same(l.name, lb.name)))
    if (i < 0) {
      out.push(lb)
      continue
    }
    const la = out[i]
    listMap.set(lb.id, la.id)
    const shared = [...la.shared]
    for (const s of lb.shared) if (!shared.some((x) => same(x.key, s.key))) shared.push(s)
    // "Vazio" quer dizer "qualquer tipo": se uma das duas aceitava tudo, a lista junta também aceita.
    const accepts = la.accepts.length && lb.accepts.length ? uniqId([...la.accepts, ...lb.accepts]) : []
    out[i] = { ...la, shared, accepts }
  }
  return { lists: out.length ? out : a.lists, listMap }
}

/** A ficha que fica, com o que a outra tinha de seu: o que a que fica já tem vale; o que faltar vem da outra. */
function mergeInto(a: Entity, b: Entity, lists: Entity['lists'], at: string): Entity {
  // O que não couber (dois resumos diferentes, um campo com dois valores) vai para o fim da descrição.
  const left: string[] = []
  if (a.summary.trim() && b.summary.trim() && !same(a.summary, b.summary)) left.push(`Resumo: ${b.summary.trim()}`)

  const fields = [...a.fields]
  for (const f of b.fields) {
    const i = fields.findIndex((x) => same(x.key, f.key))
    if (i < 0) fields.push(f)
    else if (!fields[i].value.trim() && f.value.trim()) fields[i] = { ...f, key: fields[i].key }
    else if (f.value.trim() && !same(fields[i].value, f.value)) left.push(`${f.key}: ${f.value.trim()}`)
  }

  let description = a.description
  if (!a.description.trim()) description = b.description
  else if (b.description.trim() && !same(a.description, b.description)) left.push(b.description.trim())
  if (left.length) description = [description.trim(), `— Da ficha “${b.name}”, juntada a esta —\n${left.join('\n')}`].filter(Boolean).join('\n\n')

  const nodes = [...(a.nodes ?? []), ...(b.nodes ?? []).filter((n) => !(a.nodes ?? []).some((m) => m.id === n.id))]
  const learned = [...(a.learned ?? []), ...(b.learned ?? []).filter((l) => !(a.learned ?? []).some((m) => m.systemId === l.systemId && m.nodeId === l.nodeId))]
  const refs = [...(a.refs ?? []), ...(b.refs ?? []).filter((r) => !(a.refs ?? []).some((m) => m.id === r.id))]
  const phases = [...(a.phases ?? []), ...(b.phases ?? []).filter((p) => !(a.phases ?? []).some((m) => m.id === p.id))]
  const feasts = [...(a.feasts ?? []), ...(b.feasts ?? []).filter((f) => !(a.feasts ?? []).some((m) => same(m.name, f.name)))]
  const books = uniqId([...(a.books ?? []), ...(b.books ?? [])])
  // A página da ficha é a da que fica; as notas, citações e galerias da outra vêm junto.
  const blocks = a.blocks && b.blocks ? [...a.blocks, ...b.blocks.filter((x) => (CONTENT_BLOCKS as readonly string[]).includes(x.type) && !a.blocks!.some((y) => y.id === x.id))] : (a.blocks ?? b.blocks)
  const game = a.game && b.game ? { traits: uniqText([...a.game.traits, ...b.game.traits]), mods: { ...b.game.mods, ...a.game.mods } } : (a.game ?? b.game)
  const language =
    a.language && b.language
      ? {
          ...a.language,
          syllables: uniqText([...a.language.syllables, ...b.language.syllables]),
          sounds: a.language.sounds || b.language.sounds,
          example: a.language.example || b.language.example,
          words: [...(a.language.words ?? []), ...(b.language.words ?? []).filter((w) => !(a.language!.words ?? []).some((m) => same(m.word, w.word)))],
          placeEnding: a.language.placeEnding ?? b.language.placeEnding,
          familyPrefix: a.language.familyPrefix ?? b.language.familyPrefix,
        }
      : (a.language ?? b.language)
  const bookRoles = a.bookRoles || b.bookRoles ? { ...b.bookRoles, ...a.bookRoles } : undefined

  return {
    ...a,
    // O nome da que sai (e os apelidos dela) viram apelidos da que fica: o texto que a cita continua achando a ficha.
    aliases: uniqText([...a.aliases, b.name, ...b.aliases]).filter((x) => !same(x, a.name)),
    summary: a.summary.trim() ? a.summary : b.summary,
    description,
    tags: uniqText([...a.tags, ...b.tags]),
    // Um segredo nunca passa a ser mostrado só por causa de uma junção.
    canon: a.canon === 'secreto' || b.canon === 'secreto' ? 'secreto' : a.canon,
    editorial: a.editorial === 'rascunho' && b.editorial !== 'rascunho' ? b.editorial : a.editorial,
    // Se uma estava dentro da outra, a troca já fez dela "filha dela mesma": nesse caso vale o pai da outra.
    parentId: (a.parentId !== a.id ? a.parentId : null) ?? (b.parentId !== a.id ? b.parentId : null),
    startYear: a.startYear ?? b.startYear,
    endYear: a.endYear ?? b.endYear,
    fields,
    image: a.image || b.image || a.image,
    ...(lists ? { lists } : {}),
    ...(b.wikiHidden ? { wikiHidden: true } : {}),
    // Se só a que sai aparecia a partir de uma cena, a junta também (esconder mais é o lado seguro).
    ...(!a.reveal && b.reveal ? { reveal: b.reveal } : {}),
    ...(blocks ? { blocks } : {}),
    ...(nodes.length ? { nodes } : {}),
    ...(learned.length ? { learned } : {}),
    ...(refs.length ? { refs } : {}),
    ...(phases.length ? { phases } : {}),
    ...(feasts.length ? { feasts } : {}),
    ...(books.length ? { books } : {}),
    ...(game ? { game } : {}),
    ...(language ? { language } : {}),
    ...(!a.role && b.role ? { role: b.role } : {}),
    ...(bookRoles ? { bookRoles } : {}),
    updatedAt: at,
  }
}

/** Duas ligações que dizem a mesma coisa (mesmos dois lados, mesmo tipo, mesma lista, mesmo período). */
const relationKey = (r: Relation) =>
  [r.fromId, r.toId, fold(r.type), r.listId ?? '', r.role ?? '', r.scope.kind, r.scope.fromYear, r.scope.toYear, r.scope.storyIds.join(','), r.scope.sceneIds.join(',')].join('|')

/** Quem fica e quem sai, se a junção couber (sem a mesma ficha dos dois lados). */
export function mergeEntities(u: Universe, keepId: string, dropId: string, now = new Date()): { universe: Universe; summary: MergeSummary } | null {
  const keep = u.entities.find((e) => e.id === keepId)
  const drop = u.entities.find((e) => e.id === dropId)
  if (!keep || !drop || keepId === dropId) return null
  const at = now.toISOString()

  const iKeep = u.entities.indexOf(keep)
  const iDrop = u.entities.indexOf(drop)
  const { lists, listMap } = mergeLists(keep, drop)
  const map = new Map<string, string>([[dropId, keepId], ...listMap])

  // Ligações entre as duas fichas somem antes da troca (viram "ela com ela mesma").
  const between = u.relations.filter((r) => (r.fromId === keepId && r.toId === dropId) || (r.fromId === dropId && r.toId === keepId))
  const betweenIds = new Set(between.map((r) => r.id))
  const moved = usageOf({ ...u, relations: u.relations.filter((r) => !betweenIds.has(r.id)) }, dropId)
  const base: Universe = { ...u, relations: u.relations.filter((r) => !betweenIds.has(r.id)) }

  // A troca de ids em tudo, menos onde ela não deve mexer.
  const swapped = { ...base } as Record<string, unknown>
  for (const key of Object.keys(base)) if (!UNTOUCHED.has(key)) swapped[key] = remapDeep((base as unknown as Record<string, unknown>)[key], map)
  const v = swapped as unknown as Universe

  // A troca também renomeou o `id` da ficha que sai (ela é um valor igual ao id): pelas posições, que não mudam.
  let merged = mergeInto(v.entities[iKeep], v.entities[iDrop], lists, at)
  // A ficha não pode ficar dentro dela mesma (nem num ciclo de lugares: A dentro de B dentro de A).
  const parentOf = new Map(v.entities.flatMap((e, i) => (i === iDrop ? [] : [[e.id, e.parentId] as const])))
  parentOf.set(keepId, merged.parentId)
  for (let cur: string | null = merged.parentId ?? null, steps = 0; cur; cur = parentOf.get(cur) ?? null, steps++) {
    if (cur === keepId || steps > 100) {
      merged = { ...merged, parentId: null }
      break
    }
  }
  const entities = v.entities.flatMap((e, i) => (i === iDrop ? [] : [i === iKeep ? merged : e]))

  // Quem passou a estar duas vezes no mesmo lugar (a mesma ficha em "quem aparece") fica uma vez só.
  const scenes = v.scenes.map((s, i) => (s === u.scenes[i] ? s : { ...s, presentIds: uniqId(s.presentIds) }))
  const events = v.events.map((e, i) => (e === u.events[i] ? e : { ...e, entityIds: uniqId(e.entityIds) }))
  const seeds = v.seeds.map((s, i) => (s === u.seeds[i] ? s : { ...s, entityIds: uniqId(s.entityIds) }))

  // Ligações que ficaram iguais a outra: só as que a troca mexeu (as que já eram repetidas antes não são assunto daqui).
  const keptRel = new Map<string, Relation>()
  const original = new Map(u.relations.map((r) => [r.id, r]))
  for (const r of v.relations) if (original.get(r.id) === r) keptRel.set(relationKey(r), r)
  const droppedRel = new Set<string>()
  const noteFrom = new Map<string, string>()
  for (const r of v.relations) {
    if (original.get(r.id) === r) continue
    const k = relationKey(r)
    const first = keptRel.get(k)
    if (first) {
      droppedRel.add(r.id)
      if (!first.note.trim() && r.note.trim()) noteFrom.set(first.id, r.note)
    } else keptRel.set(k, r)
  }
  const relations = v.relations
    .filter((r) => !droppedRel.has(r.id))
    .map((r) => {
      const note = noteFrom.get(r.id)
      // Só nas que a troca mexeu: quem estava "por trás" duas vezes, ou do próprio lado da ligação, sai.
      const via = original.get(r.id) === r ? r.via : r.via.filter((x, i) => x.entityId !== r.fromId && x.entityId !== r.toId && r.via.findIndex((y) => y.entityId === x.entityId && y.role === x.role) === i)
      return via.length === r.via.length && note === undefined ? r : { ...r, via, ...(note !== undefined ? { note } : {}) }
    })

  // O mesmo personagem sabendo do mesmo fato duas vezes: fica uma.
  const originalK = new Map(u.knowledge.map((k) => [k.id, k]))
  const seenK = new Set(v.knowledge.filter((k) => originalK.get(k.id) === k).map((k) => `${k.holderId}|${k.factId}`))
  const knowledge = v.knowledge.filter((k) => {
    if (originalK.get(k.id) === k) return true
    const key = `${k.holderId}|${k.factId}`
    if (seenK.has(key)) return false
    seenK.add(key)
    return true
  })

  // "Está bom assim" da ficha que saiu (e os pares dispensados com ela) não valem mais.
  const dismissed = v.settings.tidyDismissed
  const settings = dismissed ? { ...v.settings, tidyDismissed: dismissed.filter((d) => !((d.startsWith('ficha:') || d.startsWith('par:')) && d.includes(dropId))) } : v.settings

  const universe: Universe = { ...v, entities, scenes, events, seeds, relations, knowledge, settings, updatedAt: at }
  // Última conferência: nenhuma referência pode ter sobrado.
  if (findRefs(universe, dropId, 1).length) return null

  return { universe, summary: { moved, between: between.length, repeated: droppedRel.size } }
}
