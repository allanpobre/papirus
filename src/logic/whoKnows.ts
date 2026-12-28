import type { Canon, Entity, Fact, Knowledge, KnowledgeState, Scene, Universe } from '../model/schema'
import { bookScenes, entityName, inBook, manuscriptOrder } from '../model/universe'
import { factSentence } from './codex'
import { sceneIndex } from './knowledge'
import { bookTitle, sceneNumbers } from './looseEnds'
import { fold } from './text'

/*
 * "Quem sabe o quê": o que se diz de cada segredo num ponto da história. Quem sabe já, quem fica sabendo depois e quando
 * o leitor descobre, tudo em frases. O ponto é o fim de uma cena; sem cena, o fim do livro escolhido (ou de tudo).
 */

/** Uma pessoa e o que se passa com ela em relação ao segredo; sem cena, é desde sempre. */
export interface Knower {
  entity: Entity
  state: KnowledgeState
  scene: Scene | null
}

export interface SecretView {
  fact: Fact
  /** Como cada um está neste ponto. */
  now: Knower[]
  /** A próxima mudança de cada um, depois deste ponto. */
  later: Knower[]
  /** A cena em que o leitor fica sabendo; `null` se nenhuma conta. */
  scene: Scene | null
  /** O leitor já sabe neste ponto. */
  readerKnows: boolean
}

/** Um segredo visto de um ponto: todos de uma vez, para a lista não refazer a conta em cada cartão. */
export function secretsAt(u: Universe, sceneId: string | null, bookId: string | null = null): SecretView[] {
  const index = sceneIndex(u)
  const scenes = manuscriptOrder(u)
  const limitOf = (): number => {
    if (sceneId) return index.get(sceneId) ?? Infinity
    if (!bookId) return Infinity
    const last = bookScenes(u, bookId).at(-1)
    if (last) return index.get(last.id)!
    // Um livro ainda sem cenas: vale o que veio nos livros de antes dele, e não o que só vem depois.
    const before = new Set(u.stories.slice(0, u.stories.findIndex((s) => inBook(bookId, s.id))).map((s) => s.id))
    return scenes.findLastIndex((s) => !!s.storyId && before.has(s.storyId))
  }
  const limit = limitOf()
  const people = new Map(u.entities.map((e) => [e.id, e]))
  // Uma cena apagada não tem lugar: conta como "desde sempre", igual à ficha.
  const at = (id: string | null) => (id === null ? -1 : (index.get(id) ?? -1))
  const byFact = new Map<string, Knowledge[]>()
  for (const k of u.knowledge) byFact.set(k.factId, [...(byFact.get(k.factId) ?? []), k])

  return u.facts
    .map((fact) => {
      const now = new Map<string, Knowledge>()
      const later = new Map<string, Knowledge>()
      for (const k of byFact.get(fact.id) ?? []) {
        if (at(k.sinceSceneId) <= limit) {
          const prev = now.get(k.holderId)
          if (!prev || at(k.sinceSceneId) >= at(prev.sinceSceneId)) now.set(k.holderId, k)
        } else {
          const next = later.get(k.holderId)
          if (!next || at(k.sinceSceneId) < at(next.sinceSceneId)) later.set(k.holderId, k)
        }
      }
      const knower = (k: Knowledge): Knower[] => {
        const entity = people.get(k.holderId)
        return entity ? [{ entity, state: k.state, scene: scenes[at(k.sinceSceneId)] ?? null }] : []
      }
      const scene = scenes[at(fact.sourceSceneId)] ?? null
      return { fact, now: [...now.values()].flatMap(knower), later: [...later.values()].flatMap(knower), scene, readerKnows: !!scene && index.get(scene.id)! <= limit }
    })
    // Na ordem em que o leitor descobre; o que não vem de cena nenhuma, no fim.
    .sort((a, b) => {
      const [x, y] = [a, b].map((s) => (s.scene ? index.get(s.scene.id)! : Infinity))
      return x === y ? 0 : x - y
    })
}

const NOW: Record<KnowledgeState, [one: string, many: string]> = {
  sabe: ['sabe', 'sabem'],
  suspeita: ['suspeita', 'suspeitam'],
  acredita: ['acredita', 'acreditam'],
  esqueceu: ['já não lembra', 'já não lembram'],
}
const LATER: Record<KnowledgeState, [one: string, many: string]> = {
  sabe: ['fica sabendo', 'ficam sabendo'],
  suspeita: ['começa a suspeitar', 'começam a suspeitar'],
  acredita: ['passa a acreditar', 'passam a acreditar'],
  esqueceu: ['esquece', 'esquecem'],
}
const ORDER = Object.keys(NOW) as KnowledgeState[]

