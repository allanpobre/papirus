import { describe, expect, it } from 'vitest'
import { storyHtml } from '../export/story'
import { ostriaUniverse } from '../model/sampleOstria'
import type { Universe } from '../model/schema'
import { byId, draftRevelation, insert, patch } from '../model/universe'
import { codexSnapshot } from '../share/snapshot'
import { addVoice } from './road'
import { draftSheet } from './sheets'
import { beginSession, finishSession, setAttendance } from './sessionLife'
import { nightDate, nightsOf } from './story'

const base: Universe = ostriaUniverse()
const g = base.groups[0]
const session = (u: Universe, n: number) => u.sessions.find((s) => s.groupId === g.id && s.number === n)!
const who = (u: Universe, name: string) => u.entities.find((e) => e.name.includes(name))!
/** A sessão 2 jogada, com hora de começo e de fim. */
const played = (u: Universe) => {
  const at = Date.now() + 60_000
  const [began, id] = beginSession(u, g.id, session(u, 2).id, new Date(at))
  return finishSession(began, id, g.name, new Date(at + 150 * 60_000)).universe
}

describe('a história até aqui', () => {
  it('só as noites jogadas, da primeira à última, montadas com o que já está salvo', () => {
    expect(nightsOf(base, g.id).map((n) => n.number)).toEqual([1])
    const [n1, n2] = nightsOf(played(base), g.id)
    expect(n1.name).toBe('Neblina no porto')
    expect(n1.who).toContain('Brisa')
    expect(n1.found.length).toBeGreaterThan(3)
    // Sem resumo escrito: as notas do registro, que só o mestre vê.
    expect(n1.recap).toEqual({ from: 'notas', text: expect.stringContaining('seguiram o estranho até a taverna') })
    expect(n2.minutes).toBe(150)
  })

  it('quem ficou de fora, e quem entrou no grupo depois, não estava', () => {
    let u = played(base)
    const brisa = u.sheets.find((s) => s.name === 'Brisa')!
    u = setAttendance(u, session(u, 2).id, brisa.id, 'fora')
    const sys = u.systems[0]
    ;[u] = insert(u, 'sheets', draftSheet('Novata', sys, { role: 'pj', groupId: g.id }))
    const nova = u.sheets.at(-1)!
    u = { ...u, sheets: u.sheets.map((s) => (s.id === nova.id ? { ...s, createdAt: '2999-01-01T00:00:00.000Z' } : s)) }
    const n2 = nightsOf(u, g.id)[1]
    expect(n2.who).toEqual(['Taren', 'Ilmar'])
  })

  it('a mesma ficha contada mais fundo em outra noite vira "Mais sobre"; na mesma noite, conta uma vez', () => {
    let u = played(base)
    // As revelações que o exemplo já deixa prontas na sessão 2 saem da conta.
    u = { ...u, revelations: u.revelations.filter((r) => r.sessionId !== session(u, 2).id) }
    const ilsa = who(u, 'Ilsa')
    const vaelor = u.revelations.find((r) => r.target === 'entidade' && r.depth === 'nome')!
    const s2 = session(u, 2).id
    for (const depth of ['nome', 'resumo'] as const) [u] = insert(u, 'revelations', { ...draftRevelation(g.id, 'entidade', ilsa.id, s2), depth })
    ;[u] = insert(u, 'revelations', { ...draftRevelation(g.id, 'entidade', vaelor.targetId, s2), depth: 'completo' })
    // Revelar de novo o que já se sabia não é descoberta.
    ;[u] = insert(u, 'revelations', { ...draftRevelation(g.id, 'entidade', vaelor.targetId, s2), depth: 'nome' })
    expect(nightsOf(u, g.id)[1].found).toEqual([ilsa.name, `Mais sobre ${byId(u, 'entities', vaelor.targetId)!.name}`])
  })

  it('o arquivo e o celular levam só o publicado e os lugares que o grupo conhece', () => {
    let u = played(base)
    const [s1, s2] = [session(u, 1), session(u, 2)]
    const oculto = u.entities.find((e) => e.kind === 'lugar' && !u.revelations.some((r) => r.targetId === e.id))!
    u = patch(u, 'sessions', s1.id, { recap: 'O navio <sem nome> chegou.\n\nNinguém desceu.', recapShared: true })
    u = patch(u, 'sessions', s2.id, { recap: 'Vaelor é o traidor.', placeId: oculto.id })
    u = addVoice(u, s2.id, 'Taren', 'a janela', '')
    const nights = nightsOf(u, g.id)
    expect(nights[1].place).toEqual({ name: oculto.name, known: false })
    const html = storyHtml(g.name, nights)
    expect(html).toContain('<p>O navio &lt;sem nome&gt; chegou.</p>\n<p>Ninguém desceu.</p>')
    for (const segredo of ['traidor', oculto.name, 'a janela', 'seguiram o estranho']) expect(html, segredo).not.toContain(segredo)

    const journal = codexSnapshot(u, g.id).journal!
    expect(journal.map((j) => j.number)).toEqual([1])
    expect(journal[0].who).toContain('Brisa')
    expect(journal[0].found).toEqual(nights[0].found)
    // Publicado depois: o lugar que ninguém conhece continua de fora.
    u = patch(u, 'sessions', s2.id, { recapShared: true, recap: 'Subimos.' })
    expect(codexSnapshot(u, g.id).journal![1]).not.toHaveProperty('place')
  })

  it('uma data pela metade não vira "Invalid Date"', () => {
    expect(nightDate('')).toBe('')
    expect(nightDate('2026-10-09')).toBe('9 de outubro de 2026')
  })
})
