// Conta quantas coisas dá para tocar em cada tela, no celular (390 x 844), sem rolar.
// Abre o exemplo de Oz, passa por cada tela e conta o que está à vista e livre (botões, links, campos, abas):
//  - "moldura": o que fica fixo em volta (alto com os modos, barra de baixo, faixa do exemplo);
//  - "controles da tela": o que a tela oferece para fazer (a meta é até uns 12);
//  - "conteúdo": cartas, marcadores do mapa e itens de lista, que são o que a tela mostra (conta aparte; a regra é aproximada).
// Uso: node scripts/contar-toques.mjs [--url=http://localhost:5179] [--detalhes] [--telas=Fichas,Mapas]
// (servidor de pé: `npx vite --port 5179 --strictPort`; PW_CHROMIUM_PATH aponta para um Chromium instalado)
import { chromium } from '@playwright/test'

const arg = (nome, padrao) => process.argv.find((a) => a.startsWith(`--${nome}=`))?.split('=')[1] ?? padrao
const BASE = arg('url', 'http://localhost:5179')
const SO = arg('telas', '')
const DETALHES = process.argv.includes('--detalhes')
const META = 12

const modos = (p) => p.getByRole('navigation', { name: 'Modos' })
const barra = (p) => p.getByRole('navigation', { name: 'Áreas' })
// No celular, os modos moram no primeiro botão da barra: um toque a mais para trocar.
const secao = (p) => barra(p).getByRole('button', { name: /: seções e menu$/ })
const modo = (nome) => async (p) => {
  if (!(await modos(p).count())) await secao(p).click()
  await modos(p).first().getByRole('button', { name: nome, exact: true }).click()
}
const area = (nome) => (p) => barra(p).getByRole('button', { name: new RegExp(`^${nome}`) }).first().click()
const parte = (nome) => async (p) => {
  await modo('Mundo')(p)
  await p.locator('[data-tour="partes"]').getByRole('button', { name: nome }).click()
}
const parteHistoria = (nome) => async (p) => {
  await modo('Escrita')(p)
  await area('História')(p)
  await p.locator('[data-tour="partes"]').getByRole('button', { name: nome }).click()
}
const menu = async (p) => {
  await secao(p).click()
  await p.locator('#menu-mais').getByRole('button', { name: 'Mais', exact: true }).click()
}

const TODAS = [
  ['Início', async (p) => (await modo('Escrita')(p), area('Início')(p))],
  ['Escrever', async (p) => (await modo('Escrita')(p), area('Escrever')(p))],
  ['Publicar', async (p) => (await modo('Escrita')(p), area('Publicar')(p))],
  ['Fichas', parte('Fichas')],
  ['Ligações', parte('Ligações')],
  ['Mapas', parte('Mapas')],
  ['Linha do tempo', parteHistoria('Linha do tempo')],
  ['Pistas e mistérios', parteHistoria('Pistas e mistérios')],
  ['Quem sabe o quê', parteHistoria('Quem sabe o quê')],
  ['Mesa', modo('Mesa')],
  ['Menu', menu],
]

const TELAS = SO ? TODAS.filter(([n]) => SO.split(',').includes(n)) : TODAS

/** O que dá para tocar agora: à vista, sem rolar e sem nada por cima. */
function contar() {
  const alvos = 'button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=tab], [role=switch], [role=checkbox], [role=radio]'
  const vistos = new Set()
  const lista = []
  for (const el of document.querySelectorAll(alvos)) {
    if (el.closest('[inert]')) continue
    const r = el.getBoundingClientRect()
    if (r.width < 6 || r.height < 6) continue
    if (r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) continue
    const css = getComputedStyle(el)
    if (css.visibility === 'hidden' || css.display === 'none' || Number(css.opacity) === 0) continue
    // Livre: no centro (dentro da tela), o elemento de cima é ele mesmo ou parte dele.
    const x = Math.min(Math.max(r.left + r.width / 2, 1), innerWidth - 1)
    const y = Math.min(Math.max(r.top + r.height / 2, 1), innerHeight - 1)
    const topo = document.elementFromPoint(x, y)
    if (!topo || !(el === topo || el.contains(topo) || topo.contains(el))) continue
    if (vistos.has(el)) continue
    vistos.add(el)
    // Da tela é o que está dentro da área da tela; o resto (alto com os modos, faixa do exemplo, barra de baixo) é moldura.
    const fixo = !el.closest('.view')
    // Conteúdo: cartas, marcadores do mapa, itens de lista. É o que a tela mostra, não um controle dela (conta aparte, aproximado).
    const conteudo = !!el.closest('li, article, .pin, .atlas-region-label, .atlas-road-label, .place-card, [class*="card"], [class*="event"], [class*="lane"]')
    const nome = (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || el.getAttribute('title') || el.tagName).replace(/\s+/g, ' ').trim().slice(0, 40)
    lista.push({ fixo, conteudo, nome })
  }
  return lista
}

const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {})
const linhas = []
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  await ctx.addInitScript(() => localStorage.setItem('papirus:prefs', JSON.stringify({ tourDone: true })))
  const page = await ctx.newPage()
  await page.goto(`${BASE}/app/?exemplo`, { waitUntil: 'networkidle' })
  await barra(page).first().waitFor()
  await page.waitForTimeout(1200)
  for (const [nome, ir] of TELAS) {
    try {
      await ir(page)
    } catch (e) {
      linhas.push({ nome, erro: String(e.message).split('\n')[0] })
      continue
    }
    // Espera a tela parar de animar (cartões entram aos poucos).
    await page.waitForTimeout(1500)
    const itens = await page.evaluate(contar)
    linhas.push({ nome, moldura: itens.filter((i) => i.fixo).length, controles: itens.filter((i) => !i.fixo && !i.conteudo).length, conteudo: itens.filter((i) => !i.fixo && i.conteudo).length, itens })
  }
} finally {
  await browser.close()
}

console.log(`\nCelular de 390 x 844, sem rolar (meta da tela: até ${META}):\n`)
console.log('| Tela | Moldura | Controles da tela | Conteúdo (cartas, marcadores, itens) |\n| --- | ---: | ---: | ---: |')
for (const l of linhas) {
  if (l.erro) console.log(`| ${l.nome} | – | não abriu: ${l.erro} | – |`)
  else console.log(`| ${l.nome} | ${l.moldura} | ${l.controles}${l.controles > META ? ' ⚠' : ''} | ${l.conteudo} |`)
}
if (DETALHES) {
  for (const l of linhas.filter((x) => !x.erro)) {
    console.log(`\n${l.nome}: ${l.itens.filter((i) => !i.fixo && !i.conteudo).map((i) => i.nome).join(' · ')}`)
  }
}
process.exit(0)
