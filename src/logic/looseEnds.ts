import type { Scene, Seed, Universe } from '../model/schema'
import { manuscriptOrder, sceneTitle } from '../model/universe'

/*
 * Pontas soltas: o que ficou no ar na história (no arquivo, `seeds`; antes trama, semente, mistério ou promessa).
 * Solta enquanto está `aberta` ou `parcial`; `resolvida` é amarrada; `abandonada`, deixada em aberto de propósito.
 * Uma ponta solta com `payoffSceneId` tem volta marcada: a pessoa disse em que cena ela retorna.
 */

export const isLoose = (s: Seed): boolean => s.status === 'aberta' || s.status === 'parcial'

/** O estado de uma ponta que volta a ficar solta: com pistas já escritas, ou sem nada ainda. */
export const looseStatus = (s: Pick<Seed, 'clues'>): Seed['status'] => (s.clues.length ? 'parcial' : 'aberta')

/** O número de cada cena dentro do livro dela (1, 2, 3…), como na lista das Cenas. */
export function sceneNumbers(universe: Universe): Map<string, number> {
  const count = new Map<string | null, number>()
  const out = new Map<string, number>()
  for (const s of manuscriptOrder(universe)) {
    const n = (count.get(s.storyId) ?? 0) + 1
    count.set(s.storyId, n)
    out.set(s.id, n)
  }
  return out
}

export interface EndStep {
  key: string
  kind: 'comeca' | 'pista' | 'volta' | 'amarra'
  scene: Scene | null
  /** O que aparece ali (só nas pistas). */
  text: string
}

/** O caminho de uma ponta pelo livro, na ordem de leitura; o que ainda não tem cena fica no fim. */
export function endPath(universe: Universe, s: Seed): EndStep[] {
  const order = new Map(manuscriptOrder(universe).map((x, i) => [x.id, { scene: x, i }]))
  const at = (id: string | null) => (id ? order.get(id)?.scene ?? null : null)
  const steps: EndStep[] = []
  const start = at(s.setupSceneId)
  if (start) steps.push({ key: 'comeca', kind: 'comeca', scene: start, text: '' })
  for (const c of s.clues) steps.push({ key: c.id, kind: 'pista', scene: at(c.sceneId), text: c.text })
  const end = at(s.payoffSceneId)
  if (end) steps.push({ key: 'fim', kind: s.status === 'resolvida' ? 'amarra' : 'volta', scene: end, text: '' })
  const place = (x: EndStep) => (x.scene ? order.get(x.scene.id)!.i : Infinity)
  // O `sort` guarda a ordem de quem empata: na mesma cena, começa, pista e amarra.
  return steps.sort((a, b) => (place(a) === place(b) ? 0 : place(a) - place(b)))
}

/** O livro de uma cena, para dizer junto do número quando a ponta passa por mais de um (a contagem recomeça em cada livro). */
export const bookTitle = (universe: Universe, scene: Scene): string => (scene.storyId && universe.stories.find((x) => x.id === scene.storyId)?.title) || 'sem livro'
export const crossesBooks = (steps: EndStep[]): boolean => new Set(steps.flatMap((x) => (x.scene ? [x.scene.storyId] : []))).size > 1

/** Uma linha sobre a ponta: desde quando está solta, onde volta ou onde foi amarrada. */
export function endSummary(universe: Universe, s: Seed, numbers = sceneNumbers(universe)): string {
  const path = endPath(universe, s)
  const many = crossesBooks(path)
  const say = (scene: Scene) => `cena ${numbers.get(scene.id)}${many ? ` de “${bookTitle(universe, scene)}”` : ''}`
  const end = path.find((x) => x.kind === 'volta' || x.kind === 'amarra')?.scene
  const payoff = end && say(end)
  if (s.status === 'resolvida') return payoff ? `Amarrada na ${payoff}` : 'Amarrada'
  if (s.status === 'abandonada') return 'Deixada em aberto'
  const first = path.find((x) => x.kind !== 'volta')?.scene
  const since = first ? `Solta desde a ${say(first)}` : payoff ? 'Solta' : 'Ainda não está em cena nenhuma'
  return payoff ? `${since}, volta na ${payoff}` : since
}

/** As cenas onde uma ponta pode voltar: as que vêm depois do último ponto dela, no mesmo livro. Sem começo, todas. */
export function scenesAhead(universe: Universe, s: Seed): Scene[] {
  const order = manuscriptOrder(universe)
  const last = endPath(universe, s).filter((x) => x.scene && x.kind !== 'volta' && x.kind !== 'amarra').at(-1)?.scene
  if (!last) return order
  return order.slice(order.findIndex((x) => x.id === last.id) + 1).filter((x) => x.storyId === last.storyId)
}

/** As cenas numa lista de escolher, com o número (e o livro, quando há mais de um). */
export function sceneOptions(universe: Universe, scenes: Scene[] = manuscriptOrder(universe), numbers = sceneNumbers(universe)): { value: string; label: string }[] {
  const title = new Map(universe.stories.map((x) => [x.id, x.title]))
  const many = new Set(scenes.map((x) => x.storyId)).size > 1
  return scenes.map((x) => ({ value: x.id, label: `${numbers.get(x.id)}. ${sceneTitle(x)}${many ? ` (${(x.storyId && title.get(x.storyId)) || 'sem livro'})` : ''}` }))
}
