import { afterEach, describe, expect, it, vi } from 'vitest'
import worker from '../../previa/worker.ts'
import { bookDesignSchema } from '../model/schema'
import { addScene, addStory, createUniverse, insert } from '../model/universe'
import { cardKey, linkBooks, linkCard, linkedReading, missingInPreview } from './linkCard'
import { chatLink, parseReadLink, readLink, refreshReaderCopy } from './sharing'

const SITE = 'https://exemplo.github.io/papirus/'
const token = 'a1'.repeat(24)
const abrir = (caminho: string) => worker.fetch(new Request(`https://papirus.ana.workers.dev${caminho}`), { SITE })
/** O site e o servidor de mentira: responde só os campos pedidos, como o PostgREST. */
const servidor = (linha: Record<string, string | null> | null) => {
  const falso = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    if (String(url) === `${SITE}servidor.json`) return Response.json({ url: 'https://abc.supabase.co', anonKey: 'publica' })
    expect(JSON.parse(String(init?.body))).toEqual({ token })
    return Response.json(linha ? [linha] : [])
  })
  vi.stubGlobal('fetch', falso)
  return falso
}
const meta = (html: string, nome: string) => new RegExp(`(?:property|name)="${nome}" content="([^"]*)"`).exec(html)?.[1]

afterEach(() => vi.unstubAllGlobals())

describe('o serviço da prévia do link', () => {
  it('mostra título, autoria, sinopse e capa, e leva ao app com o mesmo código', async () => {
    const pedidos = servidor({ name: 'Ostria', livro: 'O <Farol> & "eu"', autor: 'Ana', sinopse: 'Uma luz que não apaga.', temCapaLivro: 'true' })
    const r = await abrir(`/ler/?ler=${token}&modo=livro&lixo=1`)
    const html = await r.text()
    expect(r.headers.get('content-type')).toContain('text/html')
    expect(meta(html, 'og:title')).toBe('O &#60;Farol&#62; &#38; &#34;eu&#34;')
    expect(meta(html, 'og:description')).toBe('De Ana. Uma luz que não apaga.')
    expect(meta(html, 'og:image')).toBe(`https://papirus.ana.workers.dev/capa/livro/${token}.jpg`)
    expect(html).toContain(`location.replace("${SITE}app/?ler=${token}&modo=livro")`)
    // O texto da obra e as capas não são pedidos para montar a página.
    const campos = decodeURIComponent(String(pedidos.mock.calls.at(-1)![0]))
    expect(campos).toContain('data->previa->>livro')
    expect(campos).not.toMatch(/universe|scenes|capaLivro\b(?<!temCapaLivro)/)
  })

  it('o que é segredo não sai, nem de uma cópia que o traga', async () => {
    servidor({ name: 'Ostria [segredo]caiu[/segredo]', livro: null })
    const html = await (await abrir(`/ler/?ler=${token}&modo=livro`)).text()
    expect(meta(html, 'og:title')).toBe('Ostria')
    expect(html).not.toContain('caiu')
  })

  it('link desligado, servidor fora do ar ou sem capa: fica a prévia geral e o link abre', async () => {
    servidor(null)
    let html = await (await abrir(`/mundo/?ler=${token}`)).text()
    expect(meta(html, 'og:title')).toBe('Tem um mundo te esperando')
    expect(html).toContain(`${SITE}app/?ler=${token}"`)
    vi.stubGlobal('fetch', async () => Promise.reject(new Error('fora do ar')))
    html = await (await abrir(`/ler/?ler=${token}&modo=livro`)).text()
    expect(meta(html, 'og:image')).toBe(`${SITE}imagem-de-leitura.jpg`)
    expect((await abrir(`/capa/mundo/${token}.jpg`)).headers.get('location')).toBe(`${SITE}imagem-do-mundo.jpg`)
  })

  it('o link de um livro só mostra o cartão dele, e o app recebe qual é', async () => {
    const pedidos = servidor({ name: 'Contos', livro: 'O General', temCapaLivro: 'true' })
    const html = await (await abrir(`/ler/?ler=${token}&modo=livro&livro=5e5a-01`)).text()
    expect(decodeURIComponent(String(pedidos.mock.calls.at(-1)![0]))).toContain('data->previa->livros->l5e5a01->>titulo')
    expect(meta(html, 'og:image')).toBe(`https://papirus.ana.workers.dev/capa/livro/${token}.jpg?livro=5e5a-01`)
    expect(html).toContain(`app/?ler=${token}&modo=livro&livro=5e5a-01"`)
    await abrir(`/capa/livro/${token}.jpg?livro=5e5a-01`)
    expect(decodeURIComponent(String(pedidos.mock.calls.at(-1)![0]))).toContain('capa:data->previa->livros->l5e5a01->>capa')
    // Um livro que saiu da estante: a prévia volta a ser a de tudo.
    const semLivro = servidor({ name: 'Contos', livro: null })
    expect(meta(await (await abrir(`/ler/?ler=${token}&modo=livro&livro=x`)).text(), 'og:title')).toBe('Contos')
    expect(decodeURIComponent(String(semLivro.mock.calls.at(-1)![0]))).toContain('livro:data->previa->>livro')
  })

  it('entrega a capa como imagem', async () => {
    servidor({ capa: `data:image/jpeg;base64,${btoa('capa')}` })
    const r = await abrir(`/capa/livro/${token}.jpg`)
    expect(r.headers.get('content-type')).toBe('image/jpeg')
    expect(await r.text()).toBe('capa')
  })

  it('sem um código de verdade, vai para o site', async () => {
    const r = await abrir('/ler/?ler="><script>')
    expect(r.status).toBe(302)
    expect(r.headers.get('location')).toBe(SITE)
  })
})

