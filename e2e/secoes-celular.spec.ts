import { expect, test } from '@playwright/test'
import { botaoSecao, escolherLivro, sairDaPaginaLimpa } from './areas.ts'

/** A barra do celular por seções: o primeiro botão diz onde se está, troca de seção e guarda o resto do menu em "Mais". */
test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true })

test('o primeiro botão diz a seção, troca de seção e cada uma lembra onde se parou', async ({ page }) => {
  await page.goto('/app/?exemplo')
  const barra = page.getByRole('navigation', { name: 'Áreas' })
  const janela = page.getByRole('group', { name: 'Seções e menu' })
  const secao = async (nome: string) => {
    await botaoSecao(page).tap()
    await janela.getByRole('navigation', { name: 'Modos' }).getByRole('button', { name: nome }).tap()
    await expect(janela).toHaveCount(0)
  }
  await expect(botaoSecao(page)).toHaveText('Escrita')

  // Mundo: a barra mostra as partes dele, e uma ficha aberta fica guardada.
  await secao('Mundo')
  await expect(botaoSecao(page)).toHaveText('Mundo')
  await expect(barra.getByRole('button', { name: 'Fichas' })).toHaveAttribute('aria-current', 'page')
  await page.locator('.entity-row', { hasText: 'Dorothy' }).first().tap()
  const ficha = page.getByRole('article', { name: /^Ler a ficha/ })
  await expect(ficha).toBeVisible()

  // Escrita: a Página, só com o texto. Ali, a janela tem também as partes da Escrita.
  await secao('Escrita')
  await expect(page.locator('.view.write.is-clean')).toBeVisible()
  await botaoSecao(page).tap()
  await expect(janela.getByRole('button', { name: 'Publicar' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(janela).toHaveCount(0)

  // De volta ao Mundo: a mesma ficha. Tocar na seção já aberta leva ao começo dela.
  await secao('Mundo')
  await expect(ficha).toBeVisible()
  await secao('Mundo')
  await expect(ficha).toHaveCount(0)

  // O Início, vindo do Mundo, abre com a barra da Escrita e o botão dele aceso.
  await botaoSecao(page).tap()
  await expect(janela.getByRole('button', { name: 'Publicar' })).toBeHidden()
  await janela.getByRole('button', { name: 'Início' }).tap()
  await expect(botaoSecao(page)).toHaveText('Escrita')
  await expect(barra.getByRole('button', { name: 'Início' })).toHaveAttribute('aria-current', 'page')

  // "Mais" abre o Menu inteiro, e o "voltar" do aparelho fecha.
  await botaoSecao(page).tap()
  await janela.getByRole('button', { name: 'Mais' }).tap()
  const tudo = page.getByRole('group', { name: 'Todas as áreas' })
  await expect(tudo.getByRole('button', { name: /Ajustes/ })).toBeAttached()
  await page.goBack()
  await expect(tudo).toHaveCount(0)
  await expect(botaoSecao(page)).toHaveText('Escrita')
})

test('nenhum nome cortado na barra, em 360 px, nas quatro seções', async ({ page }) => {
  await page.goto('/app/?exemplo')
  for (const nome of ['Mundo', 'Mesa', 'Organizar', 'Escrita']) {
    await botaoSecao(page).tap()
    await page.locator('#menu-mais').getByRole('button', { name: nome, exact: true }).tap()
    await sairDaPaginaLimpa(page)
    await expect(botaoSecao(page)).toHaveText(nome)
    const cortados = await page.locator('.rail-phone .rail-label').evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent))
    expect(cortados, nome).toEqual([])
  }
})

test('trocar de livro no Mundo não é desfeito ao voltar para a Escrita', async ({ page }) => {
  await page.goto('/app/?exemplo')
  const janela = page.locator('#menu-mais')
  const secao = async (nome: string) => {
    await botaoSecao(page).tap()
    await janela.getByRole('button', { name: nome, exact: true }).tap()
  }
  await escolherLivro(page, /O Mágico de Oz/)
  await page.getByRole('navigation', { name: 'Áreas' }).getByRole('button', { name: 'Escrever' }).tap()
  const pagina = page.locator('.view.write.is-clean')
  await expect(pagina).toBeVisible()
  await secao('Mundo')
  await escolherLivro(page, /A Rainha Zixi de Ix/)
  await secao('Escrita')
  await expect(pagina).toBeVisible()
  await secao('Início')
  await expect(page.getByRole('region', { name: 'Livro atual' })).toContainText('Zixi')
})
