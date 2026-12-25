/**
 * A prévia do link de leitura com o título e a capa da obra (roda no Cloudflare Workers; ver docs/12-previa-do-link.md).
 *
 * Os apps de conversa não rodam o código da página: leem só o HTML que o endereço devolve, e o GitHub Pages devolve o
 * mesmo para todos. Este serviço devolve um HTML por link e manda quem abre para o app, com o mesmo código.
 * Só lê a cópia de leitura, a mesma que o link abre. Se algo falhar, sai a prévia geral e o link abre do mesmo jeito.
 */
import { stripSecrets } from '../src/logic/secrets'

export interface Env {
  SITE: string
}

interface Servidor {
  url: string
  anonKey: string
}

/** O que o app põe ao lado da cópia de leitura (`linkCard`, em src/share/linkCard.ts), já sem os segredos. */
interface Linha {
  name: string | null
  livro: string | null
  autor: string | null
  sinopse: string | null
  wiki: string | null
  universo: string | null
  temCapaLivro: string | null
  temCapaMundo: string | null
}

export interface Cartao {
  titulo: string
  descricao: string
  imagem: { url: string; alt: string; larga: boolean }
}

// Só estes campos saem do servidor: nem o texto da obra, nem (aqui) as capas.
const CARTAO = `name,${['livro', 'autor', 'sinopse', 'wiki', 'universo', 'temCapaLivro', 'temCapaMundo'].map((c) => `${c}:data->previa->>${c}`).join(',')}`

/** Os mesmos campos, do cartão de um livro só da estante. */
const doLivro = (chave: string) => {
  const c = `data->previa->livros->${chave}`
  return `name,livro:${c}->>titulo,autor:${c}->>autor,sinopse:${c}->>sinopse,temCapaLivro:${c}->>temCapa`
}
/** O id do livro como o app o guarda (`cardKey`, em src/share/linkCard.ts). */
const chaveDe = (livro: string | null) => (livro && /^[\w-]{1,64}$/.test(livro) ? `l${livro.replace(/[^a-z0-9]/gi, '')}` : null)

const CODIGO = /^[0-9a-f]{32,128}$/i
const clean = (t: string | null | undefined) => stripSecrets(typeof t === 'string' ? t : '').replace(/\s+/g, ' ').trim()
const cut = (t: string, max: number) => (t.length <= max ? t : `${t.slice(0, max - 1).replace(/\s+\S*$/, '')}…`)
const esc = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** A prévia sem o nome da obra: a mesma das páginas /ler/ e /mundo/ do site. */
export function geral(site: string, livro: boolean): Cartao {
  return livro
    ? { titulo: 'Tem uma história te esperando', descricao: 'Abra e comece a ler agora, pelo celular ou computador. Sem cadastro.', imagem: { url: `${site}imagem-de-leitura.jpg`, alt: 'Um livro aberto', larga: true } }
    : { titulo: 'Tem um mundo te esperando', descricao: 'Personagens, lugares e histórias para explorar, pelo celular ou computador. Sem cadastro.', imagem: { url: `${site}imagem-do-mundo.jpg`, alt: 'Um mapa', larga: true } }
}

export function cartaoDe(l: Linha, modo: string | null, site: string, capa: string): Cartao {
  const base = geral(site, modo === 'livro')
  // Uma cópia antiga, de antes da prévia, só tem o nome do universo.
  const nome = clean(modo === 'livro' ? l.livro : modo === 'wiki' ? l.wiki : l.universo) || clean(l.name)
  if (!nome) return base
  const titulo = cut(nome, 90)
  const autor = cut(clean(l.autor), 60)
  const descricao = modo === 'livro' ? [autor && `De ${autor}.`, cut(clean(l.sinopse), 180) || 'Abra e comece a ler agora. Sem cadastro.'].filter(Boolean).join(' ') : base.descricao
  const temCapa = (modo === 'livro' ? l.temCapaLivro : l.temCapaMundo) === 'true'
  return { titulo, descricao, imagem: temCapa ? { url: capa, alt: `Capa de ${titulo}`, larga: false } : base.imagem }
}

