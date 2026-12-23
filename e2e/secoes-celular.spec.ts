import AxeBuilder from '@axe-core/playwright'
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
  await expect(barra.getByRole('button', { name: 'Mundo: início' })).toHaveAttribute('aria-current', 'page')
  await barra.getByRole('button', { name: 'Fichas' }).tap()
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
  await expect(barra.getByRole('button', { name: 'Início', exact: true })).toHaveAttribute('aria-current', 'page')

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

test('toda seção começa por um Início, e o do Mundo cabe numa tela', async ({ page }) => {
  await page.goto('/app/?exemplo')
  const barra = page.getByRole('navigation', { name: 'Áreas' })
  for (const nome of ['Mesa', 'Organizar', 'Mundo']) {
    await botaoSecao(page).tap()
    await page.locator('#menu-mais').getByRole('button', { name: nome, exact: true }).tap()
    await expect(botaoSecao(page)).toHaveText(nome)
    await expect(barra.locator('.rail-item').nth(1)).toHaveText('Início')
  }
  const mundo = page.locator('.world-home')
  await expect(mundo.getByRole('heading', { name: 'O seu mundo.' })).toBeVisible()
  await expect(mundo.getByRole('button', { name: /^O seu atlas/ })).toBeVisible()
  await expect.poll(() => page.locator('.stage').evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1)
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity))
  const { violations } = await new AxeBuilder({ page }).include('.world-home').analyze()
  expect(violations.map((v) => v.id)).toEqual([])

  // O que falta abre numa folha, e o "voltar" do aparelho fecha.
  await mundo.getByRole('button', { name: /^O que falta no mundo/ }).tap()
  const folha = page.getByRole('dialog', { name: 'O seu mundo' })
  await expect(folha.getByRole('button', { name: 'Trazer de outro app' })).toBeVisible()
  await page.goBack()
  await expect(folha).toHaveCount(0)
  // "Nova ficha" abre a janela já nas Fichas, e o voltar traz de volta.
  await mundo.getByRole('button', { name: 'Nova ficha' }).tap()
  await expect(page.getByRole('dialog', { name: 'Nova ficha' })).toBeVisible()
})

test('na Mesa, o Início leva sempre ao Painel, mesmo saindo pelas Sessões', async ({ page }) => {
  await page.goto('/app/?exemplo')
  await botaoSecao(page).tap()
  await page.locator('#menu-mais').getByRole('button', { name: 'Mesa', exact: true }).tap()
  const inicio = page.getByRole('tab', { name: 'Preparar: início' })
  const painel = page.locator('.gm-hero')
  await expect(painel).toBeVisible()
  await page.getByRole('button', { name: 'Sessões', exact: true }).or(page.getByRole('tab', { name: 'Sessões', exact: true })).first().tap()
  await expect(painel).toHaveCount(0)
  await inicio.tap()
  await expect(painel).toBeVisible()
})

test('nenhuma parte das seções rola de lado, em 360 px', async ({ page }) => {
  test.setTimeout(60_000)
  await page.goto('/app/?exemplo')
  // Quem rola é o palco (e, na Página, a folha do texto): a medida do documento não acusa a sobra.
  const semSobra = async (onde: string) => {
    await expect(page.locator('.stage .view').first()).toBeVisible()
    const sobra = () => page.locator('.stage, .page-scroll').evaluateAll((els) => Math.max(...els.map((e) => e.scrollWidth - e.clientWidth)))
    await expect.poll(sobra, { message: onde }).toBeLessThanOrEqual(1)
  }
  const partes = page.locator('.rail-phone .rail-item:not(.rail-more-btn)')
  const esperadas = { Mundo: 5, Mesa: 4, Organizar: 4, Escrita: 4 }
  for (const [secao, quantas] of Object.entries(esperadas)) {
    await botaoSecao(page).tap()
    await page.locator('#menu-mais').getByRole('button', { name: secao, exact: true }).tap()
    if (secao === 'Escrita') {
      await expect(page.locator('.view.write.is-clean')).toBeVisible()
      await semSobra('Escrita › Página')
    }
    await sairDaPaginaLimpa(page)
    await expect(botaoSecao(page)).toHaveText(secao)
    // As partes da Mesa só chegam com a tela dela: sem esperar todas, a lista viria vazia e nada seria conferido.
    await expect(partes).toHaveCount(quantas)
    for (const parte of await partes.allTextContents()) {
      if (parte === 'Escrever') continue // a Página já foi vista ao entrar na Escrita
      const botao = partes.filter({ hasText: parte })
      await botao.tap()
      await expect(botao.and(page.locator('[aria-current="page"], [aria-selected="true"]'))).toBeVisible()
      await semSobra(`${secao} › ${parte}`)
    }
  }
})

test('Mundo e Mesa em 360 px: nada por cima do grupo, eventos à vista e Rolar e Wiki no Início do Mundo', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/app/?exemplo')
  await botaoSecao(page).tap()
  await page.locator('#menu-mais').getByRole('button', { name: 'Mesa', exact: true }).tap()
  // O alto da Mesa: o grupo, a ajuda, o convite e o ⋯ na mesma linha, sem um cobrir o outro.
  const alto = page.locator('.rpg-view > .view-top')
  await expect(alto.getByRole('combobox', { name: 'Grupo' })).toBeVisible()
  await expect(alto.getByRole('button', { name: 'Convidar jogadores' })).toBeVisible()
  const caixas = await alto.locator('select, button').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0).map((r) => [r.left, r.right, r.top]))
  expect(caixas.length).toBeGreaterThanOrEqual(4)
  caixas.sort((a, b) => a[0] - b[0])
  for (let i = 1; i < caixas.length; i++) expect(caixas[i][0], `o ${i + 1}º controle do alto`).toBeGreaterThanOrEqual(caixas[i - 1][1] - 0.5)
  expect(caixas.at(-1)![1]).toBeLessThanOrEqual(360)

  await botaoSecao(page).tap()
  await page.locator('#menu-mais').getByRole('button', { name: 'Mundo', exact: true }).tap()
  await expect(page.locator('.world-home').getByRole('button', { name: 'Rolar no mundo' })).toBeVisible()
  await expect(page.locator('.world-home').getByRole('button', { name: 'Wiki' })).toBeVisible()
  // A Linha do tempo: o primeiro evento aparece inteiro sem rolar, e as festas abrem com um toque.
  await page.locator('.rail-phone').getByRole('button', { name: 'Linha do tempo' }).tap()
  await expect(page.locator('.tl-card').first()).toBeInViewport({ ratio: 1 })
  const festa = page.locator('.feast-chip').first()
  await expect(festa).toBeHidden()
  await page.getByText(/festas? de todo ano/).tap()
  await expect(festa).toBeVisible()
})
