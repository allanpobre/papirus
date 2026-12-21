import { queueCounts } from '../logic/tidy'
import type { Universe } from '../model/schema'
import { countWords } from '../persistence/repository'
import type { Modo } from './modes'

const n = (count: number, one: string, many: string) => (count > 0 ? `${count.toLocaleString('pt-BR')} ${count === 1 ? one : many}` : '')
const join = (...parts: string[]) => parts.filter(Boolean).join(' · ')
/** 46.735 vira "46 mil": no bloco do Menu, o tamanho importa mais que o número exato. */
const words = (total: number) => (total >= 10_000 ? `${Math.floor(total / 1000)} mil palavras` : n(total, 'palavra', 'palavras'))

/** O que cada modo tem dentro, numa linha curta. Vazio quando ainda não há nada. */
export function menuFacts(u: Universe): Record<Modo, string> {
  const group = u.groups[0]
  const queue = queueCounts(u)
  return {
    escrita: join(n(u.scenes.length, 'cena', 'cenas'), words(countWords(u))),
    mundo: join(n(u.entities.length, 'ficha', 'fichas'), n(u.relations.length, 'ligação', 'ligações')),
    mesa: group ? join(u.groups.length === 1 ? group.name : n(u.groups.length, 'grupo', 'grupos'), n(u.sessions.length, 'sessão', 'sessões')) : '',
    organizar: n(queue.nome + queue.resumo + queue.rascunho, 'ficha para completar', 'fichas para completar'),
  }
}
