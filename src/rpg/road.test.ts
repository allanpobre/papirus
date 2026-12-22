import { describe, expect, it } from 'vitest'
import type { Universe } from '../model/schema'
import { codexSnapshot } from '../share/snapshot'
import { readerCopy } from '../share/readerCopy'
import { readTableVoice } from '../share/server'
import { sampleUniverse } from '../model/sample'
import { draftRevelation, insert } from '../model/universe'
import { addVoice, dropVoice, roadOf, starsOf, wishesOf } from './road'
import { beginSession, finishSession, sessionSummary } from './sessionLife'

const oz = await sampleUniverse()
const first = (u: Universe) => u.sessions.find((s) => s.number === 1)!
const played = (u: Universe, from = '2026-12-10T20:00:00Z', to = '2026-12-10T23:41:00Z') => {
  const g = u.groups[0]
  const [began, id] = beginSession(u, g.id, u.sessions.find((s) => s.number === 2)!.id, new Date(from))
  return { u: finishSession(began, id, g.name, new Date(to)).universe, id }
}

describe('estrelas e desejos', () => {
  it('a mesma pessoa troca o que disse; sem nome, soma; vazio não guarda', () => {
    let u = oz
    const id = first(u).id
    expect(addVoice(u, id, 'Tila', '  ', '')).toBe(u)
    u = addVoice(u, id, 'Tila', 'o grampo', 'o castelo')
    u = addVoice(u, id, 'Tila', 'os óculos', '')
    u = addVoice(u, id, '', 'os lobos', '')
    u = addVoice(u, id, '', 'a ponte', '')
    expect(starsOf(first(u)).map((v) => v.text)).toEqual(['os óculos', 'os lobos', 'a ponte'])
    expect(wishesOf(first(u)).map((v) => v.text)).toEqual(['o castelo'])
    u = dropVoice(u, id, starsOf(first(u))[0].id)
    expect(starsOf(first(u))).toHaveLength(2)
    // O celular sem personagem repete a mesma mensagem: entra uma vez só.
    u = addVoice(u, id, '', 'de novo', '', 'm1')
    expect(addVoice(u, id, '', 'de novo', '', 'm1')).toBe(u)
  })
  it('não vai na cópia de quem só pode ver', () => {
    const u = addVoice(oz, first(oz).id, 'Bolt', 'segredo do Bolt', '')
    expect(JSON.stringify(readerCopy(u, true).sessions)).not.toContain('segredo do Bolt')
  })
  it('o que chega pelo canal é conferido', () => {
    expect(readTableVoice({ id: 'a', session: 's2', who: 'Tila', star: 'x', wish: '' })).toEqual({ id: 'a', session: 's2', who: 'Tila', star: 'x', wish: '' })
    expect(readTableVoice({ id: 'a', session: 's2', star: '', wish: '' })).toBeNull()
    expect(readTableVoice({ id: 'a', session: 2, star: 'x' })).toBeNull()
    expect(readTableVoice({ id: 'a', session: 's2', star: 'x'.repeat(500) })).toBeNull()
  })
})

describe('a estrada do grupo', () => {
  it('só as sessões jogadas têm trecho, com o tempo, a estrela e os desejos da última', () => {
    const base = oz
    expect(roadOf(base, base.groups[0].id).steps.map((s) => s.number)).toEqual([1])
    const { u: after, id } = played(base)
    const u = addVoice(after, id, 'Bolt', 'os quarenta lobos', 'conversar com os Winkies')
    const road = roadOf(u, u.groups[0].id)
    expect(road.steps.map((s) => [s.number, s.minutes, s.star?.text ?? null])).toEqual([
      [1, null, null],
      [2, 221, 'os quarenta lobos'],
    ])
    expect(road.wishes.map((w) => w.text)).toEqual(['conversar com os Winkies'])
    expect(sessionSummary(u, u.sessions.find((s) => s.id === id)!, Date.parse('2027-01-01')).minutes).toBe(221)
  })
  it('reabrir outro dia não conta os dias no meio', () => {
    const { u, id } = played(oz)
    const [again] = beginSession(u, u.groups[0].id, id, new Date('2026-12-13T15:00:00Z'))
    const done = finishSession(again, id, 'Grupo', new Date('2026-12-13T15:05:00Z')).universe
    expect(roadOf(done, u.groups[0].id).steps.at(-1)?.minutes).toBe(226)
  })
  it('acha no mapa onde cada sessão parou; o que o mestre disse vale mais', () => {
    const { u, id } = played(oz)
    const road = roadOf(u, u.groups[0].id)
    expect(road.map?.points.map((p) => p.number)).toEqual([1, 2])
    const pin = road.map!.map.pins.find((p) => p.entityId !== road.steps[1].place?.id)!
    const moved = { ...u, sessions: u.sessions.map((s) => (s.id === id ? { ...s, placeId: pin.entityId } : s)) }
    expect(roadOf(moved, u.groups[0].id).map?.points.at(-1)).toMatchObject({ x: pin.x, y: pin.y })
  })
})

describe('o que o celular do jogador recebe', () => {
  it('a sessão que terminou, só quando nenhuma está em andamento, e nunca as estrelas dos outros', () => {
    const base = oz
    const g = base.groups[0].id
    expect(codexSnapshot(base, g).ended).toBeNull()
    const { u, id } = played(base)
    const said = addVoice(u, id, 'Bolt', 'segredo do Bolt', '')
    expect(codexSnapshot(said, g).ended).toMatchObject({ number: 2 })
    expect(JSON.stringify(codexSnapshot(said, g))).not.toContain('segredo do Bolt')
    expect(codexSnapshot(beginSession(said, g, null)[0], g).ended).toBeNull()
  })
  it('o que o mestre mostrou por último, sem passar do que foi revelado', () => {
    const base = oz
    const g = base.groups[0].id
    const [live, id] = beginSession(base, g, null)
    expect(codexSnapshot(live, g).shown).toBeNull()
    const who = live.entities.find((e) => e.image && e.summary && !live.revelations.some((r) => r.targetId === e.id))!
    const [named] = insert(live, 'revelations', { ...draftRevelation(g, 'entidade', who.id, id), depth: 'nome' })
    expect(codexSnapshot(named, g).shown).toEqual({ name: who.name, summary: '' })
    const [more] = insert(live, 'revelations', { ...draftRevelation(g, 'entidade', who.id, id), depth: 'resumo' })
    expect(codexSnapshot(more, g).shown).toMatchObject({ name: who.name, image: who.image })
  })
})
