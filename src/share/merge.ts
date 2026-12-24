import { trimHistory } from '../logic/history'
import { mergedNoAi } from '../logic/noAi'
import type { HistoryEntry, Universe } from '../model/schema'
import { newId } from '../model/universe'

/** Comparação que não depende da ordem das chaves. */
export function stableJson(value: unknown): string {
  return JSON.stringify(value, (_k, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) : v,
  )
}
const same = (a: unknown, b: unknown) => a === b || stableJson(a) === stableJson(b)

type Item = Record<string, unknown>

export interface MergeResult {
  universe: Universe
  /** Nomes das cópias criadas quando os dois lados mexeram no mesmo campo do mesmo registro. */
  copies: string[]
  /** Nomes das cenas cujo texto mudou dos dois lados: fica o meu, e o do outro lado vira uma versão da própria cena. */
  versions: string[]
  /** Cenas cujo texto mudou em relação ao "meu" lado (o editor precisa recarregar). */
  changedScenes: string[]
  /** O resultado é igual ao "meu" lado (nada chegou de fora). */
  unchanged: boolean
}

function label(item: Item): string {
  return String(item.title ?? item.name ?? item.text ?? '').slice(0, 60) || 'Sem título'
}

function copyOf(item: Item, who: string): Item {
  const c: Item = { ...item, id: newId() }
  const suffix = ` (versão de ${who})`
  if (typeof c.title === 'string') c.title += suffix
  else if (typeof c.name === 'string') c.name += suffix
  return c
}

/**
 * Junta duas versões de um universo que partiram da mesma base, registro por registro
 * (ficha, cena, fato…). Quem mexeu num registro ganha; se os dois mexeram no mesmo,
 * fica a minha versão e a outra vira uma cópia ao lado. Nada se perde:
 * um registro apagado de um lado só some se o outro lado não mexeu nele.
 */
export function mergeUniverse(base: Universe, mine: Universe, theirs: Universe, who: string): MergeResult {
  const copies: string[] = []
  const versions: string[] = []
  const out: Record<string, unknown> = {}
  const keys = new Set([...Object.keys(mine), ...Object.keys(theirs)])

  for (const key of keys) {
    const m = (mine as unknown as Record<string, unknown>)[key]
    const t = (theirs as unknown as Record<string, unknown>)[key]
    const b = (base as unknown as Record<string, unknown>)[key]
    if (key === 'history' && Array.isArray(m) && Array.isArray(t)) {
      out[key] = mergeHistory(m as HistoryEntry[], t as HistoryEntry[])
    } else if (Array.isArray(m) && Array.isArray(t)) {
      const idKey = key === 'continuity' ? 'key' : 'id'
      if (!(m as Item[]).every((x) => x && typeof x === 'object' && idKey in x)) {
        out[key] = same(m, b) ? t : m
        continue
      }
      out[key] = mergeList(Array.isArray(b) ? (b as Item[]) : [], m as Item[], t as Item[], idKey, key !== 'continuity', key === 'scenes', who, copies, versions)
    } else if (key === 'dailyStart' && m && t && typeof m === 'object' && typeof t === 'object') {
      out[key] = { ...(t as object), ...(m as object) }
    } else {
      out[key] = same(m, b) ? t : m
    }
  }

  const universe = out as unknown as Universe
  // Os ajustes vão em bloco, mas a trava "nunca usa IA" é olhada à parte: um bloco não pode desligá-la sem querer.
  const noAi = mergedNoAi(base.settings.noAi, mine.settings.noAi, theirs.settings.noAi)
  if (universe.settings.noAi !== noAi) universe.settings = { ...universe.settings, noAi }
  const mineScenes = new Map(mine.scenes.map((s) => [s.id, s]))
  const changedScenes = universe.scenes.filter((s) => !same(mineScenes.get(s.id)?.doc, s.doc)).map((s) => s.id)
  const content = (u: Universe) => stableJson({ ...u, updatedAt: '' })
  const merged = content(universe)
  const unchanged = merged === content(mine)
  // Igual ao outro lado: fica a versão dele, com a mesma data (assim ninguém regrava à toa).
  const result = merged === content(theirs) ? theirs : unchanged ? mine : { ...universe, updatedAt: new Date().toISOString() }
  return { universe: result, copies, versions, changedScenes, unchanged }
}

/**
 * O histórico dos dois lados: cada mudança uma vez (se as duas pontas juntaram a mesma, vale a mais recente), do mais novo
 * para o mais velho. Nunca vira "cópia" (não é conteúdo do universo) e continua cabendo no limite do histórico.
 */
function mergeHistory(mine: HistoryEntry[], theirs: HistoryEntry[]): HistoryEntry[] {
  const byId = new Map<string, HistoryEntry>()
  for (const h of [...mine, ...theirs]) {
    const have = byId.get(h.id)
    if (!have || Date.parse(h.at) > Date.parse(have.at)) byId.set(h.id, h)
  }
  const all = [...byId.values()]
  // O mais novo primeiro; na mesma hora, a ordem de antes (a lista só cresce pela frente).
  const order = new Map([...mine, ...theirs].map((h, i) => [h.id, i]))
  all.sort((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0) || order.get(a.id)! - order.get(b.id)!)
  return trimHistory(all)
}