/** "Dorothy, Totó e mais 3": até três nomes por extenso. */
export function someNames(names: string[]): string {
  if (names.length <= 3) return names.length > 1 ? `${names.slice(0, -1).join(', ')} e ${names.at(-1)}` : (names[0] ?? '')
  return `${names.slice(0, 2).join(', ')} e mais ${names.length - 2}`
}

/** Diz uma cena pelo número, com o livro só quando não é o que se está vendo (a contagem recomeça em cada livro). */
export type SayScene = (s: Scene) => string
export function sceneSayer(u: Universe, hereStoryId: string | null | undefined): SayScene {
  const numbers = sceneNumbers(u)
  return (s) => `cena ${numbers.get(s.id)}${s.storyId === (hereStoryId ?? null) ? '' : s.storyId ? ` de “${bookTitle(u, s)}”` : ' das que estão sem livro'}`
}

/** Quem sabe agora e quem fica sabendo depois, uma frase para cada grupo. */
export function knowerLines(view: Pick<SecretView, 'now' | 'later'>, say: SayScene): string[] {
  const lines: string[] = []
  for (const state of ORDER) {
    const who = view.now.filter((k) => k.state === state)
    if (!who.length) continue
    const together = who.every((k) => k.scene?.id === who[0].scene?.id)
    const since = !together || state === 'esqueceu' ? '' : who[0].scene ? ` desde a ${say(who[0].scene)}` : ' desde sempre'
    lines.push(`${someNames(who.map((k) => k.entity.name || 'Sem nome'))} ${NOW[state][who.length > 1 ? 1 : 0]}${since}.`)
  }
  for (const state of ORDER) {
    const groups = new Map<string, Knower[]>()
    for (const k of view.later) if (k.state === state && k.scene) groups.set(k.scene.id, [...(groups.get(k.scene.id) ?? []), k])
    for (const who of groups.values()) lines.push(`${someNames(who.map((k) => k.entity.name || 'Sem nome'))} ${LATER[state][who.length > 1 ? 1 : 0]} na ${say(who[0].scene!)}.`)
  }
  return lines
}

/** O leitor é mais um que sabe ou não sabe. `withOthers`: a frase vem depois da de quem sabe, e não repete a cena. */
export function readerLine({ scene, readerKnows, now }: Pick<SecretView, 'scene' | 'readerKnows' | 'now'>, say: SayScene, withOthers = false): string {
  if (!scene) return 'O leitor ainda não descobre em cena nenhuma.'
  if (withOthers && readerKnows && now.length > 0 && now.every((k) => k.scene?.id === scene.id)) return 'O leitor soube na mesma cena.'
  return readerKnows ? `O leitor sabe desde a ${say(scene)}.` : `O leitor só descobre na ${say(scene)}.`
}

/** O que há de diferente em cada um; uma verdade comum não precisa de aviso. */
export const TRUTH: Record<Canon, string> = {
  estabelecido: '',
  secreto: 'É segredo.',
  rumor: 'É boato.',
  lenda: 'É lenda.',
  disputado: 'As fontes discordam.',
  falso: 'É mentira.',
  desconhecido: 'Você ainda não decidiu se é verdade.',
}

/** O segredo combina com o que se digitou: a frase, o trecho, a nota ou o nome de quem sabe. */
export function secretMatches(u: Universe, view: SecretView, query: string): boolean {
  const q = fold(query.trim())
  if (!q) return true
  const { fact } = view
  const who = [...view.now, ...view.later].map((k) => k.entity.name)
  return fold([factSentence(u, fact), fact.quote, fact.note, entityName(u, fact.speakerId), ...who].join(' ')).includes(q)
}

/** Quem aparece para escolher: quem já tem algo marcado (os que mais têm primeiro); ao digitar, qualquer ficha. */
export function peopleToAsk(u: Universe, query: string, max = 8): Entity[] {
  const count = new Map<string, number>()
  for (const k of u.knowledge) count.set(k.holderId, (count.get(k.holderId) ?? 0) + 1)
  const q = fold(query.trim())
  const rank = (e: Entity) => (count.get(e.id) ?? 0) * 2 + (e.kind === 'personagem' ? 1 : 0)
  return u.entities
    .filter((e) => (q ? [e.name, ...e.aliases].some((n) => fold(n).includes(q)) : count.has(e.id)))
    .sort((a, b) => rank(b) - rank(a) || a.name.localeCompare(b.name, 'pt'))
    .slice(0, max)
}

/** Os fatos sobre a mesma coisa que dizem coisas diferentes. */
export function divergences(u: Universe): Fact[][] {
  const map = new Map<string, Fact[]>()
  for (const f of u.facts) {
    if (!f.subjectId || !f.predicate.trim()) continue
    const k = `${f.subjectId}|${fold(f.predicate.trim())}`
    map.set(k, [...(map.get(k) ?? []), f])
  }
  return [...map.values()].filter((fs) => new Set(fs.map((f) => f.objectId ?? fold(f.value.trim()))).size > 1)
}
