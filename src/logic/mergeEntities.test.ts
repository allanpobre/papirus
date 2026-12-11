import { describe, expect, it } from 'vitest'
import type { Entity } from '../model/schema'
import { sampleFor } from '../model/sample'
import {
  addScene,
  addStory,
  createUniverse,
  draftEntity,
  draftEvent,
  draftFact,
  draftKnowledge,
  draftMap,
  draftRelation,
  draftRevelation,
  draftSeed,
  insert,
  patch,
  updateScene,
} from '../model/universe'
import { draftSheet } from '../rpg/sheets'
import { restoreTrash, track } from './history'
import { findRefs, mergeEntities, usageOf, usageTotal } from './mergeEntities'

/** Um mundo em que a ficha que sai (Waterbloom) aparece em todo tipo de registro, e a que fica (Waterloom) também em alguns. */
function mundo() {
  let u = createUniverse('Maré')
  const add = (kind: string, name: string, extra: Partial<Entity> = {}) => {
    const [next, e] = insert(u, 'entities', { ...draftEntity(kind, name), ...extra })
    u = next
    return e
  }
  const keep = add('lugar', 'Waterloom', { summary: 'Cidade do porto.' })
  const drop = add('lugar', 'Waterbloom', { summary: 'Vila do farol.', aliases: ['Bloom'] })
  const mira = add('personagem', 'Mira')
  const kael = add('personagem', 'Kael')
  const rua = add('lugar', 'Rua Torta', { parentId: drop.id })
  const alvo = add('conceito', 'Maré alta', { fields: [{ key: 'Onde', value: 'Waterbloom', type: 'ficha', ref: drop.id }] })

  const rel = (from: string, to: string, type: string, extra: object = {}) => {
    const [next, r] = insert(u, 'relations', { ...draftRelation(from, to, type), ...extra })
    u = next
    return r
  }
  const moraEmDrop = rel(mira.id, drop.id, 'mora em')
  const moraEmKeep = rel(mira.id, keep.id, 'mora em') // a mesma ligação, já na que fica
  const kaelEmDrop = rel(kael.id, drop.id, 'visita', { via: [{ entityId: mira.id, role: 'com' }], reveal: { sceneId: 'x', maskId: drop.id } })
  const entre = rel(keep.id, drop.id, 'vizinha de')
  const saiDe = rel(drop.id, mira.id, 'abriga', { note: 'Desde o inverno.' })

  const [withStory, story] = addStory(u, 'Livro')
  const [withScene, scene] = addScene(withStory, story.id, 'Chegada')
  u = updateScene(withScene, scene.id, {
    povId: drop.id,
    placeId: drop.id,
    presentIds: [keep.id, drop.id, mira.id],
    doc: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Bloom', marks: [{ type: 'mention', attrs: { entityId: drop.id } }] }] }] } as never,
  })
  const [semMexer, outra] = addScene(u, story.id, 'Outra cena')
  u = semMexer

  const [withEvent, ev] = insert(u, 'events', { ...draftEvent('A cheia', 10), entityIds: [keep.id, drop.id], placeId: drop.id })
  u = withEvent
  const [withFact, fact] = insert(u, 'facts', draftFact({ subjectId: drop.id, objectId: drop.id, speakerId: drop.id, predicate: 'tem', value: 'um farol' }))
  u = withFact
  u = insert(u, 'knowledge', draftKnowledge(drop.id, fact.id))[0]
  u = insert(u, 'knowledge', draftKnowledge(keep.id, fact.id))[0] // quem fica já sabia do mesmo fato
  u = insert(u, 'seeds', { ...draftSeed('O farol apagado'), entityIds: [keep.id, drop.id] })[0]
  u = insert(u, 'revelations', draftRevelation('g1', 'entidade', drop.id, null))[0]
  const [withMap, map] = insert(u, 'maps', draftMap('Costa', 'img:x', 100, 100))
  u = patch(withMap, 'maps', map.id, { pins: [{ id: 'p1', entityId: drop.id, x: 0.1, y: 0.2, label: 'Farol' }], regions: [{ id: 'r1', entityId: drop.id, points: [[0, 0], [1, 0], [1, 1]], fromYear: null, toYear: null }] })
  u = insert(u, 'sheets', draftSheet('Mira (jogo)', null, { entityId: drop.id }))[0]
  u = { ...u, settings: { ...u.settings, tidyDismissed: [`ficha:${drop.id}`, `ficha:${mira.id}`, `par:${[keep.id, drop.id].sort().join('|')}`, 'grupo:nomes'], entityTemplates: [{ id: 't', name: 'Modelo', kind: 'lugar', summary: '', description: '', tags: [], fields: [], memberships: [{ ownerId: drop.id, listId: 'l', role: 'x' }] }] } }
  return { u, keep, drop, mira, kael, rua, alvo, outra, ev, fact, moraEmDrop, moraEmKeep, kaelEmDrop, entre, saiDe, scene }
}