/** Une duas listas de itens com `id`, sem repetir o mesmo `id` (vale o primeiro) nem a mesma versão (nome e texto iguais). */
function unionById(mine: unknown[], theirs: unknown[]): unknown[] {
  const seen = new Set<unknown>()
  const marks = new Set<string>()
  const out: unknown[] = []
  for (const x of [...mine, ...theirs]) {
    const item = x as Item
    const mark = typeof item.name === 'string' && typeof item.text === 'string' ? `${item.name}\u0000${item.text}` : null
    if (seen.has(item.id) || (mark && marks.has(mark))) continue
    seen.add(item.id)
    if (mark) marks.add(mark)
    out.push(x)
  }
  return out
}

/**
 * Junta dois itens campo a campo, a partir da base: o que só um lado mudou entra; só o mesmo campo mudado
 * dos dois lados conflita (fica o meu). As versões e os comentários de uma cena se somam, e vale a data mais nova.
 */
function mergeFields(before: Item, mine: Item, theirs: Item): { item: Item; clashes: string[] } {
  const item: Item = {}
  const clashes: string[] = []
  for (const k of new Set([...Object.keys(mine), ...Object.keys(theirs)])) {
    const [m, t, b] = [mine[k], theirs[k], before[k]]
    if (same(m, t) || same(t, b)) item[k] = m
    else if (same(m, b)) item[k] = t
    else if (k === 'updatedAt') item[k] = String(m) >= String(t) ? m : t
    // Os dois terminaram a mesma cena: vale a data mais nova, sem conflito.
    else if (k === 'doneAt') item[k] = String(m ?? '') >= String(t ?? '') ? m : t
    else if ((k === 'versions' || k === 'comments') && Array.isArray(m) && Array.isArray(t)) item[k] = unionById(m, t)
    else {
      item[k] = m
      clashes.push(k)
    }
  }
  return { item, clashes }
}

/** O texto do outro lado, guardado como uma versão da cena (com quem e quando). */
function versionOfTheirs(other: Item, who: string): Item {
  const when = new Date(String(other.updatedAt))
  const at = Number.isNaN(when.getTime()) ? '' : ` · ${when.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} ${when.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
  return { id: newId(), name: `Versão de ${who}${at}`, at: Number.isNaN(when.getTime()) ? new Date().toISOString() : when.toISOString(), doc: other.doc, text: other.text }
}

function mergeList(base: Item[], mine: Item[], theirs: Item[], idKey: string, canCopy: boolean, isScenes: boolean, who: string, copies: string[], versions: string[]): Item[] {
  const b = new Map(base.map((x) => [x[idKey], x]))
  const t = new Map(theirs.map((x) => [x[idKey], x]))
  const mineIds = new Set(mine.map((x) => x[idKey]))
  const result: Item[] = []

  for (const m of mine) {
    const id = m[idKey]
    const before = b.get(id)
    const other = t.get(id)
    if (!other) {
      // Apagado do outro lado: só some se eu não mexi.
      if (!before || !same(m, before)) result.push(m)
      continue
    }
    if (same(m, other) || (before && same(other, before))) result.push(m)
    else if (before && same(m, before)) result.push(other)
    else {
      // Os dois mexeram: campo a campo, só o mesmo campo conflita.
      const joined = before ? mergeFields(before, m, other) : null
      if (joined && !joined.clashes.length) {
        result.push(joined.item)
        continue
      }
      const mineNow = joined ? joined.item : m
      // Numa cena, se só o texto conflita, o do outro lado vira uma versão da própria cena (e não uma cena nova ao lado).
      if (canCopy && isScenes && joined && joined.clashes.every((k) => k === 'doc' || k === 'text')) {
        result.push({ ...mineNow, versions: unionById((mineNow.versions as unknown[] | undefined) ?? [], [versionOfTheirs(other, who)]) })
        versions.push(label(other))
        continue
      }
      result.push(mineNow)
      if (canCopy) {
        result.push(copyOf(other, who))
        copies.push(label(other))
      }
    }
  }
  for (const other of theirs) {
    const id = other[idKey]
    if (mineIds.has(id)) continue
    const before = b.get(id)
    // Apagado aqui: volta só se o outro lado mexeu depois.
    if (!before || !same(other, before)) result.push(other)
  }
  return result
}

/**
 * A frase que conta o que ficou guardado ao lado quando os dois lados mexeram no mesmo lugar.
 * `who` é "outro aparelho" (a mesma conta) ou o nome de quem mexeu.
 */
export function clashNotice(r: { copies: string[]; versions: string[] }, who: string): string {
  const names = [...r.versions, ...r.copies]
  const what = names.length === 1 ? `“${names[0]}”` : `${names.length} itens`
  const head = who === 'outro aparelho' ? `Você mexeu aqui e em outro aparelho: ${what}.` : `Você e ${who} mexeram no mesmo lugar: ${what}.`
  const text = `o texto de ${who} ficou guardado nas Versões da cena`
  const copy = `a versão de ${who} foi guardada ao lado, com “(versão de ${who})” no nome`
  if (r.versions.length && r.copies.length) return `${head} Nas cenas, ${text}; nos outros itens, ${copy}.`
  return `${head} ${r.versions.length ? text[0].toUpperCase() + text.slice(1) : copy[0].toUpperCase() + copy.slice(1)}.`
}
