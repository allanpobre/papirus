import { describe, expect, it } from 'vitest'
import type { Universe } from '../model/schema'
import { createUniverse, draftEntity, draftRelation, insert } from '../model/universe'
import { answerQuestion, ASK_AGAIN_DAYS, dailyQuestions, markAsked, questionText, readAsked } from './dailyQuestion'
import { fichaKey, setDismissed } from './tidy'

const dia = (d: number) => new Date(2026, 11, d, 10, 0, 0)

/** Dois personagens (um muito citado), um lugar com resumo, um segredo e um que a pessoa dispensou. */
function mundo() {
  let u: Universe = createUniverse('Teste')
  const add = (kind: string, name: string, extra: Partial<Universe['entities'][number]> = {}) => {
    const [next, e] = insert(u, 'entities', { ...draftEntity(kind, name), ...extra })
    u = next
    return e.id
  }
  const bruxa = add('personagem', 'Bruxa do Oeste')
  const figurante = add('personagem', 'Casca Fria')
  const lugar = add('lugar', 'Kansas', { summary: 'Planície seca.' })
  const segredo = add('personagem', 'O Vilão de Verdade', { canon: 'secreto' })
  const dispensada = add('personagem', 'Deixada de Lado')
  const link = (from: string, to: string) => {
    const [next] = insert(u, 'relations', draftRelation(from, to, 'inimiga de'))
    u = next
  }
  link(bruxa, figurante)
  link(bruxa, lugar)
  u = setDismissed(u, fichaKey(dispensada), true)
  return { u, bruxa, figurante, lugar, segredo, dispensada }
}

describe('a Pergunta do dia', () => {
  it('pergunta pelas fichas sem resumo, as mais citadas primeiro', () => {
    const { u, bruxa } = mundo()
    const qs = dailyQuestions(u, {}, dia(18))
    expect(qs[0]).toMatchObject({ entityId: bruxa, text: 'Quem é Bruxa do Oeste? Uma frase basta.' })
  })
  it('não pergunta por quem já tem resumo, por segredo nem por quem a pessoa dispensou', () => {
    const { u, lugar, segredo, dispensada } = mundo()
    const ids = dailyQuestions(u, {}, dia(18)).map((q) => q.entityId)
    expect(ids).not.toContain(lugar)
    expect(ids).not.toContain(segredo)
    expect(ids).not.toContain(dispensada)
  })
  it('a pergunta respondida ou pulada não volta por 30 dias', () => {
    const { u, bruxa } = mundo()
    const asked = markAsked({}, bruxa, dia(1))
    expect(dailyQuestions(u, asked, dia(1 + ASK_AGAIN_DAYS - 1)).map((q) => q.entityId)).not.toContain(bruxa)
    expect(dailyQuestions(u, asked, dia(1)).map((q) => q.entityId)).not.toContain(bruxa)
    const depois = new Date(dia(1).getTime() + (ASK_AGAIN_DAYS + 1) * 86_400_000)
    expect(dailyQuestions(u, asked, depois).map((q) => q.entityId)).toContain(bruxa)
  })
  it('sem ficha nenhuma, não há pergunta', () => {
    expect(dailyQuestions(createUniverse('Vazio'), {}, dia(18))).toEqual([])
  })
})

describe('a resposta', () => {
  it('vira o resumo da ficha, sem espaços sobrando', () => {
    const { u, bruxa } = mundo()
    const next = answerQuestion(u, bruxa, '  Tem medo de água.  ')
    expect(next.entities.find((e) => e.id === bruxa)?.summary).toBe('Tem medo de água.')
  })
  it('nunca troca um resumo já escrito, e resposta vazia não faz nada', () => {
    const { u, lugar, bruxa } = mundo()
    expect(answerQuestion(u, lugar, 'Outra coisa')).toBe(u)
    expect(answerQuestion(u, bruxa, '   ')).toBe(u)
    expect(answerQuestion(u, 'nao-existe', 'x')).toBe(u)
  })
})

describe('o que fica no aparelho', () => {
  it('lê o registro, e lixo vira vazio', () => {
    expect(readAsked(null)).toEqual({})
    expect(readAsked('lixo')).toEqual({})
    expect(readAsked('[1,2]')).toEqual({})
    expect(readAsked(JSON.stringify({ a: dia(1).toISOString(), b: 5, c: 'x' }))).toEqual({ a: dia(1).toISOString() })
  })
  it('esquece as marcas vencidas ao marcar uma nova', () => {
    const velho = dia(1).toISOString()
    const depois = new Date(dia(1).getTime() + (ASK_AGAIN_DAYS + 5) * 86_400_000)
    expect(Object.keys(markAsked({ velho }, 'novo', depois))).toEqual(['novo'])
  })
  it('tipo desconhecido tem pergunta genérica', () => {
    expect(questionText('qualquer', 'Tal')).toBe('O que é Tal? Uma frase basta.')
  })
})
