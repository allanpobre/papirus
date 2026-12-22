import { expect, test, type Page } from './fixtures.ts'
import { abrirMenu, verTudo } from './areas.ts'

/** Celular: o "voltar" do Android é o voltar do navegador. */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

const h1 = (page: Page) => page.locator('main h1').first()
/** A busca: no Início, o botão do alto; nas outras telas, pelo "Mais". */
async function buscar(page: Page) {
  const top = page.getByRole('button', { name: 'Buscar em tudo' }).first()
  if (!(await top.isVisible())) await abrirMenu(page)
  await page.getByRole('button', { name: 'Buscar em tudo' }).first().click()
}
const abrirFichas = async (page: Page) => (await verTudo(page)).getByRole('button', { name: /\d+ fichas$/ }).click()

test('voltar do aparelho: telas, ficha aberta e lista, sem sair do app', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await expect(page.getByRole('button', { name: 'Continuar escrevendo' })).toBeVisible()

  await page.locator('.entry-today').getByRole('button', { name: 'Mundo', exact: true }).click()
  await expect(h1(page)).toHaveText('O seu mundo.')
  await page.getByRole('navigation', { name: 'Partes do mundo' }).getByRole('button', { name: 'Fichas' }).click()
  await expect(h1(page)).toHaveText('Fichas')
  await page.locator('.entity-row-name', { hasText: /^Kael$/ }).click()
  await expect(page.getByRole('textbox', { name: 'Nome', exact: true })).toHaveValue('Kael')

  // Voltar: da ficha para a lista; da lista para o Início do Mundo e o do universo. O app continua aberto.
  await page.goBack()
  await expect(page.getByRole('textbox', { name: 'Nome', exact: true })).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Lista de fichas' })).toBeVisible()
  await page.goBack()
  await expect(h1(page)).toHaveText('O seu mundo.')
  await page.goBack()
  await expect(page.getByRole('button', { name: 'Continuar escrevendo' })).toBeVisible()

  // Avançar também funciona (navegador).
  await page.goForward()
  await expect(h1(page)).toHaveText('O seu mundo.')
  await page.goForward()
  await expect(h1(page)).toHaveText('Fichas')

  // A seta do próprio app volta de verdade: depois dela, "voltar" vai para o Início, e não de novo para a ficha.
  await page.locator('.entity-row-name', { hasText: /^Mira$/ }).click()
  await page.getByRole('button', { name: 'Voltar para a lista' }).click()
  await expect(page.getByRole('region', { name: 'Lista de fichas' })).toBeVisible()
  await page.goBack()
  await expect(h1(page)).toHaveText('O seu mundo.')
  await page.goBack()
  await expect(page.getByRole('button', { name: 'Continuar escrevendo' })).toBeVisible()
})

test('voltar do aparelho fecha a janela de cima antes de sair da tela', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await expect(page.getByRole('button', { name: 'Continuar escrevendo' })).toBeVisible()
  await abrirFichas(page)
  await expect(h1(page)).toHaveText('Fichas')

  // A folha "Mais" do celular.
  await abrirMenu(page)
  await expect(page.getByRole('group', { name: 'Todas as áreas' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('group', { name: 'Todas as áreas' })).toHaveCount(0)
  await expect(h1(page)).toHaveText('Fichas')

  // Busca: voltar fecha a busca e fica nas Fichas.
  await buscar(page)
  await expect(page.getByRole('dialog', { name: 'Buscar' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('dialog', { name: 'Buscar' })).toHaveCount(0)
  await expect(h1(page)).toHaveText('Fichas')

  // Fechar pelo X não deixa passo sobrando: o próximo "voltar" já vai para o Início.
  await buscar(page)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Buscar' })).toHaveCount(0)
  await page.goBack()
  await expect(page.getByRole('button', { name: 'Continuar escrevendo' })).toBeVisible()

  // Escolher um resultado da busca leva à ficha; "voltar" volta para onde estava.
  await buscar(page)
  await page.getByRole('combobox', { name: 'Buscar no universo' }).fill('Mira')
  await page.getByRole('option', { name: /Mira/ }).first().click()
  await expect(page.getByRole('textbox', { name: 'Nome', exact: true })).toHaveValue('Mira')
  await page.goBack()
  await expect(page.getByRole('button', { name: 'Continuar escrevendo' })).toBeVisible()
})

test('voltar entre a lista de universos e o universo, e reabrir no mesmo lugar', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await expect(page.getByRole('button', { name: 'Continuar escrevendo' })).toBeVisible()
  await page.getByRole('button', { name: 'Mais do universo' }).click()
  await page.getByRole('button', { name: 'Seus universos' }).click()
  await expect(page.getByRole('navigation', { name: 'Setores' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('button', { name: 'Continuar escrevendo' })).toBeVisible()

  // O Android fecha o app em segundo plano: ao reabrir, a mesma ficha está aberta.
  await abrirFichas(page)
  await page.locator('.entity-row-name', { hasText: /^Ilsa$/ }).click()
  await expect(page.getByRole('textbox', { name: 'Nome', exact: true })).toHaveValue('Ilsa')
  await page.reload()
  await expect(page.getByRole('textbox', { name: 'Nome', exact: true })).toHaveValue('Ilsa')
  // E o "voltar" continua sabendo o caminho.
  await page.goBack()
  await expect(page.getByRole('region', { name: 'Lista de fichas' })).toBeVisible()
})

test('uma sequência longa de "voltar" refaz o caminho, e a cena aberta volta depois de recarregar', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await expect(page.getByRole('button', { name: 'Continuar escrevendo' })).toBeVisible()
  await abrirFichas(page)
  await page.locator('.entity-row-name', { hasText: /^Kael$/ }).click()
  // Com os modos, a Linha do tempo é uma parte do Mundo: da ficha, um passo só.
  await page.getByRole('navigation', { name: 'Partes do mundo' }).getByRole('button', { name: 'Linha do tempo' }).click()
  await expect(h1(page)).toHaveText('Linha do tempo')
  await page.goBack()
  await expect(page.getByRole('textbox', { name: 'Nome', exact: true })).toHaveValue('Kael')
  await page.goBack()
  await expect(page.getByRole('region', { name: 'Lista de fichas' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('button', { name: 'Continuar escrevendo' })).toBeVisible()

  // Escrevendo numa cena: recarregar (como quando o Android fecha o app) abre a mesma cena.
  await page.getByRole('button', { name: 'Continuar escrevendo' }).click()
  const title = await page.getByRole('textbox', { name: 'Título da cena' }).inputValue()
  await page.reload()
  await expect(page.getByRole('textbox', { name: 'Título da cena' })).toHaveValue(title)
  await page.goBack()
  await expect(page.getByRole('button', { name: 'Continuar escrevendo' })).toBeVisible()
})