export function pagina(c: Cartao, endereco: string, destino: string): string {
  const meta = (nome: string, valor: string, attr = 'property') => `<meta ${attr}="${nome}" content="${esc(valor)}">`
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(c.titulo)} · Papirus</title>
${[
  meta('robots', 'noindex', 'name'),
  meta('theme-color', '#f2c14e', 'name'),
  meta('description', c.descricao, 'name'),
  meta('og:title', c.titulo),
  meta('og:description', c.descricao),
  meta('og:url', endereco),
  meta('og:type', 'website'),
  meta('og:site_name', 'Papirus'),
  meta('og:locale', 'pt_BR'),
  meta('og:image', c.imagem.url),
  meta('og:image:alt', c.imagem.alt),
  meta('twitter:card', c.imagem.larga ? 'summary_large_image' : 'summary', 'name'),
].join('\n')}
<script>location.replace(${JSON.stringify(destino).replace(/</g, '\\u003c')})</script>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0f1522;color:#f4efe4;font-family:system-ui,sans-serif;text-align:center}a{color:#f2c14e}</style>
</head><body><p><a href="${esc(destino)}">Abrir “${esc(c.titulo)}”</a></p></body></html>`
}

let guardado: { servidor: Servidor; ate: number } | null = null
/** O endereço do servidor, como o site publicado diz (é público: vai em toda página do app). */
async function servidorDe(site: string): Promise<Servidor | null> {
  if (guardado && guardado.ate > Date.now()) return guardado.servidor
  const r = await fetch(`${site}servidor.json`, { signal: AbortSignal.timeout(3000) })
  if (!r.ok) return null
  const s = (await r.json()) as Partial<Servidor>
  if (!s.url || !s.anonKey) return null
  guardado = { servidor: { url: s.url, anonKey: s.anonKey }, ate: Date.now() + 10 * 60_000 }
  return guardado.servidor
}

async function pedir<T>(s: Servidor, codigo: string, campos: string): Promise<T | null> {
  const r = await fetch(`${s.url.replace(/\/+$/, '')}/rest/v1/rpc/papirus_link_get?select=${encodeURIComponent(campos)}`, {
    method: 'POST',
    headers: { apikey: s.anonKey, 'content-type': 'application/json' },
    body: JSON.stringify({ token: codigo }),
    signal: AbortSignal.timeout(4000),
  })
  if (!r.ok) return null
  return ((await r.json()) as T[])[0] ?? null
}

function bytesDe(base64: string): Uint8Array<ArrayBuffer> {
  const bin = atob(base64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

async function capa(site: string, livro: boolean, codigo: string, chave: string | null): Promise<Response> {
  try {
    const s = await servidorDe(site)
    const doUniverso = 'data->previa->>capaMundo'
    // O livro sem capa própria mostra a do universo.
    const campos = livro && chave ? `capa:data->previa->livros->${chave}->>capa,reserva:${doUniverso}` : `capa:${livro ? 'data->previa->>capaLivro' : doUniverso}`
    const l = s && (await pedir<{ capa: string | null; reserva?: string | null }>(s, codigo, campos))
    const dados = l?.capa || l?.reserva || ''
    const m = /^data:(image\/(?:png|jpeg|webp));base64,/.exec(dados)
    if (m) return new Response(bytesDe(dados.slice(m[0].length)), { headers: { 'content-type': m[1], 'cache-control': 'public, max-age=300', 'x-content-type-options': 'nosniff' } })
  } catch {
    // Cai na imagem geral.
  }
  return new Response(null, { status: 302, headers: { location: geral(site, livro).imagem.url, 'cache-control': 'public, max-age=300' } })
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const site = `${env.SITE.replace(/\/+$/, '')}/`
    const url = new URL(req.url)
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response(null, { status: 405 })
    const daCapa = /^\/capa\/(livro|mundo)\/([0-9a-f]{32,128})\.jpg$/i.exec(url.pathname)
    if (daCapa) return capa(site, daCapa[1] === 'livro', daCapa[2], chaveDe(url.searchParams.get('livro')))
    const codigo = url.searchParams.get('ler') ?? ''
    if (!CODIGO.test(codigo)) return Response.redirect(site, 302)

    const modo = url.searchParams.get('modo')
    // Só o que o app conhece segue adiante.
    const q = new URLSearchParams({ ler: codigo })
    if (modo === 'livro' || modo === 'wiki') q.set('modo', modo)
    const chave = modo === 'livro' ? chaveDe(url.searchParams.get('livro')) : null
    const doId = chave ? `livro=${url.searchParams.get('livro')}` : ''
    if (chave) q.set('livro', url.searchParams.get('livro')!)
    let cartao = geral(site, modo === 'livro')
    try {
      const s = await servidorDe(site)
      let linha = s && (await pedir<Linha>(s, codigo, chave ? doLivro(chave) : CARTAO))
      let id = doId
      // O livro saiu da estante: o link abre tudo, e a prévia também.
      if (s && linha && chave && !linha.livro) {
        linha = await pedir<Linha>(s, codigo, CARTAO)
        id = ''
      }
      if (s && linha) cartao = cartaoDe(linha, modo, site, `${url.origin}/capa/${modo === 'livro' ? 'livro' : 'mundo'}/${codigo}.jpg${id && `?${id}`}`)
    } catch {
      // Servidor fora do ar: fica a prévia geral, e o link abre do mesmo jeito.
    }
    return new Response(pagina(cartao, `${url.origin}${url.pathname}?${q}`, `${site}app/?${q}`), {
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300', 'referrer-policy': 'no-referrer' },
    })
  },
}