describe('o que o app manda para a prévia', () => {
  it('leva os nomes sem os segredos', async () => {
    const u = { ...createUniverse('Ostria'), book: bookDesignSchema.parse({ title: 'A Queda [segredo]de Kael[/segredo]', author: 'Ana', blurb: 'Fim.\n[segredo]Kael trai.[/segredo]' }) }
    expect((await linkCard(u)).card).toMatchObject({ livro: 'A Queda', autor: 'Ana', sinopse: 'Fim.', universo: 'Ostria', wiki: 'Ostria', temCapaLivro: false })
  })

  it('com vários livros, o link abre um só, com o nome dele', async () => {
    let u = createUniverse('Contos de Papilio')
    const [comUm, um] = addStory(u, 'O General')
    const [comDois, dois] = addStory(comUm, 'O Mar')
    u = comDois
    const base = (over: object) => bookDesignSchema.parse(over)
    u = insert(u, 'books', base({ title: 'O Pequeno General', author: 'Ana', storyIds: [um.id] }))[0]
    u = insert(u, 'books', base({ storyIds: [dois.id] }))[0]
    const [b1, b2] = u.books
    expect(linkBooks(u, null)).toEqual({ books: [{ id: b1.id, title: 'O Pequeno General' }, { id: b2.id, title: 'O Mar' }], first: b1.id })
    expect(linkBooks(u, dois.id).first).toBe(b2.id)
    // Sem cena nenhuma, o link abre tudo em vez de um leitor vazio.
    expect(linkedReading(u, b2.id)).toBeNull()
    // O universo vai inteiro (o caderno sabe do volume 1), e a leitura fica só nas cenas do volume 2.
    let comCenas = u
    for (const id of [um.id, um.id, dois.id]) comCenas = addScene(comCenas, id)[0]
    expect(linkedReading(comCenas, b2.id)).toMatchObject({ universe: { name: 'O Mar', stories: [{ id: um.id }, { id: dois.id }] }, only: { from: 2, to: 2 } })
    expect(linkedReading(comCenas, b1.id)!.only).toEqual({ from: 0, to: 1 })
    expect(linkedReading(u, 'saiu')).toBeNull()
    const { card } = await linkCard(u)
    expect(card.livro).toBe('Contos de Papilio')
    expect(card.livros[cardKey(b1.id)]).toMatchObject({ titulo: 'O Pequeno General', autor: 'Ana', temCapa: false })
    expect(cardKey(b1.id)).toMatch(/^l[a-z0-9]+$/)
    const link = readLink(SITE, { url: 'https://abc.supabase.co', anonKey: 'x' }, token, 'livro', b1.id)
    expect(parseReadLink(new URL(link).search)).toMatchObject({ mode: 'livro', bookId: b1.id })
    expect(link).toContain(`livro=${b1.id}`)
  })

  it('diz o que falta no livro para a prévia ficar completa', () => {
    const u = createUniverse('Ostria')
    expect(missingInPreview(u)).toBeNull()
    expect(missingInPreview({ ...u, book: bookDesignSchema.parse({ title: 'O Farol' }) })?.what).toEqual(['a capa', 'a autoria', 'a sinopse'])
    expect(missingInPreview({ ...u, settings: { ...u.settings, cover: 'img:x' }, book: bookDesignSchema.parse({ author: 'Ana', blurb: 'Fim.' }) })?.what).toEqual([])
  })

  it('corta sem partir um emoji, e avisa quando a capa não abriu', async () => {
    const u = { ...createUniverse('Ostria'), book: bookDesignSchema.parse({ title: 'O Farol', blurb: `${'a'.repeat(299)}🔥 fim`, cover: 'data:image/png;base64,xx' }) }
    const { card, faltouCapa } = await linkCard(u)
    expect(card.sinopse.endsWith('a🔥')).toBe(true)
    expect(faltouCapa).toBe(true)
  })

  it('uma cópia antiga que demorou não passa por cima da nova', async () => {
    const enviadas: string[] = []
    const sb = { rpc: async (_: string, a: { n: string }) => (enviadas.push(a.n), { data: null, error: null }) } as unknown as Parameters<typeof refreshReaderCopy>[0]
    const share = { owner_id: 'o', universe_id: 'u', show_secrets: false }
    await Promise.all([refreshReaderCopy(sb, share, createUniverse('Antiga')), refreshReaderCopy(sb, share, createUniverse('Nova'))])
    expect(enviadas).toEqual(['Nova'])
  })

  it('o link do chat passa pelo serviço só quando ele está ligado e conhece o servidor', () => {
    const link = `${SITE}ler/?ler=${token}&modo=livro`
    expect(chatLink(link, '', SITE)).toBe(link)
    expect(chatLink(link, 'https://papirus.ana.workers.dev', SITE)).toBe(`https://papirus.ana.workers.dev/ler/?ler=${token}&modo=livro`)
    expect(chatLink(`${link}&srv=abc`, 'https://papirus.ana.workers.dev', SITE)).toBe(`${link}&srv=abc`)
    expect(chatLink(`https://outro.site/ler/?ler=${token}`, 'https://papirus.ana.workers.dev', SITE)).toBe(`https://outro.site/ler/?ler=${token}`)
  })
})
