import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import react from '@vitejs/plugin-react'
import { createElement, type ComponentType } from 'react'
import { renderToString } from 'react-dom/server'
import { build, type HtmlTagDescriptor, type Plugin } from 'vite'
import pkg from './package.json' with { type: 'json' }

/** O endereço do site publicado: buscadores e apps de conversa só aceitam endereço inteiro. */
export const publicUrl = () => `${(process.env.VITE_PAPIRUS_PUBLIC_URL || 'https://allanpobre.github.io/papirus/').replace(/\/+$/, '')}/`

const IMAGEM_ALT = 'Papirus: escreva o livro, crie o mundo e jogue na mesa, no mesmo caderno. Ao lado, o mapa da Terra de Oz.'
const IMAGEM_MESA_ALT = 'Papirus: a mesa está te chamando. Ao lado, um dado de vinte lados.'

/** O que se vê quando alguém manda o link numa conversa, e o endereço oficial de cada página. */
export function headTags(page: 'apresentacao' | 'app' | 'privacidade' | 'mesa'): HtmlTagDescriptor[] {
  const base = publicUrl()
  const url = page === 'apresentacao' ? base : `${base}${page}/`
  const meta = (attrs: Record<string, string>): HtmlTagDescriptor => ({ tag: 'meta', attrs, injectTo: 'head' })
  const tags = [
    meta({ property: 'og:site_name', content: 'Papirus' }),
    meta({ property: 'og:locale', content: 'pt_BR' }),
    meta({ property: 'og:type', content: 'website' }),
    meta({ property: 'og:image', content: `${base}${page === 'mesa' ? 'imagem-da-mesa' : 'imagem-do-link'}.jpg` }),
    meta({ property: 'og:image:type', content: 'image/jpeg' }),
    meta({ property: 'og:image:width', content: '1200' }),
    meta({ property: 'og:image:height', content: '630' }),
    meta({ property: 'og:image:alt', content: page === 'mesa' ? IMAGEM_MESA_ALT : IMAGEM_ALT }),
    meta({ name: 'twitter:card', content: 'summary_large_image' }),
  ]
  // O app fica fora dos buscadores (e os links de leitura, que moram nele, têm cada um o seu endereço).
  if (page === 'app' || page === 'mesa') return tags
  tags.push(meta({ property: 'og:url', content: url }), { tag: 'link', attrs: { rel: 'canonical', href: url }, injectTo: 'head' })
  if (page === 'apresentacao')
    tags.push({
      tag: 'script',
      attrs: { type: 'application/ld+json' },
      children: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'Papirus',
        url,
        image: `${base}imagem-do-link.jpg`,
        description: 'Aplicativo grátis para escrever livros, criar mundos e mestrar RPG de mesa. Funciona no navegador, sem cadastro e sem internet.',
        applicationCategory: 'LifestyleApplication',
        operatingSystem: 'Android, iOS, Windows, macOS, Linux',
        inLanguage: 'pt-BR',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'BRL' },
      }),
      injectTo: 'head',
    })
  return tags
}

/** A apresentação já escrita em HTML, para quem não roda o código da página (buscadores, prévias, internet ruim). */
export async function renderLanding(root = import.meta.dirname): Promise<string> {
  const result = await build({
    root,
    configFile: false,
    logLevel: 'error',
    publicDir: false,
    plugins: [react()],
    define: { __APP_VERSION__: JSON.stringify(pkg.version) },
    build: { ssr: 'src/landing/Landing.tsx', write: false },
  })
  const output = (Array.isArray(result) ? result[0] : result) as { output: { type: string; code?: string }[] }
  const code = output.output.find((f) => f.type === 'chunk')!.code!
  const dir = join(root, 'node_modules/.papirus')
  mkdirSync(dir, { recursive: true })
  // Um nome por vez: o Node guarda o que já importou.
  const file = join(dir, `apresentacao-${process.pid}-${Date.now()}.mjs`)
  writeFileSync(file, code)
  try {
    const { Landing } = (await import(pathToFileURL(file).href)) as { Landing: ComponentType }
    return renderToString(createElement(Landing))
  } finally {
    rmSync(file, { force: true })
  }
}

export function apresentacao(): Plugin {
  let building = false
  return {
    name: 'papirus-apresentacao',
    configResolved(config) {
      building = config.command === 'build'
    },
    transformIndexHtml: {
      order: 'pre',
      async handler(html, { filename }) {
        const page = /app\/index\.html$/.test(filename) ? 'app' : /privacidade\/index\.html$/.test(filename) ? 'privacidade' : /mesa\/index\.html$/.test(filename) ? 'mesa' : 'apresentacao'
        // No servidor de desenvolvimento a página continua vazia: o React a monta, como sempre.
        const body = building && page === 'apresentacao' ? html.replace('<div id="root"></div>', `<div id="root">${(await renderLanding()).replaceAll('$', '$$$$')}</div>`) : html
        return { html: body, tags: headTags(page) }
      },
    },
    generateBundle() {
      const pages = ['', 'privacidade/'].map((p) => `  <url><loc>${publicUrl()}${p}</loc></url>`).join('\n')
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages}\n</urlset>\n` })
    },
  }
}
