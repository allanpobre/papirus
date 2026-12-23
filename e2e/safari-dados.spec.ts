import { readFileSync } from 'node:fs'
import { expect, test, type Page } from './fixtures.ts'
import { abrirMenu, irPara, openPart, sairDoUniverso } from './areas.ts'

// O Safari do iPhone apaga o que um site guardou depois de 7 dias sem uso (se não estiver instalado). No iPhone
// sem instalar e sem conta, o app agora avisa uma vez, no Início, com as saídas.
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
const DESKTOP = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, userAgent: IPHONE })

test('no iPhone sem instalar: avisa uma vez no Início, só quando já há o que perder', async ({ page, context }) => {
  await context.addInitScript(() => localStorage.setItem('papirus:escrita-modo', 'pagina'))
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Meu livro')
  await page.getByRole('button', { name: 'Criar universo' }).click()

  // Universo vazio: nada para perder ainda, nada de aviso.
  const aviso = page.getByRole('note').filter({ hasText: 'o Safari pode apagar' })
  await expect(aviso).toHaveCount(0)

  await page.getByRole('button', { name: 'Começar a escrever' }).first().click()
  await page.getByRole('textbox', { name: 'Texto da cena' }).click()
  await page.keyboard.type('A primeira frase do livro.')
  await page.waitForTimeout(800)

  // No Início, o aviso (uma vez).
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Fechar o teclado' }).click().catch(() => {})
  await abrirMenu(page)
  await page.getByRole('group', { name: 'Todas as áreas' }).getByRole('button', { name: /^Início/ }).click()
  await expect(aviso).toBeVisible()
  // Guardar vem antes de instalar: o app da Tela de Início começa vazio.
  await expect(aviso).toContainText('Guarde antes: lá o app começa vazio')
  await expect(aviso.getByRole('button', { name: 'Guardar na minha conta' })).toBeVisible()
  await expect(aviso.getByRole('button', { name: 'Baixar uma cópia' })).toBeVisible()
  await aviso.getByRole('button', { name: 'Fechar o aviso' }).click()
  await expect(aviso).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Meu livro' })).toBeVisible()
  await expect(aviso).toHaveCount(0)
})

test('no computador (ou instalado) não aparece', async ({ browser }) => {
  // Um computador de verdade: sem isto, o contexto herda o iPhone do test.use acima e o aviso aparece (o teste só
  // passava quando conferia antes de o aviso chegar na tela).
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false, userAgent: DESKTOP })
  await ctx.addInitScript(() => localStorage.setItem('papirus:prefs', JSON.stringify({ tourDone: true, perfil: 'nenhum' })))
  const page = await ctx.newPage()
  await page.goto('/app/?exemplo=ostria')
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
  // O aviso chega um instante depois do título: espera um pouco antes de dizer que ele não veio.
  await page.waitForTimeout(1500)
  await expect(page.getByRole('note').filter({ hasText: 'o Safari pode apagar' })).toHaveCount(0)
  await ctx.close()
})

/** Esta página roda como app instalado (a janela do ícone), e não como aba do navegador. */
async function comoAppInstalado(page: Page) {
  await page.addInitScript(() => {
    const original = window.matchMedia.bind(window)
    window.matchMedia = (q: string) => (q.includes('display-mode') && q.includes('standalone') ? ({ matches: true, media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false } as MediaQueryList) : original(q))
  })
}

