import { codexFor } from '../logic/codex'
import type { Entity, Fact, Relation, Revelation, Universe } from '../model/schema'
import { byId, draftRevelation, insert, patch, remove } from '../model/universe'

const DEEPER: Record<Revelation['depth'], Revelation['depth'] | null> = { nome: 'resumo', resumo: 'completo', completo: null }

/** Quanto o grupo sabe, como se lê. */
export const DEPTH_NOW = { nome: 'só o nome', resumo: 'o resumo', completo: 'tudo' } as const

/** O próximo passo de quem a mesa conhece só em parte: do nome ao resumo, do resumo a tudo. */
export const deeper = (depth: Revelation['depth']) => DEEPER[depth]

/**
 * O que a mesa ainda não sabe e o mestre guardou como segredo (fichas e fatos secretos ou
 * desconhecidos), e quem ela conhece só em parte.
 */
export function keptSecrets(u: Universe, groupId: string): { entities: Entity[]; facts: Fact[]; partial: { entity: Entity; depth: Revelation['depth'] }[] } {
  const codex = codexFor(u, groupId)
  const known = new Set(codex.entries.map((e) => e.entity.id))
  const knownFacts = new Set(codex.facts.map((f) => f.id))
  return {
    entities: u.entities.filter((e) => (e.canon === 'secreto' || e.canon === 'desconhecido') && !known.has(e.id)).sort((a, b) => a.name.localeCompare(b.name, 'pt')),
    facts: u.facts.filter((f) => f.canon === 'secreto' && !knownFacts.has(f.id)),
    partial: codex.entries.filter((e) => e.depth !== 'completo'),
  }
}

/** Revela agora, na sessão em andamento (ou sem sessão): uma ficha até a profundidade pedida, ou um fato. */
export function revealNow(u: Universe, groupId: string, sessionId: string | null, target: 'entidade' | 'fato', targetId: string, depth: Revelation['depth'] = 'resumo'): Universe {
  return insert(u, 'revelations', { ...draftRevelation(groupId, target, targetId, sessionId), depth: target === 'entidade' ? depth : 'completo' })[0]
}

/**
 * As cartas à mão na sessão: quem o mestre pôs nela e o grupo ainda não conhece por inteiro, na ordem do preparo, e depois
 * quem o grupo só conhece de nome. Um segredo que não está na sessão nunca vira carta (ele fica na lista de segredos).
 */
export function revealDeck(u: Universe, groupId: string, cast: string[]): { entity: Entity; depth: Revelation['depth'] | null }[] {
  const codex = codexFor(u, groupId)
  const depthOf = new Map(codex.entries.map((e) => [e.entity.id, e.depth]))
  const ours = [...new Set(cast)].flatMap((id) => {
    const entity = byId(u, 'entities', id)
    return entity && depthOf.get(id) !== 'completo' ? [{ entity, depth: depthOf.get(id) ?? null }] : []
  })
  return [...ours, ...codex.entries.filter((e) => e.depth === 'nome' && !cast.includes(e.entity.id)).map(({ entity, depth }) => ({ entity, depth }))]
}

const RANK: Record<Revelation['depth'], number> = { nome: 0, resumo: 1, completo: 2 }
const targetRevs = (u: Universe, groupId: string, target: Revelation['target'], targetId: string) => u.revelations.filter((r) => r.groupId === groupId && r.target === target && r.targetId === targetId)

/** Quanto o grupo sabe de uma ficha (ou nada). */
export function depthKnown(u: Universe, groupId: string, entityId: string): Revelation['depth'] | null {
  return targetRevs(u, groupId, 'entidade', entityId).reduce<Revelation['depth'] | null>((top, r) => (top === null || RANK[r.depth] > RANK[top] ? r.depth : top), null)
}

/**
 * Acerta quanto o grupo sabe de uma ficha. Para mais: numa sessão, é uma descoberta dela (o que se sabia antes continua
 * na sessão antiga); fora de sessão, muda a que já existe. Para menos: tira só o que passava disso.
 */
export function setKnown(u: Universe, groupId: string, sessionId: string | null, entityId: string, depth: Revelation['depth']): Universe {
  const revs = targetRevs(u, groupId, 'entidade', entityId)
  const now = depthKnown(u, groupId, entityId)
  if (now === depth) return u
  if (now === null || (RANK[depth] > RANK[now] && sessionId)) return revealNow(u, groupId, sessionId, 'entidade', entityId, depth)
  if (RANK[depth] > RANK[now]) return patch(u, 'revelations', revs.find((r) => r.depth === now)!.id, { depth })
  const over = revs.filter((r) => RANK[r.depth] > RANK[depth])
  // Uma delas fica, com o tanto pedido, se nenhuma das antigas já dizia exatamente isso.
  const stays = revs.some((r) => r.depth === depth) ? null : over[0]!
  const cut = over.filter((r) => r !== stays).reduce((acc, r) => remove(acc, 'revelations', r.id), u)
  return stays ? patch(cut, 'revelations', stays.id, { depth }) : cut
}

