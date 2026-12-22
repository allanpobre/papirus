import { describe, expect, it } from 'vitest'
import type { Universe } from '../model/schema'
import { mesaArrival } from './mesaArrival'

const sess = (over: object) => ({ id: 's', number: 1, title: 'Sessão 1', playedOn: '', groupId: 'g', status: 'planejada', prep: '', log: [], strongStart: '', beats: [], updatedAt: '2026-12-01T10:00:00', ...over })

function mesa(sessions: object[]): Universe {
  return { groups: [{ id: 'g', name: 'Grupo de sábado' }], sessions, sheets: [] } as unknown as Universe
}

describe('a chegada da mesa', () => {
  it('sem mesa, nada', () => {
    expect(mesaArrival({ groups: [], sessions: [] } as unknown as Universe)).toBeNull()
  })
  it('a data em que a sessão foi criada é só o padrão: não vira "a sessão é hoje"', () => {
    const m = mesaArrival(mesa([sess({ playedOn: '2026-12-01', createdAt: '2026-12-01T10:00:00' })]))
    expect(m?.next.playedOn).toBe('')
    expect(m?.ready).toEqual([])
  })
  it('no Painel, fala da mesa aberta; os rostos vêm da ficha de jogo quando não há ficha no mundo', () => {
    const u = { ...mesa([sess({ id: 'x', groupId: 'g2', number: 4, title: 'Sessão 4 — O farol' })]), groups: [{ id: 'g', name: 'Sábado' }, { id: 'g2', name: 'Domingo' }], entities: [], sheets: [{ id: 'f', name: 'Tila', role: 'pj', groupId: 'g', entityId: null, image: null }] } as unknown as Universe
    expect(mesaArrival(u)?.groupName).toBe('Domingo')
    const m = mesaArrival(u, 'g')
    expect(m).toMatchObject({ groupName: 'Sábado', next: { number: 1 } })
    expect(m?.party.map((p) => p.name)).toEqual(['Tila'])
  })
  it('com uma sessão acontecendo, o nome e o roteiro são os dela, não os da próxima', () => {
    const m = mesaArrival(mesa([sess({ id: 'a', number: 2, title: 'Sessão 2 — O poço', status: 'em-andamento', strongStart: 'Chove.' }), sess({ id: 'b', number: 3, title: 'Sessão 3 — A torre' })]))
    expect(m).toMatchObject({ next: { id: 'a', number: 2, name: 'O poço' }, ready: ['começo forte'] })
  })
  it('uma mesa sem sessão oferece a primeira', () => {
    const m = mesaArrival(mesa([]))
    expect(m?.next).toMatchObject({ id: null, number: 1 })
    expect(m?.last).toBeNull()
  })
  it('diz a próxima sessão, o que o roteiro já tem e "da última vez" (só as notas, sem rolagens)', () => {
    const m = mesaArrival(
      mesa([
        sess({ id: 'a', number: 1, title: 'Sessão 1 — A ponte', status: 'encerrada', log: [{ id: '1', at: 'x', text: 'A sessão começou.', kind: 'nota' }, { id: '2', at: 'x', text: 'Tila achou o corvo.', kind: 'nota' }, { id: '3', at: 'x', text: 'd20: 17', kind: 'rolagem' }, { id: '4', at: 'x', text: 'Rodada 2', kind: 'nota' }, { id: '5', at: 'x', text: 'Bolt perdeu a corda.', kind: 'nota' }] }),
        sess({ id: 'b', number: 2, title: 'Sessão 2 — O Mágico', playedOn: '2026-12-20', strongStart: 'Um corvo pousa.', beats: [{ id: 'x', title: 'a', mood: '', done: false }, { id: 'y', title: 'b', mood: '', done: false }], cast: ['p1'], seedIds: [] }),
      ]),
    )
    expect(m?.next).toMatchObject({ id: 'b', number: 2, name: 'O Mágico', playedOn: '2026-12-20' })
    expect(m?.ready).toEqual(['começo forte', '2 cenas', '1 pessoa'])
    expect(m?.last).toMatchObject({ number: 1, name: 'A ponte' })
    expect(m?.last?.lines).toEqual(['Tila achou o corvo.', 'Bolt perdeu a corda.'])
  })
})
