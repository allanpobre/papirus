import type { Entity, Scene, Universe } from '../model/schema'
import { manuscriptOrder } from '../model/universe'
import { findCandidates, type Candidate } from './detection'
import { suggestKind, type KindGuess } from './kindGuess'
import { similarNames } from './similarNames'

/*
 * Organizar › Nomes: o que o texto cita e não tem ficha, e as fichas com nomes quase iguais. Só aponta: nada é criado
 * nem juntado sem o toque da pessoa, e tudo se pode dispensar para sempre.
 */

/** Um nome que aparece nas cenas e não é de nenhuma ficha, com o trecho de onde veio e o tipo que o texto sugere. */
export interface TextName extends Candidate {
  sceneId: string
  /** O texto da primeira cena em que aparece (para mostrar o trecho). */
  source: string
  /** Trechos de até 8 cenas, de onde sai o tipo sugerido. */
  sources: string[]
  guess: KindGuess
  /** Palavra solta que o livro também escreve com minúscula quase tanto quanto com maiúscula ("Então", "Depois"): quase sempre começo de frase, não nome. */
  common?: boolean
}

/** Junta os nomes achados em várias cenas (o mesmo nome em duas cenas é um só, com as contagens somadas). */
export function mergeCandidates(scenes: Scene[], u: Universe): TextName[] {
  const merged = new Map<string, Candidate & { sceneId: string; source: string; sources: string[] }>()
  for (const s of scenes) {
    for (const c of findCandidates(s.text, u.entities, u.settings.ignoredNames)) {
      const prev = merged.get(c.text)
      if (prev) {
        prev.count += c.count
        if (prev.sources.length < 8) prev.sources.push(s.text)
      } else merged.set(c.text, { ...c, sceneId: s.id, source: s.text, sources: [s.text] })
    }
  }
  return [...merged.values()].map((c) => ({ ...c, guess: suggestKind(c.text, c.sources) })).sort((a, b) => b.count - a.count)
}

/** Quantas vezes cada palavra aparece com inicial minúscula nas cenas (a chave é a palavra em minúsculas). */
function lowercaseCounts(scenes: Scene[]): Map<string, number> {
  const out = new Map<string, number>()
  for (const s of scenes) {
    for (const m of s.text.matchAll(/(?<![\p{L}\p{N}])\p{Ll}[\p{L}\p{N}'’-]*/gu)) out.set(m[0], (out.get(m[0]) ?? 0) + 1)
  }
  return out
}

/** Marca as palavras soltas que o livro também usa com minúscula pelo menos metade das vezes. Nome composto ("Bruxa Má") nunca é comum. */
export function markCommon(names: TextName[], scenes: Scene[]): TextName[] {
  const lower = lowercaseCounts(scenes)
  return names.map((n) => (!n.text.includes(' ') && (lower.get(n.text.toLocaleLowerCase('pt-BR')) ?? 0) * 2 >= n.count ? { ...n, common: true } : n))
}

// Ler o livro todo custa: guarda a última conta enquanto cenas, fichas e ignorados são os mesmos.
let cache: { scenes: Universe['scenes']; stories: Universe['stories']; entities: Universe['entities']; ignored: string[]; value: TextName[] } | null = null

/**
 * Os nomes das cenas (de todos os livros) que não têm ficha e que a pessoa ainda não mandou ignorar, os mais citados
 * primeiro. As palavras comuns ("Então") vêm marcadas com `common`: a tela as esconde, mas dá para mostrar.
 */
export function textNames(u: Universe): TextName[] {
  const ignored = u.settings.ignoredNames
  if (cache && cache.scenes === u.scenes && cache.stories === u.stories && cache.entities === u.entities && cache.ignored === ignored) return cache.value
  const scenes = manuscriptOrder(u)
  const value = markCommon(mergeCandidates(scenes, u), scenes)
  cache = { scenes: u.scenes, stories: u.stories, entities: u.entities, ignored, value }
  return value
}

/**
 * De quem este nome parece ser um pedaço: "Leão", com a ficha "Leão Covarde". Só quando uma única ficha tem essas palavras
 * no nome ("Bruxa", com duas bruxas, não diz qual): aí a tela oferece "É o mesmo que…" num toque.
 */
export function likelyOwner(u: Universe, text: string): Entity | null {
  const words = ` ${text.trim().toLocaleLowerCase('pt-BR')} `
  const found = u.entities.filter((e) => ` ${e.name.trim().toLocaleLowerCase('pt-BR')} `.includes(words))
  return found.length === 1 ? found[0] : null
}

/** A chave de um par "São diferentes" (em `settings.tidyDismissed`): os dois ids em ordem, para valer nos dois sentidos. */
export const parKey = (a: string, b: string) => `par:${[a, b].sort().join('|')}`

export interface SimilarPair {
  a: Entity
  b: Entity
}

/**
 * Pares de fichas do mesmo tipo com nomes quase iguais ("Waterbloom" e "Waterloom"). Fica de fora quem já é apelido
 * da outra e os pares que a pessoa dispensou ("São diferentes"). Os de nome mais longo primeiro.
 */
export function similarPairs(u: Universe, { dismissed = true }: { dismissed?: boolean } = {}): SimilarPair[] {
  const off = new Set(u.settings.tidyDismissed ?? [])
  const byKind = new Map<string, Entity[]>()
  for (const e of u.entities) byKind.set(e.kind, [...(byKind.get(e.kind) ?? []), e])
  const pairs: SimilarPair[] = []
  const has = (e: Entity, name: string) => [e.name, ...e.aliases].some((n) => n.trim().toLocaleLowerCase('pt-BR') === name.trim().toLocaleLowerCase('pt-BR'))
  for (const group of byKind.values()) {
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i]
        const b = group[j]
        // Barato primeiro: nomes de tamanho muito diferente nunca são parecidos.
        if (Math.abs(a.name.length - b.name.length) > 2) continue
        if (!similarNames(a.name, b.name) || has(a, b.name) || has(b, a.name)) continue
        if (dismissed && off.has(parKey(a.id, b.id))) continue
        pairs.push({ a, b })
      }
    }
  }
  return pairs.sort((x, y) => Math.max(y.a.name.length, y.b.name.length) - Math.max(x.a.name.length, x.b.name.length) || x.a.name.localeCompare(y.a.name, 'pt-BR'))
}
