import { describe, expect, it } from 'vitest'
import { ostriaUniverse } from '../model/sampleOstria'
import { createUniverse, draftEntity, insert, manuscriptOrder } from '../model/universe'
import { buildWiki, linkUpTo, tieOf } from './wiki'

describe('wiki do mundo', () => {
  it('oficinas do mundo: festas, palavras, causa do evento e rotas com dias', () => {
    let u = ostriaUniverse()
    const [u1, c] = insert(u, 'entities', { ...draftEntity('cultura', 'Gente do Sal'), feasts: [{ id: 'f', name: 'Primeira Chuva', about: 'todos descalços' }], language: { syllables: ['sal-', 'mi'], sounds: '', example: '', words: [{ word: 'dun', meaning: 'rio' }] } })
    u = u1
    // O mapa só entra com a imagem dele.
    const { html } = buildWiki(u, { upTo: null, images: new Map(u.maps.map((m) => [m.image, 'data:image/png;base64,AA'])) })
    expect(html).toContain('<h2>Gente do Sal</h2>')
    expect(html).toContain('<strong>Primeira Chuva</strong>')
    expect(html).toContain('<dt>dun</dt><dd>rio</dd>')
    expect(html).toContain('Por causa de: A Queda')
    expect(html).toContain('class="roads"')
    expect(c.id).toBeTruthy()
  })

  it('tudo, menos os segredos', () => {
    const { html } = buildWiki(ostriaUniverse(), { upTo: null })
    expect(html).toContain('<h2>Kael</h2>')
    expect(html).toContain('Tem os mesmos olhos cinzentos do retrato')
    // Segredos nunca vão: a ficha secreta, o trecho [segredo] e o fato secreto.
    expect(html).not.toContain('<h2>Vaelor</h2>')
    expect(html).not.toContain('É Vaelor.')
    expect(html).not.toContain('mandou incendiar')
    // Nomes de outras fichas viram links.
    expect(html).toMatch(/<a href="#f-[^"]+">Mira<\/a>/)
  })

  it('até uma cena: sem spoiler', () => {
    const { html, entries } = buildWiki(ostriaUniverse(), { upTo: 0 })
    expect(html).toContain('até “A chegada”')
    expect(html).not.toContain('Tem os mesmos olhos cinzentos do retrato')
    expect(html).not.toContain('<h2>Cassian</h2>')
    expect(entries).toBeLessThan(buildWiki(ostriaUniverse(), { upTo: null }).entries)
  })
})

describe('wiki com retratos', () => {
  it('põe o retrato da ficha dentro do arquivo quando a imagem está pronta', () => {
    const ref = `img:${'c'.repeat(32)}`
    const [u] = insert(createUniverse('W'), 'entities', { ...draftEntity('personagem', 'Mira'), image: ref })
    const { html } = buildWiki(u, { upTo: null, images: new Map([[ref, 'data:image/webp;base64,AAAA']]) })
    expect(html).toContain('<img class="portrait" src="data:image/webp;base64,AAAA"')
    expect(buildWiki(u, { upTo: null }).html).not.toContain('class="portrait"')
  })
})

describe('wiki navegável', () => {
  it('abre numa capa com cartões, cada ficha com "Citado em" e vizinhas', () => {
    const { html } = buildWiki(ostriaUniverse(), { upTo: null })
    expect(html).toContain('<section class="page" id="inicio">')
    expect(html).toMatch(/<a class="card" href="#f-[^"]+">/)
    expect(html).toContain('<h3>Citado em</h3>')
    expect(html).toContain('class="pager"')
    expect(html).toContain('id="menu"')
  })

  it('leva os mapas com marcadores só de fichas que podem ser vistas', () => {
    const ref = `img:${'d'.repeat(32)}`
    let [u, mira] = insert(createUniverse('W'), 'entities', draftEntity('personagem', 'Mira'))
    ;[u] = insert(u, 'entities', { ...draftEntity('personagem', 'Oculto'), canon: 'secreto' })
    const oculto = u.entities.find((e) => e.name === 'Oculto')!
    const now = new Date().toISOString()
    const pins = [
      { id: 'p1', entityId: mira.id, x: 0.25, y: 0.5, label: 'Mira' },
      { id: 'p2', entityId: oculto.id, x: 0.7, y: 0.2, label: 'Oculto' },
    ]
    u = { ...u, maps: [{ id: 'm1', name: 'Costa', image: ref, width: 10, height: 10, pins, createdAt: now, updatedAt: now }] }
    const { html } = buildWiki(u, { upTo: null, images: new Map([[ref, 'data:image/webp;base64,BBBB']]) })
    expect(html).toContain('id="mapas"')
    expect(html).toContain('left:25.00%;top:50.00%')
    expect(html).not.toContain('Oculto')
    expect(html).toContain('No mapa: <a href="#mapas">Costa</a>')
    // Sem a imagem pronta, o mapa fica de fora.
    expect(buildWiki(u, { upTo: null }).html).not.toContain('id="mapas"')
  })
})

