import { Dices, Earth, ListChecks, NotebookPen, type LucideIcon } from 'lucide-react'
import type { View } from '../state/workspace'

/*
 * Os modos do app (dezembro de 2026): Escrita, Mundo, Mesa e Organizar (as partes de arrumar o mundo: o que falta
 * e completar as fichas em rascunho, uma por vez). Cada modo mostra no menu só as
 * partes dele, e o modo segue a tela: abrir uma ficha pelo texto passa para o Mundo, e o "voltar"
 * traz de volta. É o único menu: o de antes, sem os modos, saiu na fase 5 do plano 08.
 */

export type Modo = 'escrita' | 'mundo' | 'mesa' | 'organizar'

export const MODOS: { id: Modo; label: string; icon: LucideIcon; hint: string }[] = [
  { id: 'escrita', label: 'Escrita', icon: NotebookPen, hint: 'Escrever, a história e publicar' },
  { id: 'mundo', label: 'Mundo', icon: Earth, hint: 'Fichas, ligações, mapas e o tempo' },
  { id: 'mesa', label: 'Mesa', icon: Dices, hint: 'Jogar RPG com o grupo' },
  { id: 'organizar', label: 'Organizar', icon: ListChecks, hint: 'Arrumar o mundo: o que falta e completar as fichas' },
]

/** As áreas de cada modo, na ordem da barra (a Mesa mostra as partes dela no lugar). */
export const MODE_VIEWS: Record<Modo, View[]> = {
  escrita: ['inicio', 'escrever', 'historia', 'livro'],
  // "mundo" é o Início da seção (só no celular; o computador tem as partes no menu do lado).
  mundo: ['mundo', 'fichas', 'relacoes', 'atlas', 'timeline'],
  mesa: ['rpg'],
  // "arrumar", "completar", "nomes" e "trazer" (e não "organizar", que já são as Cenas da História).
  organizar: ['arrumar', 'completar', 'nomes', 'trazer'],
}

/** Onde cada modo abre. */
const MODE_HOME: Record<Modo, View> = { escrita: 'escrever', mundo: 'fichas', mesa: 'rpg', organizar: 'arrumar' }

const OF: Partial<Record<View, Modo>> = {
  escrever: 'escrita',
  organizar: 'escrita',
  livro: 'escrita',
  historia: 'escrita',
  tramas: 'escrita',
  conhecimento: 'escrita',
  mundo: 'mundo',
  fichas: 'mundo',
  relacoes: 'mundo',
  atlas: 'mundo',
  wiki: 'mundo',
  rpg: 'mesa',
  arrumar: 'organizar',
  completar: 'organizar',
  nomes: 'organizar',
  trazer: 'organizar',
}

/**
 * O modo de uma tela. As que servem a todos (Início, Ideias, Guia, Ajustes…) ficam no modo de antes;
 * a Linha do tempo é da História (Escrita) e do Mundo, e fica no que estava (vinda da Mesa, vai para o Mundo).
 */
export function modeOf(view: View, before: Modo, writing = true): Modo {
  // A Linha do tempo mora no Mundo (plano 08, D3): de qualquer modo, abri-la leva ao Mundo.
  if (view === 'timeline') return 'mundo'
  const m = OF[view] ?? before
  // Sem a Escrita (numa campanha), a História mora no Mundo; o Início e o resto ficam no modo de antes.
  if (m === 'escrita' && !writing) return view === 'historia' || view === 'tramas' ? 'mundo' : before
  return m
}

/**
 * A Escrita só aparece com algo de escrever à vista (Escrever ou Publicar). Numa campanha (que esconde os dois),
 * os modos são só Mundo e Mesa; a História continua no Menu. Mostrar o Escrever em Ajustes traz a Escrita de volta.
 */
export const hasWriting = (hidden: View[]) => !hidden.includes('escrever') || !hidden.includes('livro')

/** Para onde vai quem estava no modo que sumiu: a Escrita; sem ela (campanha), a Mesa (ou o Mundo, sem Mesa). */
const otherModo = (hidden: View[]): Modo => (hasWriting(hidden) ? 'escrita' : hidden.includes('rpg') ? 'mundo' : 'mesa')

/** O modo guardado, se ainda cabe: sem a Escrita, vai para a Mesa (ou o Mundo, sem Mesa); sem as partes de Organizar (Simples), sai dele. */
export function fitModo(m: Modo, hidden: View[]): Modo {
  if (m === 'escrita') return hasWriting(hidden) ? m : otherModo(hidden)
  if (m === 'organizar') return MODE_VIEWS.organizar.some((v) => !hidden.includes(v)) ? m : otherModo(hidden)
  return m
}

/** Lê o modo guardado sem quebrar (valor de outra versão vira nada). */
export const cleanModo = (v: unknown): Modo | null => (v === 'escrita' || v === 'mundo' || v === 'mesa' || v === 'organizar' ? v : null)

/** O modo de quem nunca escolheu: a campanha começa na Mesa; o resto, na Escrita. */
export const firstModo = (campaign: boolean): Modo => (campaign ? 'mesa' : 'escrita')

/** O modo dono de uma tela; nada para as que servem a todos (Início, Ideias, Guia, Ajustes…). */
export const modeOwner = (view: View): Modo | undefined => (view === 'timeline' ? 'mundo' : OF[view])

/** As áreas visíveis de um modo (a aberta sempre aparece, mesmo escondida). */
export function modeViews(m: Modo, hidden: View[], open?: View): View[] {
  // Numa campanha (sem a Escrita), a História passa para o Mundo e leva a Linha do tempo com ela.
  const views = m === 'mundo' && !hasWriting(hidden) ? MODE_VIEWS.mundo.map((v) => (v === 'timeline' ? 'historia' : v)) : MODE_VIEWS[m]
  return views.filter((v) => v === open || !hidden.includes(v))
}

/** Os modos que aparecem: os que têm alguma área visível além do Início (o aberto, sempre). */
export function modesShown(hidden: View[], current: Modo): Modo[] {
  return MODOS.map((m) => m.id).filter((m) => m === current || (m === 'escrita' ? hasWriting(hidden) : MODE_VIEWS[m].some((v) => v !== 'inicio' && v !== 'mundo' && !hidden.includes(v))))
}

/** A tela em que um modo abre: a dele, ou a primeira visível (numa campanha sem Escrever, a História). */
export function modeHome(m: Modo, hidden: View[], phone = false): View {
  // No celular, toda seção começa pelo Início dela.
  if (phone && m === 'mundo' && !hidden.includes('mundo')) return 'mundo'
  const home = MODE_HOME[m]
  if (!hidden.includes(home)) return home
  return MODE_VIEWS[m].find((v) => v !== 'inicio' && v !== 'mundo' && !hidden.includes(v)) ?? home
}

/** A área marcada no menu em cada modo: a Linha do tempo é a História na Escrita e ela mesma no Mundo. */
export function markedView(view: View, mode: Modo, inside: View | undefined, writing = true): View {
  if (view === 'timeline') return mode === 'escrita' || !writing ? 'historia' : 'timeline'
  // As partes do Mundo são entradas do menu no modo Mundo (nos outros modos, moram dentro das Fichas).
  if (MODE_VIEWS[mode].includes(view)) return view
  return inside ?? view
}

/** O Início do Mundo é feito das Fichas: escondidas elas, ele também fica escondido. */
export const withWorldHome = (hidden: View[]): View[] => {
  const own = hidden.filter((v) => v !== 'mundo')
  return [...new Set<View>(own.includes('fichas') ? [...own, 'mundo'] : own)]
}
