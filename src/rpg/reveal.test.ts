import { describe, expect, it } from 'vitest'
import { createUniverse, draftEntity, draftFact, draftGroup, draftRelation, draftSession, insert, patch } from '../model/universe'
import { codexSnapshot, revealedSince } from '../share/snapshot'
import { deeper, depthKnown, hideKnown, keptSecrets, knownBySession, revealDeck, revealNow, setKnown, undoReveals } from './reveal'

function world() {
  let u = createUniverse('Ostria')
  let g, palido, rhea, porto
  ;[u, g] = insert(u, 'groups', draftGroup('Mesa de sexta'))
  ;[u, palido] = insert(u, 'entities', { ...draftEntity('personagem', 'Homem Pálido'), canon: 'secreto' as const })
  ;[u, rhea] = insert(u, 'entities', draftEntity('personagem', 'Rhea'))
  ;[u, porto] = insert(u, 'entities', draftEntity('lugar', 'Porto'))
  let fact
  ;[u, fact] = insert(u, 'facts', draftFact({ subjectId: rhea.id, predicate: 'trouxe', value: 'o Homem Pálido' }))
  u = patch(u, 'facts', fact.id, { canon: 'secreto' })
  return { u, g: g.id, palido: palido.id, rhea: rhea.id, porto: porto.id, fact: fact.id }
}

describe('segredos à mão na mesa', () => {
  it('a sugestão de revelar: quem está na sessão, ou quem o grupo conhece só de nome; nunca um segredo solto', () => {
    const w = world()
    expect(revealDeck(w.u, w.g, [])).toEqual([])
    expect(revealDeck(w.u, w.g, [w.palido])[0]).toMatchObject({ entity: { name: 'Homem Pálido' }, depth: null })
    const nome = revealNow(w.u, w.g, null, 'entidade', w.rhea, 'nome')
    expect(revealDeck(nome, w.g, [])[0]).toMatchObject({ entity: { name: 'Rhea' }, depth: 'nome' })
    const tudo = revealNow(w.u, w.g, null, 'entidade', w.rhea, 'completo')
    expect(revealDeck(tudo, w.g, [w.rhea])).toEqual([])
  })

  it('guardados: fichas e fatos secretos que a mesa não sabe; e quem ela conhece só em parte', () => {
    const w = world()
    let u = revealNow(w.u, w.g, null, 'entidade', w.rhea, 'nome')
    const kept = keptSecrets(u, w.g)
    expect(kept.entities.map((e) => e.name)).toEqual(['Homem Pálido'])
    expect(kept.facts.map((f) => f.id)).toEqual([w.fact])
    expect(kept.partial.map((p) => [p.entity.name, p.depth])).toEqual([['Rhea', 'nome']])

    u = revealNow(u, w.g, null, 'entidade', w.palido, 'resumo')
    u = revealNow(u, w.g, null, 'fato', w.fact)
    u = revealNow(u, w.g, null, 'entidade', w.rhea, deeper('nome')!)
    const after = keptSecrets(u, w.g)
    expect(after.entities).toEqual([])
    expect(after.facts).toEqual([])
    expect(after.partial.map((p) => [p.entity.name, p.depth])).toEqual([
      ['Homem Pálido', 'resumo'],
      ['Rhea', 'resumo'],
    ])
    expect(deeper('completo')).toBeNull()
  })

  it('o celular sabe o que acabou de ser revelado', () => {
    const w = world()
    const before = codexSnapshot(w.u, w.g)
    let u = revealNow(w.u, w.g, null, 'entidade', w.palido, 'nome')
    const mid = codexSnapshot(u, w.g)
    expect(revealedSince(before, mid)).toEqual(['Homem Pálido'])
    u = revealNow(u, w.g, null, 'entidade', w.palido, 'resumo')
    u = revealNow(u, w.g, null, 'entidade', w.porto, 'nome')
    expect(revealedSince(mid, codexSnapshot(u, w.g))).toEqual(['mais sobre Homem Pálido', 'Porto'])
    expect(revealedSince(mid, mid)).toEqual([])
  })
})

