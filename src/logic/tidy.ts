import { worldLevel } from '../model/kind'
import type { Editorial, Entity, Universe } from '../model/schema'
import { patch } from '../model/universe'
import type { View } from '../state/workspace'
import { sceneCounts } from './appearances'
import { similarPairs, textNames } from './tidyNames'
import { worldGaps } from './worldGaps'

/*
 * O modo Organizar: as partes chatas de arrumar o mundo, num lugar só.
 * - "Para arrumar": uma página de avisos em grupos (cada um com o número, o porquê e um botão).
 * - "Completar": as fichas em Rascunho, uma por vez, das mais citadas para as menos.
 * Tudo se pode dispensar ("Está bom assim"): isso só esconde, nunca apaga nada do mundo.
 */

/** A chave de uma ficha dispensada do Completar (em `settings.tidyDismissed`). */
export const fichaKey = (id: string) => `ficha:${id}`
/** Prefixo (no aparelho, por universo) do resumo do que chegou ao trazer um mundo: o cartão “Chegou do arquivo” do Para arrumar. */
export const ARRIVAL_KEY = 'chegou:'
/** A chave de um aviso escondido do Para arrumar. */
export const grupoKey = (key: string) => `grupo:${key}`

const dismissedOf = (u: Universe) => new Set(u.settings.tidyDismissed ?? [])
export const isDismissed = (u: Universe, key: string) => dismissedOf(u).has(key)

/** Liga ou desliga uma dispensa. Sem nenhuma, o campo some do universo. */
export function setDismissed(u: Universe, key: string, on: boolean): Universe {
  const now = u.settings.tidyDismissed ?? []
  const next = on ? [...new Set([...now, key])] : now.filter((k) => k !== key)
  return { ...u, settings: { ...u.settings, tidyDismissed: next.length ? next : undefined } }
}

/** Troca o "Quão pronta" de uma ficha. */
export const markEditorial = (u: Universe, id: string, editorial: Editorial): Universe => patch(u, 'entities', id, { editorial })

/**
 * Em que pé está uma ficha do Completar: só com o nome (nada escrito), sem resumo ou já com resumo.
 * É a ordem da fila: quem tem menos vem antes.
 */
export type Tier = 'nome' | 'resumo' | 'rascunho'
const RANK: Record<Tier, number> = { nome: 0, resumo: 1, rascunho: 2 }

/** Só com o nome: sem resumo, texto, campos, listas, apelidos nem etiquetas. */
export function isBare(e: Entity): boolean {
  return !e.summary.trim() && !e.description.trim() && e.fields.length === 0 && !e.lists?.length && e.aliases.length === 0 && e.tags.length === 0
}

export const tierOf = (e: Entity): Tier => (isBare(e) ? 'nome' : e.summary.trim() ? 'rascunho' : 'resumo')

/** Quantas fichas só com o nome fazem o Organizar aparecer no Simples (quem trouxe um mundo grande precisa dele; quem escreve do zero, não). */
export const MANY_BARE = 5

/** Quantas fichas há só com o nome (sem contar as que a pessoa dispensou). */
export function bareCount(u: Universe): number {
  const off = dismissedOf(u)
  let n = 0
  for (const e of u.entities) if (e.editorial === 'rascunho' && isBare(e) && !off.has(fichaKey(e.id))) n++
  return n
}

/** O Organizar aparece neste universo: sempre no Completo; no Simples, só com muita ficha só com o nome. */
export const organizeShown = (u: Universe): boolean => worldLevel(u) === 'completo' || bareCount(u) >= MANY_BARE

/** Entra no Completar: está em Rascunho e a pessoa não disse "Está bom assim". */
const inQueue = (e: Entity, off: Set<string>) => e.editorial === 'rascunho' && !off.has(fichaKey(e.id))

export interface QueueItem {
  entity: Entity
  tier: Tier
  /** Quantas vezes a ficha é citada (cenas e ligações): as mais citadas vêm antes. */
  weight: number
  /** Em quantas cenas a ficha aparece (para o filtro "Só as que aparecem nas cenas"). */
  scenes: number
}

/** Quantas ligações tem cada ficha (as pontas e quem está "por trás"). */
function relationCounts(u: Universe): Map<string, number> {
  const counts = new Map<string, number>()
  const add = (id: string) => counts.set(id, (counts.get(id) ?? 0) + 1)
  for (const r of u.relations) {
    add(r.fromId)
    add(r.toId)
    for (const v of r.via) add(v.entityId)
  }
  return counts
}

/**
 * A fila do Completar: primeiro as só com o nome, depois as sem resumo, depois as com resumo; em cada
 * grupo, as mais citadas primeiro. As que a pessoa pulou vão para o fim (é assim que ela "retoma de onde parou").
 */
