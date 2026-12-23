// Fotografa uma tela do celular e põe ao lado do desenho aprovado, numa folha só, dizendo o que cortou ou transbordou.
// Uso: node scripts/conferir-tela.mjs "Mundo > Fichas" [--desenho=w-fichas] [--exemplo=ostria] [--tocar="Nova ficha"] [--saida=pasta]
//  - o caminho é "Seção" ou "Seção > Parte", com os nomes da barra ("Mesa > Codex"); sem nada, é o Início do universo;
//  - --tocar abre algo na tela antes da foto (pode repetir, na ordem);
//  - --desenho é um nome de docs/desenhos (ver indice.md) ou o caminho de uma imagem;
//  - --exemplo: oz (o padrão), ostria ou alienista.
// Precisa do servidor de pé: `npx vite --port 5179 --strictPort` (PW_CHROMIUM_PATH aponta para um Chromium instalado).
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import { chromium } from '@playwright/test'

const args = process.argv.slice(2)
const todos = (nome) => args.filter((a) => a.startsWith(`--${nome}=`)).map((a) => a.slice(nome.length + 3))
const [caminho = ''] = args.filter((a) => !a.startsWith('--'))
const [secao, parte] = caminho.split('>').map((x) => x.trim())
const exemplo = todos('exemplo')[0] ?? 'oz'
const desenho = todos('desenho')[0]
const saida = todos('saida')[0] ?? 'personas-saida/telas'
const base = todos('url')[0] ?? 'http://localhost:5179'

const arquivo = desenho && (existsSync(desenho) ? desenho : join('docs/desenhos', `${desenho}.webp`))
if (arquivo && !existsSync(arquivo)) {
  console.error(`Não achei o desenho "${desenho}". Os nomes estão em docs/desenhos/indice.md.`)
  process.exit(1)
}
mkdirSync(saida, { recursive: true })

const TAMANHOS = [
  ['390 claro', 390, 844, 'light'],
  ['360 claro', 360, 740, 'light'],
  ['390 escuro', 390, 844, 'dark'],
]
const navegador = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {})

/** O que uma foto não conta sozinha: rolagem de lado, nomes cortados e quanto a tela rola. */
const medir = () => {
  const palco = document.querySelector('.stage') ?? document.scrollingElement
  const naVista = (e) => {
    const r = e.getBoundingClientRect()
    // Até 1 px é texto só para o leitor de tela (sr-only): não está à vista.
    return r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight
  }
  const cortados = [...document.querySelectorAll('button, a, h1, h2, h3, .rail-label, label')]
    .filter((e) => naVista(e) && getComputedStyle(e).overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 1)
    .map((e) => e.textContent.trim().replace(/\s+/g, ' ').slice(0, 40))
  return {
    // O que sobra atrás de um "overflow: hidden" (o fundo da imagem, por exemplo) não rola: tentar rolar é que diz.
    lado: [document.scrollingElement, palco].reduce((maior, e) => {
      const antes = e.scrollLeft
      e.scrollLeft = 9999
      const rolou = /hidden|clip/.test(getComputedStyle(e).overflowX) ? 0 : e.scrollLeft - antes
      e.scrollLeft = antes
      return Math.max(maior, rolou)
    }, 0),
    telas: Math.round((palco.scrollHeight / palco.clientHeight) * 10) / 10,
    toques: [...document.querySelectorAll('button, a[href], input, select, textarea, summary')].filter(naVista).length,
    cortados: [...new Set(cortados)],
  }
}

async function fotografar([nome, width, height, colorScheme]) {
  const contexto = await navegador.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, colorScheme })
  const page = await contexto.newPage()
  page.setDefaultTimeout(12_000)
  await page.addInitScript(() => {
    // Quem já conhece o app: sem a pergunta do perfil nem o convite do passeio por cima da tela.
    if (!localStorage.getItem('papirus:prefs')) localStorage.setItem('papirus:prefs', JSON.stringify({ perfil: 'nenhum', tourDone: true }))
  })
  await page.goto(`${base}/app/?exemplo${exemplo === 'oz' ? '' : `=${exemplo}`}`)
  const barra = page.getByRole('navigation', { name: 'Áreas' })
  await page.locator('.home').first().waitFor()
  if (secao) {
    await barra.getByRole('button', { name: /: seções e menu$/ }).click()
    await page.locator('#menu-mais').getByRole('button', { name: secao, exact: true }).click()
  }
  if (parte) await barra.locator('.rail-item:not(.rail-more-btn)', { hasText: new RegExp(`^${parte}$`) }).click()
  for (const alvo of todos('tocar')) {
    await page.waitForTimeout(600)
    await page.getByRole('button', { name: alvo }).or(page.getByRole('tab', { name: alvo })).first().click()
  }
  await page.waitForTimeout(1500)
  const foto = await page.screenshot({ path: join(saida, `${nome.replace(' ', '-')}.png`) })
  const conta = await page.evaluate(medir)
  await contexto.close()
  return { nome, foto, conta }
}

try {
  const fotos = await Promise.all(TAMANHOS.map(fotografar))
  for (const { nome, conta } of fotos)
    console.log(
      `${nome}: ${conta.telas} tela(s) de altura · ${conta.toques} coisas para tocar à vista${conta.lado > 1 ? ` · ROLA DE LADO ${conta.lado} px` : ''}${conta.cortados.length ? ` · CORTADO: ${conta.cortados.join(' | ')}` : ''}`,
    )
  const imagem = (bytes, tipo) => `data:image/${tipo};base64,${bytes.toString('base64')}`
  const colunas = [
    ...(arquivo ? [['desenho', imagem(readFileSync(arquivo), extname(arquivo).slice(1).replace('jpg', 'jpeg'))]] : []),
    ...fotos.map(({ nome, foto }) => [nome, imagem(foto, 'png')]),
  ]
  const folha = await navegador.newPage({ viewport: { width: colunas.length * 370 + 10, height: 830 } })
  await folha.setContent(
    `<body style="margin:0;padding:5px;display:flex;gap:10px;background:#777;font:14px sans-serif;color:#fff">${colunas.map(([n, src]) => `<div style="width:360px">${n}<img style="width:360px;display:block" src="${src}"></div>`).join('')}</body>`,
  )
  await folha.screenshot({ path: join(saida, 'folha.png') })
  console.log(`Folha: ${join(saida, 'folha.png')}`)
} catch (e) {
  console.error(`Não deu para fotografar: ${String(e.message).split('\n')[0]}`)
  console.error('Confira se o servidor está de pé e se o caminho usa os nomes da barra.')
  process.exitCode = 1
} finally {
  await navegador.close()
}