/** As ligações já reveladas que citam uma ficha. */
export const knownRelations = (u: Universe, groupId: string, entityId: string): Relation[] => {
  const ids = new Set(u.revelations.filter((r) => r.groupId === groupId && r.target === 'relacao').map((r) => r.targetId))
  return u.relations.filter((r) => ids.has(r.id) && (r.fromId === entityId || r.toId === entityId))
}

/** Esconde de novo: o grupo deixa de saber disso, em qualquer sessão. Uma ficha leva junto as ligações, que diriam o nome dela. */
export function hideKnown(u: Universe, groupId: string, target: Revelation['target'], targetId: string): Universe {
  const links = target === 'entidade' ? knownRelations(u, groupId, targetId).flatMap((r) => targetRevs(u, groupId, 'relacao', r.id)) : []
  return [...targetRevs(u, groupId, target, targetId), ...links].reduce((acc, r) => remove(acc, 'revelations', r.id), u)
}

/**
 * Desfaz só o que mudou nas revelações entre `before` e `after`, no universo de agora: com o link ligado, os jogadores
 * podem ter mandado rolagens e fichas nesse meio-tempo, e elas ficam.
 */
export function undoReveals(current: Universe, before: Universe, after: Universe): Universe {
  const old = new Map(before.revelations.map((r) => [r.id, r]))
  const made = new Map(after.revelations.map((r) => [r.id, r]))
  const changed = new Set([...old.keys(), ...made.keys()].filter((id) => old.get(id) !== made.get(id)))
  return {
    ...current,
    revelations: [...current.revelations.filter((r) => !changed.has(r.id)), ...before.revelations.filter((r) => changed.has(r.id))],
    updatedAt: new Date().toISOString(),
  }
}

export interface KnownEntity {
  entity: Entity
  depth: Revelation['depth']
  /** As ligações reveladas de que ela faz parte. */
  relations: Relation[]
}
export interface KnownGroup {
  /** O número da sessão, ou null para o que foi revelado fora de sessão. */
  session: number | null
  entities: KnownEntity[]
  /** Fatos, eventos, pistas, mapas… e as ligações de quem o grupo ainda não conhece. */
  others: Revelation[]
}

/**
 * O que o grupo sabe, por sessão (a da descoberta mais nova de cada coisa), da mais nova para a mais antiga. O que foi revelado
 * fora de sessão vem no fim, ou no alto se for o mais recente de tudo. Cada ficha aparece uma vez, com as ligações dela dentro.
 */
export function knownBySession(u: Universe, groupId: string): KnownGroup[] {
  const latest = new Map<string, { rev: Revelation; session: number | null }>()
  for (const r of u.revelations) {
    if (r.groupId !== groupId) continue
    const session = (r.sessionId ? byId(u, 'sessions', r.sessionId)?.number : undefined) ?? null
    const key = `${r.target}:${r.targetId}`
    const before = latest.get(key)
    if (!before || (session ?? -Infinity) > (before.session ?? -Infinity)) latest.set(key, { rev: r, session })
  }
  const all = [...latest.values()]
  const known = new Set(all.filter((x) => x.rev.target === 'entidade' && byId(u, 'entities', x.rev.targetId)).map((x) => x.rev.targetId))
  const relations = all.flatMap((x) => (x.rev.target === 'relacao' ? (byId(u, 'relations', x.rev.targetId) ?? []) : []))
  const groups = new Map<number | null, KnownGroup>()
  for (const { rev, session } of all) {
    const g = groups.get(session) ?? { session, entities: [], others: [] }
    const entity = rev.target === 'entidade' ? byId(u, 'entities', rev.targetId) : undefined
    if (entity) g.entities.push({ entity, depth: depthKnown(u, groupId, entity.id)!, relations: relations.filter((r) => r.fromId === entity.id || r.toId === entity.id) })
    else {
      const rel = rev.target === 'relacao' ? relations.find((r) => r.id === rev.targetId) : undefined
      if (rel && (known.has(rel.fromId) || known.has(rel.toId))) continue
      g.others.push(rev)
    }
    groups.set(session, g)
  }
  for (const g of groups.values()) g.entities.sort((a, b) => a.entity.name.localeCompare(b.entity.name, 'pt'))
  const last = (inSession: boolean) => all.reduce((max, x) => ((x.session !== null) === inSession && x.rev.createdAt > max ? x.rev.createdAt : max), '')
  const outside = last(false) > last(true) ? Infinity : -Infinity
  return [...groups.values()].sort((a, b) => (b.session ?? outside) - (a.session ?? outside))
}