describe('wiki em texto e em dados', () => {
  it('Markdown e JSON levam o mesmo recorte, sem segredos', async () => {
    const { wikiMarkdown } = await import('./wiki')
    const { data } = buildWiki(ostriaUniverse(), { upTo: null })
    const md = wikiMarkdown(data)
    expect(md).toMatch(/^# /)
    expect(md).toContain('### Kael')
    expect(md).toContain('**Citado em:**')
    expect(md).not.toContain('### Vaelor')
    expect(md).not.toContain('mandou incendiar')
    expect(data.formato).toBe('papirus-wiki')
    expect(data.fichas.find((f) => f.nome === 'Kael')?.citadoEm).toContain('Mira')
    expect(JSON.stringify(data)).not.toContain('mandou incendiar')
    const early = buildWiki(ostriaUniverse(), { upTo: 0 }).data
    expect(early.fichas.length).toBeLessThan(data.fichas.length)
    expect(wikiMarkdown(early)).not.toContain('### Cassian')
  })
})

describe('frases das ligações', () => {
  it('põe "é" antes de um papel, e não antes de um verbo', async () => {
    const { relationVerb } = await import('../logic/relations')
    expect(relationVerb('irmão de')).toBe('é irmão de')
    expect(relationVerb('Aliado de')).toBe('é Aliado de')
    expect(relationVerb('governa')).toBe('governa')
    expect(relationVerb('desconfia de')).toBe('desconfia de')
    expect(buildWiki(ostriaUniverse(), { upTo: null }).html).toContain('<small>é irmão de</small> <strong>Mira</strong>')
  })
})

describe('wiki personalizada', () => {
  it('respeita título, autor, tipos e fichas de fora, campos escondidos, seções, cor e letra', () => {
    const base = ostriaUniverse()
    const kael = base.entities.find((e) => e.name === 'Kael')!
    const u = {
      ...base,
      entities: base.entities.map((e) => (e.name === 'Mira' ? { ...e, wikiHidden: true } : e)),
      settings: {
        ...base.settings,
        wiki: { title: 'Ostria para jogadores', author: 'Ana', hiddenKinds: ['religiao'], hiddenFields: [kael.fields[0]?.key ?? 'x'], timeline: false, cites: false, color: '#123456', font: 'sem-serifa' as const },
      },
    }
    const { html, data } = buildWiki(u, { upTo: null })
    expect(html).toContain('<h1>Ostria para jogadores</h1>')
    expect(html).toContain('por Ana')
    expect(html).not.toContain('<h2>Mira</h2>')
    expect(html).not.toContain('<h2>Fé da Maré</h2>')
    expect(html).not.toContain('id="linha-do-tempo"')
    expect(html).not.toContain('<h3>Citado em</h3>')
    expect(html).toContain('--tone:#123456')
    expect(html).toContain("--font:'Wiki Sans',system-ui")
    if (kael.fields[0]) expect(data.fichas.find((f) => f.nome === 'Kael')!.campos.map((c) => c.nome)).not.toContain(kael.fields[0].key)
    expect(data.mundo).toMatchObject({ nome: 'Ostria para jogadores', autor: 'Ana' })
  })
})

describe('lendas e documentos', () => {
  it('saem como documento na wiki, no grupo próprio', () => {
    const [u] = insert(createUniverse('W'), 'entities', { ...draftEntity('documento', 'A Canção do Farol'), description: 'Quando a névoa sobe, o farol canta.' })
    const { html } = buildWiki(u, { upTo: null })
    expect(html).toContain('<div class="doc-text"><p>Quando a névoa sobe, o farol canta.</p></div>')
    expect(html).toContain('Lendas e documentos')
  })
})

describe('mapa político na wiki', () => {
  it('pinta as regiões de fichas visíveis, com o nome por cima', () => {
    const ref = `img:${'e'.repeat(32)}`
    let [u, reino] = insert(createUniverse('W'), 'entities', draftEntity('reino', 'Valmar'))
    const now = new Date().toISOString()
    const region = { id: 'r1', entityId: reino.id, points: [[0.1, 0.1], [0.5, 0.1], [0.3, 0.5]] as [number, number][], fromYear: null, toYear: null }
    u = { ...u, maps: [{ id: 'm1', name: 'Costa', image: ref, width: 10, height: 10, pins: [], regions: [region], createdAt: now, updatedAt: now }] }
    const { html } = buildWiki(u, { upTo: null, images: new Map([[ref, 'data:image/webp;base64,CCCC']]) })
    expect(html).toContain('<svg class="regions"')
    expect(html).toMatch(/<a class="region" href="#f-[^"]+"[^>]*>Valmar<\/a>/)
    expect(html).toContain('No mapa: <a href="#mapas">Costa</a>')
  })
})

describe('wiki com o papel na história', () => {
  it('mostra o papel ao lado do tipo, acha pelo papel na busca e leva o papel no .json', () => {
    let u = createUniverse('Mundo')
    let kael, mira, vila
    ;[u, kael] = insert(u, 'entities', { ...draftEntity('personagem', 'Kael'), role: 'protagonista' as const })
    ;[u, mira] = insert(u, 'entities', draftEntity('personagem', 'Mira'))
    ;[u, vila] = insert(u, 'entities', draftEntity('lugar', 'Vila Velha'))
    const { html, data } = buildWiki(u, { upTo: null })
    expect(html).toContain('<p class="kind">Personagem · Protagonista</p><h2>Kael</h2>')
    // Quem não tem papel (e o que não é personagem) fica só com o tipo.
    expect(html).toContain('<p class="kind">Personagem</p><h2>Mira</h2>')
    expect(html).toContain('<p class="kind">Lugar</p><h2>Vila Velha</h2>')
    // A busca da wiki acha "protagonista" só no Kael.
    const achados = [...html.matchAll(/data-search="([^"]*)"/g)].map((m) => m[1]).filter((t) => t.includes('protagonista'))
    expect(achados).toHaveLength(1)
    expect(achados[0]).toContain('kael')
    expect(data.fichas.find((f) => f.nome === 'Kael')?.papel).toBe('Protagonista')
    expect(data.fichas.find((f) => f.nome === 'Mira')?.papel).toBeNull()
    void mira
    void vila
    void kael
  })
})

describe('até onde vai a wiki do link', () => {
  it('sem escolha, vai tudo; com uma cena, vai até ela; se a cena sumiu, volta a ir tudo (os segredos nunca saem)', () => {
    const u = ostriaUniverse()
    expect(linkUpTo(u)).toBeNull()
    const order = manuscriptOrder(u)
    const withScene = (id: string | null) => ({ ...u, settings: { ...u.settings, wiki: { ...u.settings.wiki, upToScene: id } } })
    expect(linkUpTo(withScene(order[2].id))).toBe(2)
    expect(linkUpTo(withScene(null))).toBeNull()
    expect(linkUpTo(withScene('cena-apagada'))).toBeNull()
    // E a wiki montada com essa posição mostra só até a cena.
    const early = buildWiki(withScene(order[0].id), { upTo: linkUpTo(withScene(order[0].id)) })
    expect(early.html).toContain('até “A chegada”')
    expect(early.html).not.toContain('<h2>Cassian</h2>')
  })
})

describe('a capa e os assuntos', () => {
  const { html } = buildWiki(ostriaUniverse(), { upTo: null })
  const capa = html.slice(html.indexOf('id="inicio"'), html.indexOf('</section>', html.indexOf('id="inicio"')))

  it('a capa começa por gente, não pela ordem alfabética dos tipos, e leva a cada assunto', () => {
    expect(capa).toContain('Quem é quem')
    expect(capa.indexOf('href="#g-personagem"')).toBeLessThan(capa.indexOf('href="#g-artefato"'))
    expect(html).toContain('<section class="page" id="g-personagem">')
    // O nome do mundo de exemplo sai sem o "Exemplo —".
    expect(capa).toContain('<h1>As Cinzas de Ostria</h1>')
    // Quem lê não precisa saber que existem segredos.
    expect(html).not.toContain('menos os segredos')
  })

  it('quem tem papel principal vem primeiro; até uma cena, só quem já apareceu', () => {
    const u = ostriaUniverse()
    const comPapel = { ...u, entities: u.entities.map((e) => (e.name === 'Odo' ? { ...e, role: 'protagonista' as const } : e)) }
    expect(buildWiki(comPapel, { upTo: null }).html).toContain('Começar por Odo')
    const cedo = buildWiki(u, { upTo: 0 }).html
    expect(cedo).not.toContain('Cassian')
    expect(cedo).not.toContain('Casa de Vaelor')
  })

  it('todo link interno tem uma página no arquivo, e nada repete o mesmo id', () => {
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
    expect(new Set(ids).size).toBe(ids.length)
    for (const m of html.matchAll(/href="#([^"]+)"/g)) expect(ids, m[1]).toContain(m[1])
  })
})

it('até uma cena, o acontecimento não mostra o trecho que se revela depois', () => {
  const u = ostriaUniverse()
  const last = manuscriptOrder(u).at(-1)!
  const events = u.events.map((e) => (e.title === 'Fundação de Ostria' ? { ...e, description: `Pedra branca.[a partir de "${last.title}" #${last.id.slice(0, 6)}] Sobre ossos.[/a partir]` } : e))
  const { html } = buildWiki({ ...u, events }, { upTo: 0 })
  expect(html).toContain('Pedra branca.')
  expect(html).not.toMatch(/Sobre ossos|a partir de/)
})

describe('as ligações em cartões', () => {
  const kael = { id: 'k', name: 'Kael' }
  const mira = { id: 'm', name: 'Mira' }
  it('de cada ponta, a frase se lê com o nome da outra', () => {
    expect(tieOf('Kael é irmão de Mira', kael, mira, 'k')).toEqual({ other: 'm', before: 'é irmão de', after: '' })
    expect(tieOf('Kael é irmão de Mira', kael, mira, 'm')).toEqual({ other: 'k', before: '', after: 'é irmão de Mira' })
    expect(tieOf('Kael traiu Mira, a mando de Odo', kael, mira, 'k')).toEqual({ other: 'm', before: 'traiu', after: 'a mando de Odo' })
    expect(tieOf('Kael faz parte de Mira (Membros, líder)', kael, mira, 'k')?.after).toBe('(Membros, líder)')
    // A lista com o nome da própria ficha não se repete.
    expect(tieOf('Kael faz parte de Mira (Quem é Mira)', kael, mira, 'k')?.after).toBe('')
  })
  it('o papel na lista fica, e o nome é a palavra inteira', () => {
    expect(tieOf('Kael faz parte de Mira (Quem é Mira, líder)', kael, mira, 'k')?.after).toBe('(líder)')
    expect(tieOf('Kael faz parte de Mira (Guardas de Mira, capitão)', kael, mira, 'k')?.after).toBe('(Guardas de Mira, capitão)')
    expect(tieOf('Kael é Aliado de Ali', kael, { id: 'a', name: 'Ali' }, 'k')).toEqual({ other: 'a', before: 'é Aliado de', after: '' })
  })
  it('quem só está por trás fica com a frase inteira', () => {
    expect(tieOf('Kael traiu Mira, a mando de Odo', kael, mira, 'o')).toBeNull()
  })
})
