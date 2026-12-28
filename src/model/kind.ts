import type { Universe } from './schema'
import type { View } from '../state/workspace'

/**
 * Os setores do Papirus: um universo é de escrita (livro, contos) ou uma campanha de RPG.
 * O tipo decide em que setor ele aparece, em que tela abre e o que o menu mostra.
 */
export type UniverseKind = 'escrita' | 'campanha'
/** O jeito do Mundo neste universo: Simples mostra o essencial; Completo, tudo. Só esconde, nunca apaga. */
export type WorldLevel = 'simples' | 'completo'

export function universeKind(u: Universe): UniverseKind {
  if (u.settings.kind) return u.settings.kind
  // Universos de antes dos setores: mesa montada e nada escrito nas cenas é campanha.
  return u.groups.length > 0 && u.scenes.every((s) => !s.text.trim()) ? 'campanha' : 'escrita'
}

/** O que uma campanha esconde do menu: a parte de escrever o livro. (A Oficina fica: tem guias para mestres.) */
export const CAMPAIGN_HIDDEN: View[] = ['escrever', 'organizar', 'livro', 'conhecimento']

/** O que o nível Simples esconde a mais do menu: as pontas soltas e quem sabe o quê, até haver algo anotado (`inUse`; a História fica, com a Visão e as Cenas), e o modo Organizar. */
export const SIMPLE_HIDDEN: View[] = ['tramas', 'conhecimento', 'arrumar', 'completar', 'nomes', 'trazer']

/** As partes do modo Organizar. No Simples elas só aparecem quando há muita ficha só com o nome (`organize` em `hiddenViewsFor`). */
export const ORGANIZE_VIEWS: View[] = ['arrumar', 'completar', 'nomes', 'trazer']

/** No Simples, as partes da História que já têm algo anotado: elas chegam com o uso. */
const inUse = (u: Universe, v: View): boolean => (v === 'tramas' && u.seeds.length > 0) || (v === 'conhecimento' && u.facts.length > 0)

/** Simples ou Completo (o padrão é Completo: quem já usa não vê nada mudar). */
export const worldLevel = (u: Universe): WorldLevel => (u.settings.worldLevel === 'simples' ? 'simples' : 'completo')


/**
 * Áreas escondidas do menu neste universo: o que a pessoa escolheu para esse tipo, ou o
 * padrão dele. Num universo de escrita, a mesa só aparece se já tiver uma.
 */
export function hiddenViewsFor(u: Universe, menus: Partial<Record<UniverseKind, View[]>>, legacy: View[] = [], { organize = false }: { organize?: boolean } = {}): View[] {
  const base = storyInMenu(menuHidden(u, menus, legacy))
  if (worldLevel(u) !== 'simples') return base
  // Sem a Escrita (numa campanha), a História é só das pistas: no Simples ela sai inteira.
  const writing = writes(base)
  if (!writing) base.push('historia')
  // Quem trouxe um mundo com muitas fichas só com o nome precisa do Organizar, mesmo no Simples.
  return [...new Set([...base, ...SIMPLE_HIDDEN.filter((v) => !(organize && ORGANIZE_VIEWS.includes(v)) && !(writing && inUse(u, v)))])]
}

const writes = (hidden: View[]) => !hidden.includes('escrever') || !hidden.includes('livro')

/**
 * A História e as pistas andam juntas: escondida uma, a outra também sai (o Início não sugere pistas). Menus guardados
 * antes de a Estrutura morar na História só tinham "tramas": numa campanha isso continua escondendo a História; em quem
 * escreve ela volta, porque agora é o caminho das Cenas (que nunca ficam sem porta).
 */
function storyInMenu(hidden: View[]): View[] {
  const writing = writes(hidden)
  const story = hidden.includes('historia') || (!writing && hidden.includes('tramas'))
  const rest = hidden.filter((v) => v !== 'historia' && v !== 'tramas' && !(v === 'organizar' && writing))
  return story ? [...rest, 'historia', 'tramas'] : rest
}

/**
 * O que guardar quando a pessoa mexe na lista de áreas dos Ajustes: só as escolhas dela. O que está escondido agora por
 * outro motivo (o Simples, as partes que esperam o uso) não entra, senão continuaria escondido depois.
 */
export function menuToSave(u: Universe, menus: Partial<Record<UniverseKind, View[]>>, legacy: View[], views: View[], hiddenNow: View[]): View[] {
  const own = storyInMenu(menuHidden(u, menus, legacy))
  const kept = views.filter((v) => own.includes(v) || !hiddenNow.includes(v))
  return kept.includes('historia') ? kept : kept.filter((v) => v !== 'tramas')
}

function menuHidden(u: Universe, menus: Partial<Record<UniverseKind, View[]>>, legacy: View[]): View[] {
  const kind = universeKind(u)
  const saved = menus[kind]
  if (saved) return saved
  if (kind === 'campanha') return CAMPAIGN_HIDDEN
  // O "Só RPG" de antes (que tirava o Livro) não vale para quem escreve.
  const base = legacy.includes('livro') ? [] : legacy.filter((v) => v !== 'rpg')
  return u.groups.length > 0 ? base : [...base, 'rpg']
}

/** A tela em que o universo abre pela primeira vez. */
export const firstView = (u: Universe): View => (universeKind(u) === 'campanha' ? 'rpg' : 'inicio')
