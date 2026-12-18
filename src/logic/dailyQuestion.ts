/**
 * A Pergunta do dia (plano 11, fase 7): uma pergunta só, tirada do próprio mundo, para aquecer antes de escrever.
 * Hoje ela pede o que falta de mais simples: o resumo de uma ficha que a pessoa já usa no mundo. Sem IA: a pergunta sai
 * da fila do Completar (as mais citadas primeiro) e a resposta vai para o resumo da ficha, só se ele ainda estiver vazio.
 */
import type { Universe } from '../model/schema'
import { patch } from '../model/universe'
import { completeQueue } from './tidy'

/** Uma pergunta respondida ou pulada não volta por tantos dias. */
export const ASK_AGAIN_DAYS = 30

export interface DailyQuestion {
  entityId: string
  name: string
  text: string
}

/** O texto da pergunta de cada tipo de ficha, em linguagem de gente. */
const ASK: Record<string, (name: string) => string> = {
  personagem: (n) => `Quem é ${n}? Uma frase basta.`,
  lugar: (n) => `Como é ${n}? Uma frase basta.`,
  faccao: (n) => `O que ${n} quer? Uma frase basta.`,
  cultura: (n) => `Como vive o povo de ${n}? Uma frase basta.`,
  religiao: (n) => `Em que acreditam os de ${n}? Uma frase basta.`,
  magia: (n) => `Como funciona ${n}? Uma frase basta.`,
  artefato: (n) => `O que ${n} faz? Uma frase basta.`,
  especie: (n) => `Como são os ${n}? Uma frase basta.`,
  reino: (n) => `Quem manda em ${n}? Uma frase basta.`,
  conceito: (n) => `O que é ${n}? Uma frase basta.`,
  documento: (n) => `O que diz ${n}? Uma frase basta.`,
}

export const questionText = (kind: string, name: string): string => (ASK[kind] ?? ((n: string) => `O que é ${n}? Uma frase basta.`))(name)

/** Lê o que foi respondido ou pulado (id da ficha → dia), guardado no aparelho; qualquer coisa estranha vira vazio. */
export function readAsked(raw: string | null): Record<string, string> {
  if (!raw) return {}
  try {
    const map = JSON.parse(raw)
    if (!map || typeof map !== 'object' || Array.isArray(map)) return {}
    return Object.fromEntries(Object.entries(map).filter(([, v]) => typeof v === 'string' && !Number.isNaN(Date.parse(v as string)))) as Record<string, string>
  } catch {
    return {}
  }
}

/** Marca a ficha como perguntada hoje (e esquece as marcas já vencidas, para o registro não crescer sem fim). */
export function markAsked(asked: Record<string, string>, id: string, now = new Date()): Record<string, string> {
  const limit = now.getTime() - ASK_AGAIN_DAYS * 86_400_000
  const kept = Object.fromEntries(Object.entries(asked).filter(([, v]) => Date.parse(v) >= limit))
  return { ...kept, [id]: now.toISOString() }
}

/**
 * As perguntas possíveis, na ordem de quem mais aparece no livro e nas ligações: fichas sem resumo, em Rascunho e
 * que a pessoa não dispensou ("Está bom assim"). Segredo nunca vira pergunta, e a que já foi perguntada há menos
 * de 30 dias espera.
 */
export function dailyQuestions(u: Universe, asked: Record<string, string> = {}, now = new Date()): DailyQuestion[] {
  const limit = now.getTime() - ASK_AGAIN_DAYS * 86_400_000
  return completeQueue(u)
    .map((q) => q.entity)
    .filter((e) => !e.summary.trim() && e.canon !== 'secreto' && e.name.trim() && !(asked[e.id] && Date.parse(asked[e.id]) >= limit))
    .map((e) => ({ entityId: e.id, name: e.name.trim(), text: questionText(e.kind, e.name.trim()) }))
}

/** Guarda a resposta no resumo da ficha, mas só se ele ainda estiver vazio: texto escrito nunca é trocado. */
export function answerQuestion(u: Universe, entityId: string, answer: string): Universe {
  const text = answer.trim()
  const e = u.entities.find((x) => x.id === entityId)
  if (!text || !e || e.summary.trim()) return u
  return patch(u, 'entities', entityId, { summary: text })
}