describe('Juntar fichas', () => {
  it('a ficha que sai some e nenhuma referência a ela sobra em lugar nenhum do universo', () => {
    const { u, keep, drop } = mundo()
    expect(findRefs(u, drop.id).length).toBeGreaterThan(10) // o mundo de teste cita a ficha em todo tipo de registro
    const r = mergeEntities(u, keep.id, drop.id)!
    expect(r).not.toBeNull()
    expect(r.universe.entities.some((e) => e.id === drop.id)).toBe(false)
    expect(findRefs(r.universe, drop.id)).toEqual([])
    expect(r.universe.entities.length).toBe(u.entities.length - 1)
  })

  it('o nome e os apelidos da que sai viram apelidos da que fica; o texto escrito não se perde', () => {
    const { u, keep, drop } = mundo()
    const out = mergeEntities(u, keep.id, drop.id)!.universe.entities.find((e) => e.id === keep.id)!
    expect(out.name).toBe('Waterloom')
    expect(out.aliases).toEqual(expect.arrayContaining(['Waterbloom', 'Bloom']))
    // Dois resumos diferentes: o da que fica vale, o outro vai para o fim da descrição.
    expect(out.summary).toBe('Cidade do porto.')
    expect(out.description).toContain('Vila do farol.')
    expect(out.description).toContain('Waterbloom')
  })

  it('ligações, cenas, datas, fatos, mapa, ficha de jogo e menções passam para a que fica', () => {
    const { u, keep, drop, mira, rua, alvo, scene, ev, fact } = mundo()
    const v = mergeEntities(u, keep.id, drop.id)!.universe
    const cena = v.scenes.find((s) => s.id === scene.id)!
    expect(cena.povId).toBe(keep.id)
    expect(cena.placeId).toBe(keep.id)
    expect(cena.presentIds).toEqual([keep.id, mira.id]) // sem a mesma ficha duas vezes
    expect(JSON.stringify(cena.doc)).toContain(keep.id)
    const evento = v.events.find((e) => e.id === ev.id)!
    expect(evento.entityIds).toEqual([keep.id])
    expect(evento.placeId).toBe(keep.id)
    const fato = v.facts.find((f) => f.id === fact.id)!
    expect([fato.subjectId, fato.objectId, fato.speakerId]).toEqual([keep.id, keep.id, keep.id])
    expect(v.maps[0].pins[0].entityId).toBe(keep.id)
    expect(v.maps[0].regions![0].entityId).toBe(keep.id)
    expect(v.sheets[0].entityId).toBe(keep.id)
    expect(v.entities.find((e) => e.id === rua.id)!.parentId).toBe(keep.id)
    expect(v.entities.find((e) => e.id === alvo.id)!.fields[0].ref).toBe(keep.id)
    expect(v.revelations[0].targetId).toBe(keep.id)
    expect(v.settings.entityTemplates![0].memberships[0].ownerId).toBe(keep.id)
  })

  it('ligações: as entre as duas somem, as repetidas viram uma e as outras passam, com o que tinham', () => {
    const { u, keep, drop, mira, kael, moraEmDrop, moraEmKeep, kaelEmDrop, entre, saiDe } = mundo()
    const r = mergeEntities(u, keep.id, drop.id)!
    const v = r.universe
    expect(v.relations.some((x) => x.id === entre.id)).toBe(false) // "vizinha de" entre as duas
    expect(v.relations.some((x) => x.fromId === x.toId)).toBe(false)
    // "Mira mora em ..." já existia na que fica: sobra uma só (a que já estava).
    expect(v.relations.filter((x) => x.fromId === mira.id && x.type === 'mora em').map((x) => x.id)).toEqual([moraEmKeep.id])
    expect(v.relations.some((x) => x.id === moraEmDrop.id)).toBe(false)
    // A que só a ficha que saiu tinha passa para a que fica, com a máscara e o "por trás" trocados.
    const visita = v.relations.find((x) => x.id === kaelEmDrop.id)!
    expect([visita.fromId, visita.toId]).toEqual([kael.id, keep.id])
    expect(visita.reveal?.maskId).toBe(keep.id)
    expect(visita.via).toEqual([{ entityId: mira.id, role: 'com' }])
    const abriga = v.relations.find((x) => x.id === saiDe.id)!
    expect([abriga.fromId, abriga.toId, abriga.note]).toEqual([keep.id, mira.id, 'Desde o inverno.'])
    expect(r.summary.between).toBe(1)
    expect(r.summary.repeated).toBe(1)
    expect(r.summary.moved.relations).toBe(3) // as que passam, sem a que era entre as duas
  })

  it('quem sabia do fato duas vezes (as duas fichas) fica uma; o que ninguém mexeu continua o mesmo objeto', () => {
    const { u, keep, drop, outra } = mundo()
    const v = mergeEntities(u, keep.id, drop.id)!.universe
    expect(v.knowledge.filter((k) => k.holderId === keep.id)).toHaveLength(1)
    expect(v.scenes.find((s) => s.id === outra.id)).toBe(u.scenes.find((s) => s.id === outra.id))
    expect(v.stories).toBe(u.stories)
  })

  it('as dispensas do Organizar da ficha que saiu (e dos pares dela) são limpas; as outras ficam', () => {
    const { u, keep, drop, mira } = mundo()
    const v = mergeEntities(u, keep.id, drop.id)!.universe
    expect(v.settings.tidyDismissed).toEqual([`ficha:${mira.id}`, 'grupo:nomes'])
  })

  it('segredo continua segredo, escondida na wiki continua escondida e a ficha não fica dentro dela mesma', () => {
    const { u, keep, drop, rua } = mundo()
    const secreto = patch(patch(u, 'entities', drop.id, { canon: 'secreto', wikiHidden: true, parentId: keep.id }), 'entities', keep.id, { parentId: drop.id })
    const out = mergeEntities(secreto, keep.id, drop.id)!.universe.entities.find((e) => e.id === keep.id)!
    expect(out.canon).toBe('secreto')
    expect(out.wikiHidden).toBe(true)
    expect(out.parentId).toBeNull()
    expect(mergeEntities(secreto, keep.id, drop.id)!.universe.entities.find((e) => e.id === rua.id)!.parentId).toBe(keep.id)
  })

  it('se a que fica estava dentro da que sai, vale o pai da que sai (o pai não se perde)', () => {
    const { u, keep, drop } = mundo()
    const [u2, reino] = insert(u, 'entities', draftEntity('lugar', 'Reino do Sal'))
    const v = patch(patch(u2, 'entities', keep.id, { parentId: drop.id }), 'entities', drop.id, { parentId: reino.id })
    const out = mergeEntities(v, keep.id, drop.id)!.universe.entities.find((e) => e.id === keep.id)!
    expect(out.parentId).toBe(reino.id)
  })

  it('campos: o que só a outra tinha vem; o que as duas têm e difere fica no fim da descrição', () => {
    const { u, keep, drop } = mundo()
    const campos = patch(
      patch(u, 'entities', keep.id, { fields: [{ key: 'Clima', value: 'frio' }, { key: 'Porto', value: '' }] }),
      'entities',
      drop.id,
      { fields: [{ key: 'clima', value: 'úmido' }, { key: 'Porto', value: 'sim' }, { key: 'Farol', value: 'alto' }] },
    )
    const out = mergeEntities(campos, keep.id, drop.id)!.universe.entities.find((e) => e.id === keep.id)!
    expect(out.fields.map((f) => `${f.key}=${f.value}`)).toEqual(['Clima=frio', 'Porto=sim', 'Farol=alto'])
    expect(out.description).toContain('clima: úmido')
  })

  it('listas: a lista da mesma opção do "Quem é" vira uma só, e as ligações dela trocam de lista', () => {
    const { u, keep, drop, mira } = mundo()
    const comListas = patch(
      patch(u, 'entities', keep.id, { lists: [{ id: 'LA', name: 'Moradores', accepts: [], shared: [{ key: 'Gosta', value: 'sal' }], definer: 'D1' }] }),
      'entities',
      drop.id,
      { lists: [{ id: 'LB', name: 'Povo', accepts: [], shared: [{ key: 'Gosta', value: 'mar' }, { key: 'Teme', value: 'fogo' }], definer: 'D1' }, { id: 'LC', name: 'Frotas', accepts: ['lugar'], shared: [] }] },
    )
    const [com, r] = insert(comListas, 'relations', { ...draftRelation(mira.id, drop.id, 'é'), listId: 'LB', role: 'moradora' })
    const out = mergeEntities(com, keep.id, drop.id)!.universe
    const ficha = out.entities.find((e) => e.id === keep.id)!
    expect(ficha.lists!.map((l) => l.id)).toEqual(['LA', 'LC'])
    expect(ficha.lists![0].shared).toEqual([{ key: 'Gosta', value: 'sal' }, { key: 'Teme', value: 'fogo' }])
    const rel = out.relations.find((x) => x.id === r.id)!
    expect([rel.toId, rel.listId]).toEqual([keep.id, 'LA'])
    expect(findRefs(out, 'LB')).toEqual([])
  })

  it('pedidos que não cabem: a mesma ficha dos dois lados ou uma que não existe', () => {
    const { u, keep } = mundo()
    expect(mergeEntities(u, keep.id, keep.id)).toBeNull()
    expect(mergeEntities(u, keep.id, 'nao-existe')).toBeNull()
    expect(mergeEntities(u, 'nao-existe', keep.id)).toBeNull()
  })

  it('usageOf conta o que a ficha tem pendurado (para a tela mostrar e sugerir quem fica)', () => {
    const { u, keep, drop } = mundo()
    expect(usageOf(u, drop.id)).toMatchObject({ relations: 4, scenes: 1, events: 1, facts: 1, knowledge: 1, maps: 1, sheets: 1, children: 1 })
    expect(usageTotal(usageOf(u, drop.id))).toBeGreaterThan(usageTotal(usageOf(u, keep.id)))
  })

  it('num universo alternativo, o que veio do original (derivedFrom) não é mexido e não impede a junção', () => {
    const { u, keep, drop } = mundo()
    const au = { ...u, derivedFrom: { ownerId: 'o', ownerEmail: '', universeId: 'u0', name: 'Original', at: '2026-01-01', items: { [drop.id]: 'resumo', [keep.id]: 'resumo' } } }
    const r = mergeEntities(au, keep.id, drop.id)!
    expect(r).not.toBeNull()
    expect(r.universe.derivedFrom).toBe(au.derivedFrom)
  })

  it('a ficha que sai vai para a Lixeira, e recuperar traz ela de volta com as ligações e cenas de antes', () => {
    const { u, keep, drop, mira, kaelEmDrop, scene } = mundo()
    const depois = track(u, mergeEntities(u, keep.id, drop.id)!.universe, null)
    expect(depois.trash).toHaveLength(1)
    expect(depois.trash[0].records.entities?.[0].id).toBe(drop.id)
    const volta = restoreTrash(depois, depois.trash[0].id, null)
    expect(volta.entities.some((e) => e.id === drop.id)).toBe(true)
    expect(volta.relations.find((r) => r.id === kaelEmDrop.id)!.toId).toBe(drop.id)
    expect(volta.scenes.find((s) => s.id === scene.id)!.presentIds).toEqual([keep.id, drop.id, mira.id])
  })

  it('recuperar da Lixeira tira o apelido e o texto que a outra ficha absorveu; se ela foi editada depois, o que foi escrito fica', () => {
    const { u, keep, drop } = mundo()
    const depois = track(u, mergeEntities(u, keep.id, drop.id)!.universe, null)
    const absorvida = depois.entities.find((e) => e.id === keep.id)!
    expect(absorvida.aliases).toContain(drop.name)

    const volta = restoreTrash(depois, depois.trash[0].id, null)
    const antes = u.entities.find((e) => e.id === keep.id)!
    expect(volta.entities.find((e) => e.id === keep.id)!.aliases).toEqual(antes.aliases)
    expect(volta.entities.find((e) => e.id === keep.id)!.description).toEqual(antes.description)

    // Editou o resumo depois de juntar: o resumo novo fica, e o apelido (que não foi mexido) sai.
    const editada = { ...depois, entities: depois.entities.map((e) => (e.id === keep.id ? { ...e, summary: 'Escrito depois' } : e)) }
    const volta2 = restoreTrash(editada, depois.trash[0].id, null)
    expect(volta2.entities.find((e) => e.id === keep.id)!.summary).toBe('Escrito depois')
  })

  it('exemplos de verdade: juntar qualquer par de fichas dos universos de exemplo nunca deixa um id solto', async () => {
    for (const kind of ['oz', 'ostria', 'alienista'] as const) {
      const base = await sampleFor(kind === 'oz' ? null : kind)
      // Mais de 40 combinações: as primeiras fichas de cada tipo, entre si e com as mais citadas.
      const ids = base.entities.map((e) => e.id)
      const pares: [string, string][] = []
      for (let i = 0; i < Math.min(ids.length, 9); i++) for (let j = i + 1; j < Math.min(ids.length, 9); j++) pares.push([ids[i], ids[j]], [ids[j], ids[i]])
      for (const [keep, drop] of pares) {
        const r = mergeEntities(base, keep, drop)
        expect(r, `${kind}: ${keep} ← ${drop}`).not.toBeNull()
        expect(findRefs(r!.universe, drop), `${kind}: sobrou referência`).toEqual([])
        expect(r!.universe.entities).toHaveLength(base.entities.length - 1)
      }
    }
  })
})

describe('juntar fichas e quem fala (novela)', () => {
  it('a marca de quem fala segue a ficha que fica', () => {
    let w = createUniverse('Vozes')
    const [a, ana] = insert(w, 'entities', draftEntity('personagem', 'Ana'))
    const [b, anna] = insert(a, 'entities', draftEntity('personagem', 'Anna'))
    w = b
    const [withStory, story] = addStory(w, 'Livro')
    const [withScene, sc] = addScene(withStory, story.id, 'Cena')
    const doc = { type: 'doc', content: [{ type: 'paragraph', attrs: { fala: anna.id }, content: [{ type: 'text', text: '— Oi.' }] }] }
    const v = mergeEntities(updateScene(withScene, sc.id, { doc } as never), ana.id, anna.id)!.universe
    expect(JSON.stringify(v.scenes.find((s) => s.id === sc.id)!.doc)).toContain(`"fala":"${ana.id}"`)
  })
})