test('do Safari para o app instalado: baixar a cópia pelo aviso e trazê-la no app vazio', async ({ page, browser }) => {
  // No Safari, uma campanha com uma ficha de jogo: a Mesa também avisa (antes, só a escrita avisava).
  await page.goto('/app/')
  await page.getByRole('button', { name: 'Ver as campanhas' }).click()
  await page.getByRole('textbox', { name: /campanha/i }).fill('Torre de Sal')
  await page.getByRole('button', { name: 'Criar campanha' }).click()
  const aviso = page.getByRole('note', { name: 'Seu texto no iPhone' })
  await expect(page.getByRole('heading', { name: 'Bom te ver, mestre.' })).toBeVisible()
  await expect(aviso).toHaveCount(0)
  await openPart(page, 'Fichas')
  await page.getByRole('button', { name: 'Nova ficha' }).first().click()
  const nova = page.getByRole('dialog', { name: 'Nova ficha' })
  await nova.getByRole('textbox', { name: 'Nome' }).fill('Corvo Velho')
  await nova.getByRole('button', { name: 'Criar e fazer outra' }).click()
  await nova.getByRole('button', { name: 'Fechar' }).click()
  await irPara(page, /^Mesa/)
  await expect(aviso).toBeVisible()
  const baixar = page.waitForEvent('download')
  await aviso.getByRole('button', { name: 'Baixar uma cópia' }).click()
  // Pelos bytes, e não pelo caminho: a pasta do teste leva o nome dele, e o navegador de teste não lê caminho com acento.
  const copia = { name: 'copia.json', mimeType: 'application/json', buffer: readFileSync(await (await baixar).path()) }
  await expect(aviso).toHaveCount(0)

  // O app instalado tem um espaço só dele: outro contexto, vazio.
  const ctx = await browser.newContext({ userAgent: IPHONE, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  const app = await ctx.newPage()
  await comoAppInstalado(app)
  await app.goto('/app/')
  const vazio = app.getByRole('note', { name: 'Já escrevia no Safari?' })
  await expect(vazio).toContainText('O seu texto não sumiu')
  // Escolher "Mestrar" não esconde a explicação, e um arquivo errado diz o que houve, à vista.
  await app.getByRole('button', { name: /^Mestrar RPG/ }).click()
  await expect(vazio).toBeVisible()
  const errado = app.waitForEvent('filechooser')
  await vazio.getByRole('button', { name: 'Trazer a cópia' }).click()
  await (await errado).setFiles({ name: 'foto.json', mimeType: 'application/json', buffer: Buffer.from('nada') })
  await expect(app.getByRole('alert')).toContainText('Não foi possível importar')
  await expect(app.getByRole('alert')).toBeInViewport()
  const escolher = app.waitForEvent('filechooser')
  await vazio.getByRole('button', { name: 'Trazer a cópia' }).click()
  await (await escolher).setFiles(copia)
  await expect(app.getByRole('navigation', { name: 'Áreas' })).toBeVisible()
  await expect(app.getByText('Torre de Sal').first()).toBeAttached()
  await ctx.close()
})

test('“Instalar o app” no iPhone: com algo escrito, manda guardar antes', async ({ page }) => {
  await page.goto('/app/')
  await page.getByRole('button', { name: 'Instalar o app' }).click()
  await expect(page.locator('.install-help')).toContainText('Adicionar à Tela de Início')
  await expect(page.locator('.install-help')).not.toContainText('baixe uma cópia')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Meu livro')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect(page.getByRole('heading', { name: 'Meu livro' })).toBeVisible()
  await page.goto('/app/')
  await sairDoUniverso(page).catch(() => undefined)
  await page.getByRole('button', { name: 'Instalar o app' }).click()
  await expect(page.locator('.install-help')).toContainText('baixe uma cópia de cada universo')
})

test('o aviso do Safari vale para cada universo: a cópia de um não cala o outro', async ({ page }) => {
  await page.goto('/app/')
  const aviso = page.getByRole('note', { name: 'Seu texto no iPhone' })
  for (const nome of ['Primeiro mundo', 'Segundo mundo']) {
    if (nome === 'Segundo mundo') await page.getByRole('button', { name: 'Novo universo' }).click()
    await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill(nome)
    await page.getByRole('button', { name: 'Criar universo' }).click()
    await openPart(page, 'Fichas')
    await page.getByRole('button', { name: 'Nova ficha' }).first().click()
    const nova = page.getByRole('dialog', { name: 'Nova ficha' })
    await nova.getByRole('textbox', { name: 'Nome' }).fill('Corvo Velho')
    await nova.getByRole('button', { name: 'Criar e fazer outra' }).click()
    await nova.getByRole('button', { name: 'Fechar' }).click()
    await irPara(page, 'Início')
    await expect(aviso).toBeVisible()
    const baixar = page.waitForEvent('download')
    await aviso.getByRole('button', { name: 'Baixar uma cópia' }).click()
    await baixar
    await expect(aviso).toHaveCount(0)
    await sairDoUniverso(page)
  }
})
