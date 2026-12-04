import { describe, expect, it } from 'vitest'
import { ostriaUniverse as sampleUniverse } from '../model/sampleOstria'
import { addScene, createUniverse, patch, removeScene, updateScene } from '../model/universe'
import { clashNotice, mergeUniverse } from './merge'
import { readerCopy } from './readerCopy'

describe('mergeUniverse', () => {
  const [base, scene] = addScene(createUniverse('Ostria'), null, 'Cena 1')
  const [withTwo, second] = addScene(base, null, 'Cena 2')

  it('junta mudanças em registros diferentes', () => {
    const mine = updateScene(withTwo, scene.id, { synopsis: 'minha' })
    const doc = { type: 'doc' as const, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Kael chegou.' }] }] }
    const theirs = updateScene(withTwo, second.id, { synopsis: 'dele', doc })
    const r = mergeUniverse(withTwo, mine, theirs, 'Bia')
    expect(r.universe.scenes.map((s) => s.synopsis)).toEqual(['minha', 'dele'])
    expect(r.copies).toEqual([])
    expect(r.changedScenes).toEqual([second.id])
  })

  it('mexeram no mesmo registro: fica o meu e o outro vira cópia', () => {
    const mine = updateScene(withTwo, scene.id, { title: 'Minha' })
    const theirs = updateScene(withTwo, scene.id, { title: 'Dela' })
    const r = mergeUniverse(withTwo, mine, theirs, 'Bia')
    expect(r.universe.scenes.map((s) => s.title)).toEqual(['Minha', 'Dela (versão de Bia)', 'Cena 2'])
    expect(r.copies).toEqual(['Dela'])
  })

  const texto = (t: string) => ({ type: 'doc' as const, content: [{ type: 'paragraph', content: [{ type: 'text', text: t }] }] })

  it('mesma cena, campos diferentes: junta campo a campo, sem cópia', () => {
    const mine = updateScene(withTwo, scene.id, { synopsis: 'minha sinopse' })
    const theirs = updateScene(withTwo, scene.id, { notes: 'nota dela', doc: texto('Kael chegou.'), text: 'Kael chegou.' })
    const r = mergeUniverse(withTwo, mine, theirs, 'Bia')
    expect(r.universe.scenes).toHaveLength(2)
    const s = r.universe.scenes[0]
    expect([s.synopsis, s.notes, s.text]).toEqual(['minha sinopse', 'nota dela', 'Kael chegou.'])
    expect(r.copies).toEqual([])
    expect(r.versions).toEqual([])
  })

  it('o mesmo texto mudou dos dois lados: fica o meu e o dela vira versão da cena, não cena nova', () => {
    const mine = updateScene(withTwo, scene.id, { doc: texto('Do meu jeito.'), text: 'Do meu jeito.' })
    const theirs = updateScene(withTwo, scene.id, { doc: texto('Do jeito dela.'), text: 'Do jeito dela.', synopsis: 'sinopse dela' })
    const r = mergeUniverse(withTwo, mine, theirs, 'Bia')
    expect(r.universe.scenes).toHaveLength(2)
    const s = r.universe.scenes[0]
    expect(s.text).toBe('Do meu jeito.')
    expect(s.synopsis).toBe('sinopse dela')
    expect(s.versions).toHaveLength(1)
    expect(s.versions[0].text).toBe('Do jeito dela.')
    expect(s.versions[0].name).toMatch(/^Versão de Bia/)
    expect(r.versions).toEqual(['Cena 1'])
    expect(r.copies).toEqual([])
    // O meu texto não mudou: o editor aberto não precisa recarregar.
    expect(r.changedScenes).not.toContain(scene.id)
  })

  it('as versões e os comentários das duas pontas se somam, sem repetir', () => {
    const v = (id: string, name: string) => ({ id, name, at: '2026-01-01T00:00:00.000Z', doc: texto(name), text: name })
    const mine = updateScene(withTwo, scene.id, { versions: [v('v1', 'A'), v('v2', 'B')] })
    const theirs = updateScene(withTwo, scene.id, { versions: [v('v1', 'A'), v('v3', 'C')] })
    const r = mergeUniverse(withTwo, mine, theirs, 'Bia')
    expect(r.universe.scenes[0].versions.map((x) => x.id)).toEqual(['v1', 'v2', 'v3'])
    expect(r.copies).toEqual([])
  })

  it('sinopse mudada dos dois lados continua virando cópia (não há onde guardar o outro)', () => {
    const mine = updateScene(withTwo, scene.id, { synopsis: 'minha' })
    const theirs = updateScene(withTwo, scene.id, { synopsis: 'dela' })
    const r = mergeUniverse(withTwo, mine, theirs, 'Bia')
    expect(r.universe.scenes.map((x) => x.synopsis)).toEqual(['minha', 'dela', ''])
    expect(r.copies).toEqual(['Cena 1'])
    expect(r.versions).toEqual([])
  })

  it('apagado de um lado só some se o outro não mexeu', () => {
    const theirs = removeScene(withTwo, second.id)
    expect(mergeUniverse(withTwo, withTwo, theirs, 'Bia').universe.scenes).toHaveLength(1)
    const mine = updateScene(withTwo, second.id, { synopsis: 'mexi' })
    expect(mergeUniverse(withTwo, mine, theirs, 'Bia').universe.scenes).toHaveLength(2)
    expect(mergeUniverse(withTwo, theirs, mine, 'Bia').universe.scenes).toHaveLength(2)
  })

  it('campos do universo: vale o lado que mudou', () => {
    const theirs = { ...withTwo, name: 'Ostria Nova' }
    const r = mergeUniverse(withTwo, withTwo, theirs, 'Bia')
    expect(r.universe.name).toBe('Ostria Nova')
    expect(mergeUniverse(withTwo, withTwo, withTwo, 'Bia').unchanged).toBe(true)
  })

  it('registros novos dos dois lados entram', () => {
    const [mine] = addScene(withTwo, null, 'Minha nova')
    const [theirs] = addScene(withTwo, null, 'Nova dela')
    expect(mergeUniverse(withTwo, mine, theirs, 'Bia').universe.scenes.map((s) => s.title)).toEqual(['Cena 1', 'Cena 2', 'Minha nova', 'Nova dela'])
  })
})

describe('histórico na junção', () => {
  const h = (id: string, at: string, over: Record<string, unknown> = {}) => ({ id, action: 'editou' as const, kind: 'scenes', recordId: 'r', label: id, at, since: at, by: 'ana', before: null, ...over })
  const base = createUniverse('Ostria')
  const com = (history: ReturnType<typeof h>[]) => ({ ...base, history })

  it('une as entradas dos dois lados, do mais novo para o mais velho, sem cópia', () => {
    const mine = com([h('a3', '2026-01-03T00:00:00Z'), h('a1', '2026-01-01T00:00:00Z')])
    const theirs = com([h('b2', '2026-01-02T00:00:00Z', { via: 'celular' }), h('a1', '2026-01-01T00:00:00Z')])
    const r = mergeUniverse(com([h('a1', '2026-01-01T00:00:00Z')]), mine, theirs, 'Bia')
    expect(r.universe.history.map((x) => x.id)).toEqual(['a3', 'b2', 'a1'])
    expect(r.copies).toEqual([])
  })
  it('a mesma entrada juntada nos dois lados vale uma vez só (a mais recente), e não vira cópia', () => {
    const velha = h('x', '2026-01-01T10:00:00Z', { label: 'antes' })
    const mine = com([h('x', '2026-01-01T10:05:00Z', { label: 'daqui' })])
    const theirs = com([h('x', '2026-01-01T10:09:00Z', { label: 'de lá' })])
    const r = mergeUniverse(com([velha]), mine, theirs, 'Bia')
    expect(r.universe.history).toHaveLength(1)
    expect(r.universe.history[0]).toMatchObject({ label: 'de lá' })
    expect(r.copies).toEqual([])
  })
})

describe('clashNotice', () => {
  it('a mesma conta é "outro aparelho", e diz onde ficou o que sobrou', () => {
    expect(clashNotice({ copies: [], versions: ['A chegada'] }, 'outro aparelho')).toBe(
      'Você mexeu aqui e em outro aparelho: “A chegada”. O texto de outro aparelho ficou guardado nas Versões da cena.',
    )
    expect(clashNotice({ copies: ['Kael', 'Lia'], versions: [] }, 'Bia')).toContain('Você e Bia mexeram no mesmo lugar: 2 itens.')
    expect(clashNotice({ copies: ['Kael'], versions: ['A chegada'] }, 'Bia')).toContain('nos outros itens')
  })
})

describe('readerCopy', () => {
  const u = sampleUniverse()
  it('sem segredos: tira fichas secretas, o que liga a elas e os trechos [segredo]', () => {
    const secret = u.entities.filter((e) => e.canon === 'secreto')
    expect(secret.length).toBeGreaterThan(0)
    const r = readerCopy(u, false)
    const ids = new Set(secret.map((e) => e.id))
    expect(r.entities.some((e) => ids.has(e.id))).toBe(false)
    expect(r.relations.some((x) => ids.has(x.fromId) || ids.has(x.toId) || x.via.some((v) => ids.has(v.entityId)))).toBe(false)
    expect(JSON.stringify(r)).not.toMatch(/\[segredo\]/i)
    expect(r.inbox).toEqual([])
  })

  it('com segredos: mantém tudo, menos a Inbox e as chaves do Codex', () => {
    const shared = patch(u, 'groups', u.groups[0].id, { share: { id: crypto.randomUUID(), key: 'chave' } })
    const r = readerCopy(shared, true)
    expect(r.entities).toHaveLength(u.entities.length)
    expect(r.groups.every((g) => g.share === null)).toBe(true)
  })
})