describe('o grupo sabe', () => {
  it('por sessão: cada ficha uma vez, na descoberta mais nova, com as ligações dentro', () => {
    const w = world()
    let u = w.u
    let s1, s2, rel, solta
    ;[u, s1] = insert(u, 'sessions', draftSession(1, w.g))
    ;[u, s2] = insert(u, 'sessions', draftSession(2, w.g))
    ;[u, rel] = insert(u, 'relations', draftRelation(w.rhea, w.porto, 'conhece'))
    ;[u, solta] = insert(u, 'relations', draftRelation(w.palido, w.porto, 'vigia'))
    u = setKnown(u, w.g, s1.id, w.rhea, 'nome')
    u = setKnown(u, w.g, s2.id, w.rhea, 'resumo')
    u = insert(u, 'revelations', { ...revealNow(u, w.g, s1.id, 'fato', w.fact).revelations.at(-1)! })[0]
    for (const r of [rel, solta]) u = insert(u, 'revelations', { groupId: w.g, target: 'relacao' as const, targetId: r.id, depth: 'completo' as const, sessionId: s1.id })[0]
    const known = knownBySession(u, w.g)
    expect(known.map((g) => g.session)).toEqual([2, 1])
    expect(known[0]!.entities).toMatchObject([{ entity: { name: 'Rhea' }, depth: 'resumo', relations: [{ id: rel.id }] }])
    // A ligação de quem o grupo não conhece fica à parte, com os fatos.
    expect(known[1]!.others.map((r) => r.target).sort()).toEqual(['fato', 'relacao'])
    // Voltar à sessão 1: só o nome continua valendo.
    expect(codexSnapshot(u, w.g, 1).sections[0]!.entries[0]!.depth).toBe('nome')
  })

  it('contar menos tira só o que passava; fora de sessão, contar mais muda a que existe; esconder tira tudo', () => {
    const w = world()
    let [u, s] = insert(w.u, 'sessions', draftSession(1, w.g))
    u = setKnown(u, w.g, null, w.rhea, 'nome')
    u = setKnown(u, w.g, s.id, w.rhea, 'completo')
    expect(depthKnown(setKnown(u, w.g, s.id, w.rhea, 'nome'), w.g, w.rhea)).toBe('nome')
    expect(depthKnown(setKnown(u, w.g, s.id, w.rhea, 'resumo'), w.g, w.rhea)).toBe('resumo')
    const fora = setKnown(setKnown(w.u, w.g, null, w.porto, 'nome'), w.g, null, w.porto, 'completo')
    expect(fora.revelations).toMatchObject([{ targetId: w.porto, depth: 'completo' }])
    expect(knownBySession(hideKnown(u, w.g, 'entidade', w.rhea), w.g)).toEqual([])
  })

  it('esconder uma ficha leva as ligações dela; desfazer repõe só as revelações, sem apagar o que chegou depois', () => {
    const w = world()
    let u = setKnown(setKnown(w.u, w.g, null, w.rhea, 'resumo'), w.g, null, w.palido, 'nome')
    let rel
    ;[u, rel] = insert(u, 'relations', draftRelation(w.rhea, w.palido, 'protege'))
    ;[u] = insert(u, 'revelations', { groupId: w.g, target: 'relacao', targetId: rel.id, depth: 'completo', sessionId: null })
    const hidden = hideKnown(u, w.g, 'entidade', w.palido)
    expect(JSON.stringify(codexSnapshot(hidden, w.g))).not.toContain('Homem Pálido')
    const [chegou] = insert(hidden, 'entities', draftEntity('personagem', 'Mandado pelo jogador'))
    const back = undoReveals(chegou, u, hidden)
    expect(back.revelations).toHaveLength(3)
    expect(back.entities.some((e) => e.name === 'Mandado pelo jogador')).toBe(true)
  })

  it('fora de sessão: no fim, ou no alto quando é o mais recente', () => {
    const w = world()
    const [u, s] = insert(w.u, 'sessions', draftSession(1, w.g))
    const both = setKnown(setKnown(u, w.g, null, w.rhea, 'nome'), w.g, s.id, w.porto, 'nome')
    const at = (fora: string) => ({ ...both, revelations: both.revelations.map((r) => ({ ...r, createdAt: r.sessionId ? '2026-02-01' : fora })) })
    expect(knownBySession(at('2026-01-01'), w.g).map((g) => g.session)).toEqual([1, null])
    expect(knownBySession(at('2026-03-01'), w.g).map((g) => g.session)).toEqual([null, 1])
  })
})
