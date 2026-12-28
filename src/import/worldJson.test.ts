import { describe, expect, it } from 'vitest'
import { ostriaUniverse } from '../model/sampleOstria'
import { sampleOf } from '../model/sample'
import { docText } from '../model/sceneText'
import type { Universe } from '../model/schema'
import { addScene, addStory, createUniverse, draftEntity, draftRelation, insert, patch, sceneTitle, updateScene } from '../model/universe'
import { listsOf } from '../model/lists'
import { storedFile } from '../model/stored'
import { definerListIds, definersOf, whoIs } from '../logic/definers'
import { applyWorldJson, emptyWorldReport, exportWorldJson, kindOf, parseWorldText, readWorldJson, sceneDocIn, sceneTextOut, worldJsonModel, worldJsonPrompt } from './worldJson'

const roundTrip = (data: unknown) => JSON.parse(JSON.stringify(data))

describe('o mundo em JSON', () => {
  it('baixar e trazer num universo vazio dá o mesmo mundo: fichas, ligações, "fica em" e linha do tempo', () => {
    const o = ostriaUniverse()
    const plan = readWorldJson(roundTrip(exportWorldJson(o)))!
    expect(plan).not.toBeNull()
    const { universe: u, report } = applyWorldJson(createUniverse('Novo'), plan)
    expect(report.created).toBe(o.entities.length)
    expect(u.entities.map((e) => e.name).sort()).toEqual(o.entities.map((e) => e.name).sort())
    expect(report.relations).toBe(o.relations.length)
    expect(report.events).toBe(o.events.length)
    expect(report.unknown).toEqual([])
    // "Fica em", segredos, tipos e campos chegam iguais.
    const nameOf = (x: typeof o, id: string | null) => x.entities.find((e) => e.id === id)?.name ?? null
    for (const e of o.entities) {
      const back = u.entities.find((x) => x.name === e.name)!
      expect(back.kind).toBe(e.kind)
      expect(back.canon === 'secreto').toBe(e.canon === 'secreto')
      expect(nameOf(u, back.parentId)).toBe(nameOf(o, e.parentId))
      expect(back.fields.filter((f) => f.value.trim()).map((f) => [f.key, f.value])).toEqual(e.fields.filter((f) => f.value.trim()).map((f) => [f.key, f.value]))
    }
    const rel = (x: typeof o) => x.relations.map((r) => `${nameOf(x, r.fromId)}|${r.type}|${nameOf(x, r.toId)}|${r.canon}`).sort()
    expect(rel(u)).toEqual(rel(o))
  })

  it('trazer de volta no mesmo universo não repete nada', () => {
    const o = ostriaUniverse()
    const { universe, report } = applyWorldJson(o, readWorldJson(roundTrip(exportWorldJson(o)))!)
    expect(report).toEqual({ ...emptyWorldReport(), items: expect.any(Array), same: o.entities.length })
    expect(universe.entities).toHaveLength(o.entities.length)
    expect(universe.relations).toHaveLength(o.relations.length)
  })

  it('o que já existe só ganha o que falta: texto escrito nunca é trocado', () => {
    let u = createUniverse('T')
    ;[u] = insert(u, 'entities', { ...draftEntity('personagem', 'Mira'), summary: 'Escrito por mim.', fields: [{ key: 'Idade', value: '' }] })
    const plan = readWorldJson({ fichas: [{ nome: 'mira', tipo: 'personagem', resumo: 'Da IA.', descricao: 'Nova descrição.', apelidos: ['A Faroleira'], campos: { Idade: '19', Olhos: 'cinza' } }] })!
    const { universe, report } = applyWorldJson(u, plan)
    expect(report.enriched).toBe(1)
    const mira = universe.entities[0]
    expect(mira.summary).toBe('Escrito por mim.')
    expect(mira.description).toBe('Nova descrição.')
    expect(mira.aliases).toEqual(['A Faroleira'])
    expect(mira.fields.map((f) => [f.key, f.value])).toEqual([
      ['Idade', '19'],
      ['Olhos', 'cinza'],
    ])
    // O apelido novo também serve para achar a ficha.
    const again = applyWorldJson(universe, readWorldJson({ ligacoes: [{ de: 'A Faroleira', para: 'Mira', tipo: 'é' }] })!)
    expect(again.report.relations).toBe(0)
  })

  it('aceita o que uma IA costuma escrever (em inglês, anos em texto) e avisa dos nomes que não existem', () => {
    const plan = readWorldJson({
      entities: [
        { name: 'Arin', type: 'Character', role: 'antagonist', description: 'Um mago.', fields: [{ key: 'Age', value: 40 }] },
        { name: 'Torre Negra', kind: 'Location', parent: 'Vale' },
        { name: 'Vale', type: 'Região' },
        { name: 'Navio Fantasma', type: 'Navio' },
      ],
      relations: [
        { from: 'Arin', to: 'Torre Negra', type: 'mora em', since: '1200' },
        { from: 'Arin', to: 'Ninguém', type: 'odeia' },
      ],
      events: [
        { title: 'A queda', year: '1250 d.R.', characters: ['Arin', 'Fulano'], place: 'Vale', causes: ['A chegada'] },
        { title: 'A chegada', year: -3 },
        { title: 'Sem ano' },
      ],
    })!
    const { universe: u, report } = applyWorldJson(createUniverse('T'), plan)
    expect(report).toMatchObject({ created: 4, relations: 1, events: 2 })
    expect(report.unknown.sort()).toEqual(['Fulano', 'Ninguém'])
    const arin = u.entities.find((e) => e.name === 'Arin')!
    expect([arin.kind, arin.role, arin.fields[0].value]).toEqual(['personagem', 'antagonista', '40'])
    expect(u.entities.find((e) => e.name === 'Torre Negra')!.kind).toBe('lugar')
    expect(u.entities.find((e) => e.name === 'Navio Fantasma')!.kind).toBe('Navio')
    expect(u.entities.find((e) => e.name === 'Torre Negra')!.parentId).toBe(u.entities.find((e) => e.name === 'Vale')!.id)
    const r = u.relations[0]
    expect([r.type, r.scope.kind, r.scope.fromYear]).toEqual(['mora em', 'periodo', 1200])
    const queda = u.events.find((e) => e.title === 'A queda')!
    expect(queda.year).toBe(1250)
    expect(queda.causes).toEqual([u.events.find((e) => e.title === 'A chegada')!.id])
  })

  it('um backup do Papirus traz o mundo dele; o que não é mundo fica para os outros formatos', () => {
    const o = ostriaUniverse()
    const plan = readWorldJson(roundTrip(storedFile(o)))!
    expect(plan.fromBackup).toBe(true)
    expect(plan.fichas).toHaveLength(o.entities.length)
    expect(readWorldJson([{ name: 'x' }])).toBeNull()
    expect(readWorldJson({ data: [{ name: 'Kanka' }] })).toBeNull()
    expect(readWorldJson(roundTrip(storedFile(addScene(createUniverse('Vazio'), null)[0])))).toBeNull()
  })

  it('tipos: pelo id, pelo nome, por palavras, um tipo próprio já usado ou o texto como veio', () => {
    let u = createUniverse('T')
    ;[u] = insert(u, 'entities', draftEntity('Nave', 'X'))
    expect(kindOf('Facção', u)).toBe('faccao')
    expect(kindOf('Sistema de magia', u)).toBe('magia')
    expect(kindOf('nave', u)).toBe('Nave')
    expect(kindOf('creature', u)).toBe('especie')
    expect(kindOf('Profecia', u)).toBe('documento')
    expect(kindOf('Bolo', u)).toBe('Bolo')
  })

  it('o pedido para a IA traz o formato e os nomes que já existem, sem os segredos', () => {
    const o = ostriaUniverse()
    const text = worldJsonPrompt(o)
    expect(text).toContain('"formato": "papirus-mundo"')
    const secret = o.entities.find((e) => e.canon === 'secreto')
    const open = o.entities.find((e) => e.canon !== 'secreto')!
    expect(text).toContain(open.name)
    const listed = text.split('sem repetir): ')[1].replace(/\.$/, '').split(', ')
    expect(listed).toContain(open.name)
    if (secret) expect(listed).not.toContain(secret.name)
  })

  it('Terra de Oz inteira: histórias e cenas (com o texto), "Quem é", listas, pistas, fatos, quem sabe, bestiário e tabelas', async () => {
    const o = await sampleOf('oz')
    const plan = readWorldJson(roundTrip(exportWorldJson(o)))!
    const { universe: u, report } = applyWorldJson(createUniverse('Novo'), plan)
    expect(report.unknown).toEqual([])
    expect([report.stories, report.scenes, report.seeds, report.facts, report.knowledge, report.monsters, report.tables]).toEqual([
      o.stories.length,
      o.scenes.length,
      o.seeds.length,
      o.facts.length,
      o.knowledge.length,
      o.monsters.length,
      o.tables.length,
    ])
    const n = (x: Universe, id: string | null | undefined) => x.entities.find((e) => e.id === id)?.name ?? ''
    const story = (x: Universe, id: string | null) => x.stories.find((s) => s.id === id)?.title ?? ''
    const sc = (x: Universe, id: string | null | undefined) => {
      const s = x.scenes.find((y) => y.id === id)
      return s ? `${story(x, s.storyId)}/${sceneTitle(s)}` : ''
    }
    const flat = (t: string) => t.replace(/\s+/g, ' ').trim()
    const same = <T>(f: (x: Universe) => T[]) => expect(f(u).map(String).sort()).toEqual(f(o).map(String).sort())

    // Cenas: na mesma história, na mesma ordem, com o mesmo texto e o mesmo elenco.
    same((x) => x.scenes.map((s) => [story(x, s.storyId), s.title, s.synopsis, s.status, n(x, s.povId), n(x, s.placeId), s.presentIds.map((id) => n(x, id)).sort(), s.date?.year, flat(s.text)].join('|')))
    for (const st of o.stories) {
      const order = (x: Universe) => x.scenes.filter((s) => story(x, s.storyId) === st.title).sort((a, b) => a.order - b.order).map((s) => s.title)
      expect(order(u)).toEqual(order(o))
    }
    // "Quem é": os itens, o que cada um é e o que herda.
    expect(definersOf(u).map((d) => [d.name, d.kind, d.appliesTo])).toEqual(definersOf(o).map((d) => [d.name, d.kind, d.appliesTo]))
    same((x) => x.entities.flatMap((e) => whoIs(x, e).map((w) => [e.name, w.definer.name, w.option?.name, w.traits.map((t) => `${t.key}=${t.value}/${t.exception}`).join(',')].join('|'))))
    // Listas (fora as do "Quem é") e quem está nelas, com o papel.
    same((x) => x.entities.flatMap((e) => listsOf(e).filter((l) => !definerListIds(x).has(l.id)).map((l) => [e.name, l.name, l.accepts.join(','), l.shared.map((s) => s.key + s.value).join(',')].join('|'))))
    const listName = (x: Universe, toId: string, listId?: string) => listsOf(x.entities.find((e) => e.id === toId)).find((l) => l.id === listId)?.name ?? ''
    same((x) =>
      x.relations.map((r) =>
        [n(x, r.fromId), r.type, n(x, r.toId), r.canon, r.note, listName(x, r.toId, r.listId), r.role ?? '', r.scope.kind, r.scope.fromYear, r.scope.toYear, r.scope.storyIds.map((id) => story(x, id)).join(','), r.scope.sceneIds.map((id) => sc(x, id)).join(','), r.via.map((v) => n(x, v.entityId) + v.role).join(',')].join('|'),
      ),
    )
    // Idioma, festas e "No jogo".
    same((x) => x.entities.map((e) => JSON.stringify([e.name, e.language ?? null, (e.feasts ?? []).map((f) => [f.name, f.month, f.day, f.about]), e.game ?? null])))
    // Pistas, fatos e quem sabe.
    same((x) => x.seeds.map((s) => [s.title, s.kind, s.status, s.description, sc(x, s.setupSceneId), sc(x, s.payoffSceneId), s.entityIds.map((id) => n(x, id)).sort(), s.clues.map((c) => c.text + sc(x, c.sceneId))].join('|')))
    const fact = (x: Universe, id: string) => {
      const f = x.facts.find((y) => y.id === id)!
      return [n(x, f.subjectId), f.predicate, f.value, n(x, f.objectId), n(x, f.speakerId), sc(x, f.sourceSceneId), f.quote, f.canon].join('|')
    }
    same((x) => x.facts.map((f) => fact(x, f.id)))
    same((x) => x.knowledge.map((k) => [n(x, k.holderId), fact(x, k.factId), k.state, sc(x, k.sinceSceneId)].join('|')))
    same((x) => x.monsters.map((m) => JSON.stringify([m.name, m.hp, m.defense, m.initiative, m.attacks.map((a) => [a.name, a.bonus, a.damage, a.critical]), n(x, m.entityId), m.type ?? null, m.traits ?? null])))
    same((x) => x.tables.map((t) => `${t.name}|${t.entries.join(',')}`))
  })

  it('Terra de Oz trazida de volta nela mesma não muda nada', async () => {
    const o = await sampleOf('oz')
    const { universe, report } = applyWorldJson(o, readWorldJson(roundTrip(exportWorldJson(o)))!)
    expect(report).toEqual({ ...emptyWorldReport(), items: expect.any(Array), same: o.entities.length })
    expect(universe).toBe(o)
  })

  it('um roteiro de IA: histórias, cenas, "Quem é" com herança, mistério com pista na cena e fato que alguém suspeita', () => {
    const plan = readWorldJson({
      entities: [
        { name: 'Mira', type: 'personagem', whoIs: { Espécie: 'Tritã' }, exceptions: ['Pele'] },
        { name: 'Tritã', type: 'especie', passa: { Pele: 'escamas', Fôlego: 'longo' } },
        { name: 'Porto Sal', type: 'lugar' },
        { name: 'Ordem da Maré', type: 'faccao', lists: [{ name: 'Conselho', accepts: ['personagem'] }] },
      ],
      relations: [{ from: 'Mira', to: 'Ordem da Maré', list: 'Conselho', role: 'líder' }],
      stories: [
        {
          title: 'O Farol Apagado',
          synopsis: 'Quem apagou o farol?',
          scenes: [
            { title: 'A noite da maré', pov: 'Mira', place: 'Porto Sal', characters: ['Mira', 'Kael'], status: 'Em revisão', text: 'O farol _apagou_.\nTudo escuro.\n\n---\n\nDe manhã, a areia.' },
            { title: 'O bilhete', synopsis: 'Mira acha o bilhete.' },
          ],
        },
      ],
      mysteries: [{ question: 'Quem apagou o farol?', clues: ['O selo no bilhete', { text: 'A lanterna quebrada', scene: 'O bilhete' }], setup: 'A noite da maré' }],
      facts: [{ subject: 'Ordem da Maré', predicate: 'apagou', value: 'o farol', secret: true, knownBy: [{ who: 'Mira', state: 'suspects', since: 'O Farol Apagado › O bilhete' }] }],
      bestiary: [{ name: 'Enguia da névoa', hp: '12', ac: 13, attacks: [{ name: 'Mordida', toHit: '+4', damage: '1d6+2' }], entity: 'Tritã' }],
      tables: [{ name: 'Rumores do porto', entries: ['A Ordem mente', 'O farol tem dono'] }],
    })!
    const { universe: u, report } = applyWorldJson(createUniverse('T'), plan)
    expect(report).toMatchObject({ created: 4, stories: 1, scenes: 2, seeds: 1, facts: 1, knowledge: 1, monsters: 1, tables: 1, relations: 1 })
    expect(report.unknown).toEqual(['Kael'])
    const id = (name: string) => u.entities.find((e) => e.name === name)!.id
    const mira = u.entities.find((e) => e.name === 'Mira')!
    // Mira é Tritã: herda o fôlego; a pele é exceção (o campo existe, vazio).
    const [espécie] = whoIs(u, mira)
    expect([espécie.definer.name, espécie.option?.name]).toEqual(['Espécie', 'Tritã'])
    expect(espécie.traits.map((t) => [t.key, t.value, t.exception])).toEqual([
      ['Pele', 'escamas', ''],
      ['Fôlego', 'longo', null],
    ])
    // Na lista "Conselho" da Ordem, como líder.
    const r = u.relations.find((x) => x.fromId === id('Mira') && x.toId === id('Ordem da Maré'))!
    expect([listsOf(u.entities.find((e) => e.id === r.toId)).find((l) => l.id === r.listId)?.name, r.role, r.type]).toEqual(['Conselho', 'líder', 'faz parte de'])
    // A cena: na história, com ponto de vista, lugar, quem está, situação e o texto (itálico, quebra de linha e separador).
    const [noite, bilhete] = [...u.scenes].sort((a, b) => a.order - b.order)
    expect(u.stories.map((s) => [s.title, s.synopsis])).toEqual([['O Farol Apagado', 'Quem apagou o farol?']])
    expect([noite.storyId, noite.povId, noite.placeId, noite.presentIds, noite.status]).toEqual([u.stories[0].id, id('Mira'), id('Porto Sal'), [id('Mira')], 'revisao'])
    expect(noite.text).toBe('O farol apagou.\nTudo escuro.\n\n\n\nDe manhã, a areia.')
    expect(sceneTextOut(noite.doc)).toBe('O farol _apagou_.\nTudo escuro.\n\n---\n\nDe manhã, a areia.')
    // O mistério: preparado na primeira cena, com uma pista na segunda.
    const seed = u.seeds[0]
    expect([seed.kind, seed.title, seed.setupSceneId, seed.clues.map((c) => [c.text, c.sceneId])]).toEqual([
      'misterio',
      'Quem apagou o farol?',
      noite.id,
      [
        ['O selo no bilhete', null],
        ['A lanterna quebrada', bilhete.id],
      ],
    ])
    // O fato é segredo, e Mira suspeita dele desde "O bilhete".
    const f = u.facts[0]
    expect([f.subjectId, f.predicate, f.value, f.canon]).toEqual([id('Ordem da Maré'), 'apagou', 'o farol', 'secreto'])
    expect(u.knowledge.map((k) => [k.holderId, k.factId, k.state, k.sinceSceneId])).toEqual([[id('Mira'), f.id, 'suspeita', bilhete.id]])
    const m = u.monsters[0]
    expect([m.name, m.hp, m.defense, m.entityId, m.attacks.map((a) => [a.name, a.bonus, a.damage])]).toEqual(['Enguia da névoa', 12, 13, id('Tritã'), [['Mordida', 4, '1d6+2']]])
    expect(u.tables[0].entries).toEqual(['A Ordem mente', 'O farol tem dono'])
  })

  it('cena que já existe só ganha o que falta: o texto escrito fica', () => {
    let u = createUniverse('T')
    let st
    ;[u, st] = addStory(u, 'Livro')
    let s
    ;[u, s] = addScene(u, st.id, 'A noite')
    u = updateScene(u, s.id, { doc: sceneDocIn('Escrito por mim.'), text: 'Escrito por mim.' })
    const { universe, report } = applyWorldJson(u, readWorldJson({ historias: [{ titulo: 'livro', cenas: [{ titulo: 'A Noite', texto: 'Da IA.', sinopse: 'Resumo.' }, { titulo: 'Depois' }] }] })!)
    expect(report).toMatchObject({ stories: 0, scenes: 1, filled: 1 })
    const noite = universe.scenes.find((x) => x.id === s.id)!
    expect([noite.text, noite.synopsis]).toEqual(['Escrito por mim.', 'Resumo.'])
    expect(universe.scenes.filter((x) => x.storyId === st.id).map((x) => x.title)).toEqual(['A noite', 'Depois'])
  })

  it('o texto da cena vai e volta igual (citação e lista viram parágrafos)', () => {
    const doc = {
      type: 'doc',
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: 'Disse ' }, { type: 'text', text: 'baixinho', marks: [{ type: 'italic' }] }, { type: 'hardBreak' }, { type: 'text', text: 'e foi.' }] },
        { type: 'horizontalRule' },
        { type: 'blockquote', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Citação.' }] }] },
        { type: 'paragraph' },
      ],
    }
    const text = sceneTextOut(doc as never)
    expect(text).toBe('Disse _baixinho_\ne foi.\n\n---\n\nCitação.')
    expect(docText(sceneDocIn(text)).replace(/\s+/g, ' ')).toBe(docText(doc as never).replace(/\s+/g, ' ').trim())
  })

  it('o que o leitor só conhece a partir de uma cena continua assim ao levar o mundo (nada vira spoiler)', () => {
    let u = createUniverse('T')
    let st
    ;[u, st] = addStory(u, 'Livro')
    let cena
    ;[u, cena] = addScene(u, st.id, 'A revelação')
    let rei, mascara, filho
    ;[u, rei] = insert(u, 'entities', draftEntity('personagem', 'Rei Oculto'))
    ;[u, mascara] = insert(u, 'entities', draftEntity('personagem', 'Conselheiro'))
    ;[u, filho] = insert(u, 'entities', draftEntity('personagem', 'Príncipe'))
    u = patch(u, 'entities', rei.id, { reveal: { sceneId: cena.id } })
    let r
    ;[u, r] = insert(u, 'relations', draftRelation(filho.id, rei.id, 'filho de'))
    u = patch(u, 'relations', r.id, { reveal: { sceneId: cena.id, maskId: mascara.id } })
    const file = roundTrip(exportWorldJson(u))
    expect(file.fichas.find((f: { nome: string }) => f.nome === 'Rei Oculto').revelaEm).toBe('A revelação')
    expect(file.ligacoes[0]).toMatchObject({ revelaEm: 'A revelação', mascara: 'Conselheiro' })
    const { universe: v, report } = applyWorldJson(createUniverse('Outro'), readWorldJson(file)!)
    expect(report.unknown).toEqual([])
    const scene = v.scenes.find((x) => x.title === 'A revelação')!
    expect(v.entities.find((e) => e.name === 'Rei Oculto')!.reveal).toEqual({ sceneId: scene.id })
    expect(v.relations[0].reveal).toEqual({ sceneId: scene.id, maskId: v.entities.find((e) => e.name === 'Conselheiro')!.id })
  })

  it('um campo chamado "constructor" não some', () => {
    const plan = readWorldJson({ fichas: [{ nome: 'X', tipo: 'conceito', campos: { constructor: 'a', toString: 'b', Cor: 'azul' } }] })!
    const { universe: u } = applyWorldJson(createUniverse('T'), plan)
    expect(u.entities[0].fields.map((f) => [f.key, f.value])).toEqual([
      ['constructor', 'a'],
      ['toString', 'b'],
      ['Cor', 'azul'],
    ])
    expect(exportWorldJson(u).fichas[0].campos).toEqual({ constructor: 'a', toString: 'b', Cor: 'azul' })
  })

  it('o modelo para baixar traz o formato inteiro, é lido sem erro e cria o mundinho de exemplo', () => {
    const model = roundTrip(worldJsonModel())
    expect(model['_leia-me'].length).toBeGreaterThan(0)
    const plan = readWorldJson(model)!
    expect(plan).not.toBeNull()
    const { universe: u, report } = applyWorldJson(createUniverse('Novo'), plan)
    // Tudo o que o modelo cita existe nele: nada fica de fora.
    expect(report.unknown).toEqual([])
    expect(report).toMatchObject({ created: 5, relations: 1, events: 1, stories: 1, scenes: 2, seeds: 1, facts: 1, knowledge: 1, monsters: 1, tables: 1 })
    expect(report.whoIs).toBeGreaterThan(0)
    // Mira é Tritã, e o que a espécie passa chega nela.
    const mira = u.entities.find((e) => e.name === 'Mira')!
    expect(whoIs(u, mira)[0].traits.map((t) => t.key)).toEqual(['Pele'])
    // Trazer o modelo de novo não repete nada.
    expect(applyWorldJson(u, plan).report).toEqual({ ...emptyWorldReport(), items: expect.any(Array), same: 5 })
  })

  it('lê o JSON como a IA responde: com a cerca de código, texto em volta e vírgula sobrando; cortado ou com erro, diz o quê', () => {
    const json = '{"fichas": [{"nome": "Mira", "resumo": "a, }"},]}'
    const ok = parseWorldText(`Aqui está o seu mundo:\n\n\`\`\`json\n${json}\n\`\`\`\n\nQuer que eu continue?`)
    expect(ok).toEqual({ ok: true, data: { fichas: [{ nome: 'Mira', resumo: 'a, }' }] } })
    expect(parseWorldText('\uFEFF{"fichas": []}')).toEqual({ ok: true, data: { fichas: [] } })
    // A resposta parou no meio (limite da IA): com ou sem a cerca.
    expect(parseWorldText('```json\n{"fichas": [{"nome": "Mira"}, {"nome": "Ka')).toEqual({ ok: false, problem: 'cortado' })
    expect(parseWorldText('{"fichas": [{"nome": "Mira"}, {"nome": "Kael"}')).toEqual({ ok: false, problem: 'cortado' })
    // Um erro de verdade: diz a linha.
    expect(parseWorldText('{\n  "fichas": [\n    {"nome": "Mira" "tipo": "personagem"}\n  ]\n}')).toMatchObject({ ok: false, problem: 'invalido', line: 3 })
    // Dentro da cerca, com a conversa antes: a linha é a do texto colado.
    expect(parseWorldText('Aqui está:\n```json\n{\n  "fichas": [\n    {"nome": "Mira" "tipo": "personagem"},\n  ]\n}\n```')).toMatchObject({ ok: false, problem: 'invalido', line: 5 })
    expect(parseWorldText('sem json nenhum')).toEqual({ ok: false, problem: 'invalido' })
  })

  it('nomes citados sem ficha: criando, nascem só com o nome (o tipo vem de onde aparecem) e nada fica de fora', () => {
    const plan = readWorldJson({
      fichas: [
        { nome: 'Mira', tipo: 'personagem' },
        { nome: 'Porto Sal', tipo: 'lugar', ficaEm: 'Ostria' },
      ],
      ligacoes: [
        { de: 'Mira', para: 'Ordem da Maré', tipo: 'membro de' },
        { de: 'Kael', para: 'Mira', tipo: 'irmão de' },
        { de: 'Kael', para: 'Ordem da Maré', tipo: 'membro de' },
        { de: 'Porto Sal', para: 'Tratado do Sal', tipo: 'assinou' },
      ],
      historias: [{ titulo: 'O Farol', cenas: [{ titulo: 'A noite', presentes: ['Mira', 'Kael', 'Velha Ana'] }] }],
      fatos: [{ sobre: 'Kael', fato: 'é', valor: 'espião', quemSabe: [{ quem: 'Mira' }, { quem: 'Velha Ana' }] }],
    })!
    // Sem criar: o aviso diz quem falta (os mais citados primeiro) e quanto fica de fora.
    const bare = applyWorldJson(createUniverse('T'), plan).report
    expect(bare.unknown).toEqual(['Kael', 'Velha Ana', 'Ordem da Maré', 'Ostria', 'Tratado do Sal'])
    expect(bare.lost).toEqual({ relations: 4, facts: 1, knowledge: 2 })
    expect(bare.relations).toBe(0)
    // Criando: cada um nasce com o tipo mais provável, e tudo entra.
    const { universe: u, report } = applyWorldJson(createUniverse('T'), plan, { createMissing: true })
    const kind = (n: string) => u.entities.find((e) => e.name === n)?.kind
    expect([kind('Kael'), kind('Ordem da Maré'), kind('Velha Ana'), kind('Ostria'), kind('Tratado do Sal')]).toEqual(['personagem', 'faccao', 'personagem', 'lugar', 'conceito'])
    expect(report.unknown).toEqual([])
    expect(report.bornEmpty).toEqual(['Kael', 'Velha Ana', 'Ordem da Maré', 'Ostria', 'Tratado do Sal'])
    expect(report).toMatchObject({ created: 7, relations: 4, facts: 1, knowledge: 2, lost: { relations: 0, facts: 0, knowledge: 0 } })
    expect(u.entities.find((e) => e.name === 'Porto Sal')!.parentId).toBe(u.entities.find((e) => e.name === 'Ostria')!.id)
  })

  it('em partes: a parte 1 cria quem a parte 2 traz, e a parte 2 completa essas fichas sem repetir', () => {
    const parte1 = readWorldJson({ fichas: [{ nome: 'Mira', tipo: 'personagem' }], ligacoes: [{ de: 'Malkai', para: 'Mira', tipo: 'amigo de' }] })!
    const parte2 = readWorldJson({ fichas: [{ nome: 'Malkai', tipo: 'personagem', resumo: 'Menino dos yshubers.', apelidos: ['O General'] }] })!
    const a = applyWorldJson(createUniverse('T'), parte1, { createMissing: true }).universe
    const { universe: b, report } = applyWorldJson(a, parte2, { createMissing: true })
    expect(report).toMatchObject({ created: 0, enriched: 1 })
    const malkai = b.entities.filter((e) => e.name === 'Malkai')
    expect(malkai).toHaveLength(1)
    expect(malkai[0]).toMatchObject({ kind: 'personagem', summary: 'Menino dos yshubers.', aliases: ['O General'] })
    expect(b.relations.filter((r) => r.fromId === malkai[0].id)).toHaveLength(1)
  })

  it('quem "mora em" ou "nasceu em" um nome sem ficha: o nome nasce como lugar', () => {
    const plan = readWorldJson({
      fichas: [{ nome: 'Nihi', tipo: 'personagem' }],
      ligacoes: [
        { de: 'Nihi', para: 'Seruliem', tipo: 'mora em' },
        { de: 'Nihi', para: 'Vangouver', tipo: 'Nasceu em' },
        { de: 'Nihi', para: 'Kael', tipo: 'amiga de' },
      ],
    })!
    const { report } = applyWorldJson(createUniverse('T'), plan, { createMissing: true })
    const kind = (n: string) => report.items.find((i) => i.name === n)?.kind
    expect([kind('Seruliem'), kind('Vangouver'), kind('Kael')]).toEqual(['lugar', 'lugar', 'personagem'])
  })

  it('a lista da prévia diz o que acontece com cada ficha: nova, só com o nome, completa, igual e parecida com outra', () => {
    let start = createUniverse('T')
    start = insert(start, 'entities', { ...draftEntity('personagem', 'Mira'), summary: 'Já escrita.' })[0]
    start = insert(start, 'entities', draftEntity('lugar', 'Waterloom'))[0]
    const plan = readWorldJson({
      fichas: [
        { nome: 'Mira', tipo: 'personagem', resumo: 'Outra frase.' },
        { nome: 'Lia', tipo: 'personagem', resumo: 'Nova.' },
        { nome: 'Waterbloom', tipo: 'lugar' },
      ],
      ligacoes: [{ de: 'Lia', para: 'Kael', tipo: 'irmã de' }],
    })!
    const { report } = applyWorldJson(start, plan, { createMissing: true })
    const by = (n: string) => report.items.find((i) => i.name === n)
    expect(by('Mira')).toMatchObject({ status: 'igual' })
    expect(by('Lia')).toMatchObject({ status: 'nova', kind: 'personagem' })
    expect(by('Kael')).toMatchObject({ status: 'so-nome', kind: 'personagem' })
    expect(by('Waterbloom')).toMatchObject({ status: 'nova', similarTo: 'Waterloom' })
    expect(by('Lia')!.similarTo).toBeUndefined()
    // Uma ficha que já existe sem resumo ganha o do arquivo: "completa".
    const empty = insert(createUniverse('T'), 'entities', draftEntity('personagem', 'Mira'))[0]
    expect(applyWorldJson(empty, plan).report.items.find((i) => i.name === 'Mira')).toMatchObject({ status: 'completa' })
  })

  it('desmarcar na prévia: a ficha não nasce, nem como só o nome, e o que a cita fica de fora', () => {
    const plan = readWorldJson({
      fichas: [
        { nome: 'Mira', tipo: 'personagem' },
        { nome: 'Lia', tipo: 'personagem' },
      ],
      ligacoes: [
        { de: 'Mira', para: 'Lia', tipo: 'amiga de' },
        { de: 'Mira', para: 'Kael', tipo: 'irmã de' },
      ],
      quemE: [{ nome: 'Espécie', tipo: 'especie' }],
    })!
    const all = applyWorldJson(createUniverse('T'), plan, { createMissing: true })
    expect(all.report).toMatchObject({ created: 3, relations: 2 })
    // Sem a Lia (do arquivo) e sem o Kael (que só era citado): só a Mira, e nenhuma ligação.
    const some = applyWorldJson(createUniverse('T'), plan, { createMissing: true, skip: ['lia', 'KAEL'] })
    expect(some.universe.entities.map((e) => e.name)).toEqual(['Mira'])
    expect(some.report).toMatchObject({ created: 1, relations: 0, lost: { relations: 2 } })
    expect(some.report.bornEmpty).toEqual([])
    // Desmarcar uma ficha que já existe: ela fica como está (não completa), mas ainda pode ser citada.
    const start = insert(createUniverse('T'), 'entities', draftEntity('personagem', 'Mira'))[0]
    const filled = readWorldJson({ fichas: [{ nome: 'Mira', tipo: 'personagem', resumo: 'Algo.' }] })!
    expect(applyWorldJson(start, filled, { skip: ['Mira'] }).universe.entities[0].summary).toBe('')
    expect(applyWorldJson(start, filled).universe.entities[0].summary).toBe('Algo.')
  })

  it('desmarcar uma ficha que o arquivo chama por outro nome (apelido de uma que já existe) funciona pelo nome do arquivo', () => {
    let start = createUniverse('T')
    start = insert(start, 'entities', { ...draftEntity('personagem', 'Malkai'), aliases: ['O General'] })[0]
    const plan = readWorldJson({ fichas: [{ nome: 'O General', tipo: 'personagem', resumo: 'Menino dos yshubers.' }] })!
    const item = applyWorldJson(start, plan).report.items[0]
    expect(item).toMatchObject({ name: 'O General', status: 'completa' })
    expect(applyWorldJson(start, plan, { skip: [item.name] }).universe.entities[0].summary).toBe('')
  })

  it('"Quem é": desmarcar a opção que só nasceria com o nome não a cria', () => {
    const plan = readWorldJson({ fichas: [{ nome: 'Arin', tipo: 'personagem', quemE: { Espécie: 'Elfo' } }] })!
    expect(applyWorldJson(createUniverse('T'), plan).universe.entities.map((e) => e.name).sort()).toEqual(['Arin', 'Elfo'])
    expect(applyWorldJson(createUniverse('T'), plan, { skip: ['Elfo'] }).universe.entities.map((e) => e.name)).toEqual(['Arin'])
  })

  it('o pedido para a IA pede ficha para todo nome citado, relações em "ligacoes" e partes em ordem', () => {
    const p = worldJsonPrompt(createUniverse('T'))
    expect(p).toContain('Toda ficha citada em qualquer parte')
    expect(p).toContain('vão em "ligacoes", não em "campos"')
    expect(p).toContain('a parte 1 com todas as fichas')
    expect(p).toContain('desconhecido (ideia ainda não decidida)')
  })

  it('os tabuleiros guardados vão e voltam, com o lugar pelo nome, e não se repetem', () => {
    let u = createUniverse('Ostria')
    let place
    ;[u, place] = insert(u, 'entities', draftEntity('lugar', 'Torre de Marfim'))
    ;[u] = insert(u, 'boards', { name: 'Topo da Torre', w: 9, h: 8, floor: 'pedra', things: [{ x: 1, y: 2, kind: 'porta', block: true }], dark: [{ x: 8, y: 7 }], placeId: place.id })
    const plan = readWorldJson(roundTrip(exportWorldJson(u)))!
    const { universe, report } = applyWorldJson(createUniverse('Novo'), plan)
    expect(report.boards).toBe(1)
    expect(universe.boards[0]).toMatchObject({ name: 'Topo da Torre', w: 9, h: 8, floor: 'pedra', things: [{ x: 1, y: 2, kind: 'porta', block: true }], dark: [{ x: 8, y: 7 }] })
    expect(universe.entities.find((e) => e.id === universe.boards[0].placeId)?.name).toBe('Torre de Marfim')
    expect(applyWorldJson(universe, plan).universe.boards).toHaveLength(1)
  })
})
