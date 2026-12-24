import { describe, expect, it } from 'vitest'
import type { Entity, Universe } from '../model/schema'
import { createUniverse, insert, patch, updateScene, addScene } from '../model/universe'
import { mergeUniverse } from '../share/merge'
import { storyWeek, worldPull } from './storyWeek'

const seed = { kind: 'semente' as const, title: 'A chave', description: '', status: 'aberta' as const, setupSceneId: null, payoffSceneId: null, entityIds: [], clues: [] }
const later = (days: number) => new Date(Date.now() + days * 86_400_000)

function comCena(texto = 'Ela abriu a porta.') {
  const [u, s] = addScene(createUniverse('Maré'), null, 'A porta')
  return { u: updateScene(u, s.id, { text: texto }), id: s.id }
}

describe('a semana na história', () => {
  it('anota quando a cena fica pronta, e tira a data se ela voltar atrás', () => {
    const { u, id } = comCena()
    expect(storyWeek(u).map((x) => x.text)).toEqual(['1 cena nova'])
    const pronta = updateScene(u, id, { status: 'pronta' })
    expect(storyWeek(pronta).map((x) => x.text)).toEqual(['Cena pronta: “A porta”'])
    // Mexer no texto depois não muda a data.
    const at = pronta.scenes[0].doneAt
    expect(updateScene(pronta, id, { text: 'Outra.', status: 'pronta' }).scenes[0].doneAt).toBe(at)
    expect(updateScene(pronta, id, { status: 'revisao' }).scenes[0].doneAt).toBeUndefined()
    // Oito dias depois, já não é desta semana.
    expect(storyWeek(pronta, pronta.scenes, later(8))).toEqual([])
  })

  it('conta as pistas resolvidas; as que já vieram resolvidas não têm data e ficam de fora', () => {
    let u = createUniverse('Maré')
    const [a, s1] = insert(u, 'seeds', seed)
    const [b] = insert(a, 'seeds', { ...seed, status: 'resolvida' })
    u = b
    expect(storyWeek(u)).toEqual([])
    u = patch(u, 'seeds', s1.id, { status: 'resolvida' })
    expect(storyWeek(u)).toEqual([{ id: 'pistas', text: '1 pista resolvida', itemId: s1.id }])
  })

  it('desfazer uma troca de estado devolve a data de antes', () => {
    const [a, s] = insert(createUniverse('Maré'), 'seeds', { ...seed, status: 'resolvida' })
    const errou = patch(a, 'seeds', s.id, { status: 'aberta' })
    expect(storyWeek(patch(errou, 'seeds', s.id, { status: 'resolvida', doneAt: s.doneAt }))).toEqual([])
  })

  it('num universo alternativo, o que veio do original não é trabalho de quem abriu', () => {
    const { u, id } = comCena()
    const pronta = updateScene(u, id, { status: 'pronta' })
    expect(storyWeek({ ...pronta, derivedFrom: { items: { [id]: 'x' } } as unknown as Universe['derivedFrom'] })).toEqual([])
  })

  it('a sessão conta no dia em que se jogou, não no dia marcado', () => {
    const sessao = { id: 's', title: '', status: 'encerrada', playedOn: '2020-01-01', endedAt: new Date().toISOString(), createdAt: later(-30).toISOString() }
    const u = { ...createUniverse('X'), sessions: [sessao] } as unknown as Universe
    expect(storyWeek(u).map((x) => x.text)).toEqual(['1 sessão jogada'])
    expect(storyWeek({ ...u, sessions: [{ ...sessao, endedAt: undefined }] } as unknown as Universe)).toEqual([])
  })

  it('duas pessoas terminam a mesma cena: fica pronta, sem cópia e com a data mais nova', () => {
    const { u, id } = comCena()
    const pronto = (at: string): Universe => ({ ...u, scenes: u.scenes.map((s) => (s.id === id ? { ...s, status: 'pronta' as const, doneAt: at, updatedAt: at } : s)) })
    const { universe } = mergeUniverse(u, pronto('2026-12-20T10:00:00.000Z'), pronto('2026-12-21T10:00:00.000Z'), 'Ana')
    expect(universe.scenes).toHaveLength(1)
    expect(universe.scenes[0].doneAt).toBe('2026-12-21T10:00:00.000Z')
  })
})

describe('o mundo puxado para a cena', () => {
  const ficha = (name: string, canon = 'canone') => ({ kind: 'personagem', name, canon, aliases: [], summary: '', description: '', fields: [], tags: [], image: null }) as unknown as Omit<Entity, 'id' | 'createdAt' | 'updatedAt'>
  const umDia = (u: Universe, nomes: string[], canon?: string) => nomes.reduce((acc, n) => insert(acc, 'entities', ficha(n, canon))[0], u)
  /** As mesmas fichas, com a primeira criada anteontem. */
  const comFichas = (u: Universe, nomes: string[], canon?: string) => {
    const next = umDia(u, nomes, canon)
    return { ...next, entities: next.entities.map((e, i) => (i === 0 ? { ...e, createdAt: later(-2).toISOString() } : e)) }
  }

  it('com muitas fichas e nenhuma palavra na semana, chama quem ainda não apareceu', () => {
    const cena = comCena('Kaya abriu a porta.').u
    const u = { ...cena, scenes: cena.scenes.map((s) => ({ ...s, createdAt: later(-20).toISOString(), updatedAt: later(-20).toISOString() })) }
    const cheio = comFichas(u, ['Kaya', 'Brenn', 'Ilsa', 'Doran'])
    expect(worldPull(cheio)).toBeNull()
    const cinco = comFichas(cheio, ['Vael'])
    expect(worldPull(cinco)?.fichas).toBe(5)
    expect(worldPull(cinco)?.entity.name).not.toBe('Kaya')
    // Mexeu numa cena hoje, mesmo cortando: nada a lembrar.
    expect(worldPull(updateScene(cinco, cinco.scenes[0].id, { text: 'Kaya.' }))).toBeNull()
    // Escreveu hoje: nada a lembrar.
    const dia = new Date()
    const hoje = `${dia.getFullYear()}-${String(dia.getMonth() + 1).padStart(2, '0')}-${String(dia.getDate()).padStart(2, '0')}`
    expect(worldPull({ ...cinco, dailyStart: { [hoje]: 0 } })).toBeNull()
  })

  it('tudo no mesmo dia ainda não é uma semana só de mundo', () => {
    expect(worldPull(umDia(createUniverse('X'), ['A1', 'B1', 'C1', 'D1', 'E1']))).toBeNull()
    expect(worldPull(comFichas(createUniverse('X'), ['A1', 'B1', 'C1', 'D1', 'E1']))).not.toBeNull()
  })

  it('nunca cita uma ficha secreta', () => {
    expect(worldPull(comFichas(createUniverse('X'), ['A1', 'B1', 'C1', 'D1', 'E1'], 'secreto'))).toBeNull()
  })
})
