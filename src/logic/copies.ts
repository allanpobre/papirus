import type { CollectionKey, Universe } from '../model/schema'
import { AUTO_VERSION_PREFIX, newId, remove, removeEntity, removeFact, removeGroup, removeScene, removeSession, removeSheet, removeStory, removeSystem } from '../model/universe'
import { stableJson } from '../share/merge'
import { TRACKED } from './history'

/**
 * Cópias de conflitos antigos: quando dois aparelhos mexiam no mesmo item, o do outro lado entrava ao lado com
 * "(versão de …)" no nome. Aqui elas são achadas, comparadas com a original e arrumadas, sem nada sumir de vez
 * (o que sai vai para a lixeira, como qualquer item apagado).
 */
type Item = { id: string } & Record<string, unknown>

const SUFFIX = /^(.*\S) \(versão de ([^()]+)\)$/

export interface CopyFound {
  kind: CollectionKey
  id: string
  /** O nome inteiro, com o "(versão de …)". */
  label: string
  /** O nome sem o sufixo. */
  baseName: string
  /** De quem era a versão ("outro aparelho", um nome…). */
  who: string
  /** A original: o item com o nome sem o sufixo (a da mesma história, se for cena). */
  originalId: string | null
  /** Igual à original em tudo, menos o nome, a ordem e as datas: apagar a cópia não perde nada. */
  identical: boolean
}

const nameKey = (x: Item): 'title' | 'name' | null => (typeof x.title === 'string' ? 'title' : typeof x.name === 'string' ? 'name' : null)
const list = (u: Universe, k: CollectionKey) => u[k] as unknown as Item[]

/**
 * O item sem o que é de cada um (id, nome, ordem e datas), para comparar o conteúdo. As versões “Guardada sozinha”
 * (cada cena faz as suas, com id e hora próprios) não contam; as guardadas à mão contam, pelo nome e pelo texto.
 */
function content(x: Item, key: 'title' | 'name'): string {
  const { id: _id, order: _o, createdAt: _c, updatedAt: _u, doneAt: _d, [key]: _n, ...rest } = x
  if (Array.isArray(rest.versions)) {
    rest.versions = (rest.versions as { name?: unknown; text?: unknown }[]).filter((v) => !String(v.name).startsWith(AUTO_VERSION_PREFIX)).map((v) => ({ name: v.name, text: v.text }))
  }
  return stableJson(rest)
}

/** Todas as cópias "(versão de …)" do universo. */
export function findCopies(u: Universe): CopyFound[] {
  const out: CopyFound[] = []
  for (const kind of TRACKED) {
    const items = list(u, kind)
    if (!items.some((x) => nameKey(x) && SUFFIX.test(String(x[nameKey(x)!])))) continue
    const byName = new Map<string, Item[]>()
    for (const x of items) {
      const k = nameKey(x)
      if (k) byName.set(String(x[k]), [...(byName.get(String(x[k])) ?? []), x])
    }
    for (const x of items) {
      const k = nameKey(x)
      const m = k ? SUFFIX.exec(String(x[k])) : null
      if (!k || !m) continue
      const candidates = (byName.get(m[1]!) ?? []).filter((o) => o.id !== x.id)
      const original = candidates.find((o) => o.storyId === x.storyId) ?? candidates[0] ?? null
      out.push({ kind, id: x.id, label: String(x[k]), baseName: m[1]!, who: m[2]!, originalId: original?.id ?? null, identical: !!original && content(original, k) === content(x, k) })
    }
  }
  return out
}

/** A cópia e a original, como estão agora (para mostrar a diferença). */
export function copyItems(u: Universe, c: CopyFound): { copy: Item | null; original: Item | null } {
  const items = list(u, c.kind)
  return { copy: items.find((x) => x.id === c.id) ?? null, original: c.originalId ? (items.find((x) => x.id === c.originalId) ?? null) : null }
}

/** Tira a cópia (cada tipo tira também o que prendia nela). Vai para a lixeira pelo histórico. */
export function dropCopy(u: Universe, c: CopyFound): Universe {
  switch (c.kind) {
    case 'scenes':
      return removeScene(u, c.id)
    case 'entities':
      return removeEntity(u, c.id)
    case 'stories':
      return removeStory(u, c.id)
    case 'groups':
      return removeGroup(u, c.id)
    case 'sessions':
      return removeSession(u, c.id)
    case 'systems':
      return removeSystem(u, c.id)
    case 'sheets':
      return removeSheet(u, c.id)
    case 'facts':
      return removeFact(u, c.id)
    default:
      return remove(u, c.kind, c.id)
  }
}

/** Apaga de uma vez as cópias que são iguais às originais. Devolve quantas. */
export function dropIdenticalCopies(u: Universe): { universe: Universe; count: number } {
  let universe = u
  let count = 0
  for (const c of findCopies(u)) {
    if (!c.identical) continue
    universe = dropCopy(universe, c)
    count++
  }
  return { universe, count }
}

/** O nome do "Versão de …", com a data da cópia. */
function versionName(who: string, iso: unknown): string {
  const d = new Date(String(iso))
  if (Number.isNaN(d.getTime())) return `Versão de ${who}`
  return `Versão de ${who} · ${d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
}

/** Cena: o texto da cópia vira uma versão da cena original (em Versões), e a cópia sai. */
export function copyAsVersion(u: Universe, c: CopyFound): Universe {
  if (c.kind !== 'scenes' || !c.originalId) return u
  const copy = u.scenes.find((s) => s.id === c.id)
  const original = u.scenes.find((s) => s.id === c.originalId)
  if (!copy || !original) return u
  const at = new Date().toISOString()
  const version = { id: newId(), name: versionName(c.who, copy.updatedAt), at: Number.isNaN(Date.parse(copy.updatedAt)) ? at : copy.updatedAt, doc: copy.doc, text: copy.text }
  const withVersion: Universe = { ...u, scenes: u.scenes.map((s) => (s.id === original.id ? { ...s, versions: [...s.versions, version], updatedAt: at } : s)), updatedAt: at }
  return removeScene(withVersion, copy.id)
}

/** Fica com a cópia como um item de verdade: tira o "(versão de …)" do nome. */
export function keepCopy(u: Universe, c: CopyFound): Universe {
  const at = new Date().toISOString()
  const items = list(u, c.kind)
  const k = items.find((x) => x.id === c.id)
  const key = k ? nameKey(k) : null
  if (!key) return u
  return { ...u, [c.kind]: items.map((x) => (x.id === c.id ? { ...x, [key]: c.baseName, updatedAt: at } : x)), updatedAt: at }
}