export function completeQueue(u: Universe, { skipped = [] }: { skipped?: string[] } = {}): QueueItem[] {
  const off = dismissedOf(u)
  const skip = new Set(skipped)
  const scenes = sceneCounts(u)
  const links = relationCounts(u)
  return u.entities
    .filter((e) => inQueue(e, off))
    .map((entity): QueueItem => ({ entity, tier: tierOf(entity), scenes: scenes.get(entity.id) ?? 0, weight: (scenes.get(entity.id) ?? 0) + (links.get(entity.id) ?? 0) }))
    .sort(
      (a, b) =>
        Number(skip.has(a.entity.id)) - Number(skip.has(b.entity.id)) ||
        RANK[a.tier] - RANK[b.tier] ||
        b.weight - a.weight ||
        a.entity.name.localeCompare(b.entity.name, 'pt-BR'),
    )
}

/** Quantas fichas há em cada grau da fila (sem a conta pesada das cenas: serve para os avisos). */
export function queueCounts(u: Universe): Record<Tier, number> {
  const off = dismissedOf(u)
  const counts: Record<Tier, number> = { nome: 0, resumo: 0, rascunho: 0 }
  for (const e of u.entities) if (inQueue(e, off)) counts[tierOf(e)]++
  return counts
}

/** Um aviso do Para arrumar: o que é, quantos, por que importa e para onde ir resolver. */
export interface TidyGroup {
  key: string
  count: number
  text: string
  hint: string
  view: View
  /** A primeira ficha que pede o olhar, para abrir direto nela (no Completar, é onde a fila começa). */
  id: string | null
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/**
 * Os avisos do Para arrumar, na ordem de quem mais vale a pena. Os que a pessoa escondeu vêm separados (para poder
 * trazer de volta). O resumo que falta só conta as fichas que já estão marcadas como prontas: as em Rascunho
 * têm o Completar, e as "Ainda não decidi" não cobram nada.
 */
export function tidyGroups(u: Universe, { full = true }: { full?: boolean } = {}): { groups: TidyGroup[]; hidden: TidyGroup[] } {
  const queue = queueCounts(u)
  const readyNoSummary = u.entities.filter((e) => (e.editorial === 'provisorio' || e.editorial === 'definido') && !e.summary.trim())
  const open = u.inbox.filter((i) => i.status === 'aberto').length
  const names = textNames(u).filter((n) => !n.common).length
  const pairs = similarPairs(u).length
  const gaps: TidyGroup[] = worldGaps(u, { full })
    .filter((g) => g.key !== 'resumo')
    .map((g) => ({ key: g.key, count: g.count, text: g.text, hint: g.hint, view: g.view, id: g.id }))
  const list: TidyGroup[] = [
    { key: 'nome', count: queue.nome, text: plural(queue.nome, 'ficha nasceu só com o nome', 'fichas nasceram só com o nome'), hint: 'Falta quase tudo. Comece pelas mais citadas.', view: 'completar', id: null },
    { key: 'rascunho', count: queue.resumo + queue.rascunho, text: plural(queue.resumo + queue.rascunho, 'ficha em rascunho', 'fichas em rascunho'), hint: 'Uma frase e “Pronta”, uma por vez.', view: 'completar', id: null },
    {
      key: 'resumo',
      count: readyNoSummary.length,
      text: plural(readyNoSummary.length, 'ficha marcada como pronta, mas sem resumo', 'fichas marcadas como prontas, mas sem resumo'),
      hint: 'Uma frase basta: é o que aparece nas listas e na wiki.',
      view: 'fichas',
      id: readyNoSummary[0]?.id ?? null,
    },
    ...gaps,
    { key: 'nomes', count: names, text: plural(names, 'nome aparece no texto e não tem ficha', 'nomes aparecem no texto e não têm ficha'), hint: 'Crie a ficha, diga que é outro nome de alguém ou ignore. Nada é criado sem o seu toque.', view: 'nomes', id: null },
    { key: 'parecidos', count: pairs, text: plural(pairs, 'par de fichas com nome parecido', 'pares de fichas com nome parecido'), hint: 'Pode ser um erro de digitação. Só você sabe se é a mesma.', view: 'nomes', id: null },
    { key: 'ideias', count: open, text: plural(open, 'ideia esperando na caixa de entrada', 'ideias esperando na caixa de entrada'), hint: 'Decida o que vira cena, ficha ou descarte.', view: 'inbox', id: null },
  ]
  const all = list.filter((g) => g.count > 0)
  const off = dismissedOf(u)
  return { groups: all.filter((g) => !off.has(grupoKey(g.key))), hidden: all.filter((g) => off.has(grupoKey(g.key))) }
}
