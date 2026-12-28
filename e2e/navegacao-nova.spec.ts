import { expect, test } from './fixtures.ts'
import { abrirMenu, fecharModos, irPara, verModos } from './areas.ts'

/*
 * O modo no primeiro botão da barra, as partes dele ao lado e o "Menu" com os mesmos grupos dos modos. A Linha do
 * tempo mora no Mundo; a História (pistas e quem sabe o quê) tem um atalho para ela (plano 08, fase 2). No celular.
 */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

test('o modo no primeiro botão, as partes do modo na barra, a Linha do tempo no Mundo (com atalho na História), e o Menu', async ({ page }) => {
  await page.addInitScript(() => {
    const prefs = JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}')
    localStorage.setItem('papirus:prefs', JSON.stringify({ ...prefs, novaCara: true }))
  })
  await page.goto('/app/?exemplo')
  const barra = page.getByRole('navigation', { name: 'Áreas' })
  // O primeiro botão da barra é o modo aberto (toque para trocar); os outros são as partes dele.
  await expect((await verModos(page)).getByRole('button')).toHaveText(['Escrita', 'Mundo', 'Mesa', 'Organizar'])
  await fecharModos(page)
  await expect(barra.getByRole('button')).toHaveText(['Escrita', 'Início', 'Escrever', 'História', 'Publicar'])

  // A História tem a Visão, as Cenas, as pistas e quem sabe o quê; a Linha do tempo é um atalho que leva ao Mundo.
  await irPara(page, 'História')
  const partes = page.locator('[data-tour="partes"]')
  for (const nome of ['Visão', 'Cenas', 'Pistas e mistérios', 'Quem sabe o quê']) await expect(partes.getByRole('button', { name: nome })).toBeInViewport({ ratio: 0.9 })
  await expect(partes.getByRole('button', { name: /Tempo|Linha do tempo/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Linha do tempo', exact: true }).click()
  await expect(barra.getByRole('button')).toHaveText(['Mundo', 'Início', 'Fichas', 'Ligações', 'Mapas', 'Tempo'])
  await expect(barra.getByRole('button', { name: 'Linha do tempo' })).toHaveAttribute('aria-current', 'page')

  // O Menu tem os grupos dos modos, cada um com as suas partes, sem "Escolher atalhos".
  await abrirMenu(page)
  const menu = page.getByRole('group', { name: 'Todas as áreas' })
  for (const [grupo, itens] of [
    ['Escrita', ['Início', 'Escrever', 'História', 'Publicar']],
    ['Mundo', ['Início', 'Fichas', 'Ligações', 'Mapas', 'Linha do tempo', 'Wiki']],
    ['Mesa', ['Início', 'Personagens', 'O grupo sabe', 'Dados']],
  ] as const)
    await expect(menu.getByRole('group', { name: grupo, exact: true }).getByRole('button')).toHaveText([...itens])
  await expect(menu.getByRole('button', { name: /^Início/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Escolher atalhos' })).toHaveCount(0)
  await menu.getByRole('button', { name: /^Início/ }).click()
  // No celular, o Início abre com o Continuar; o livro se troca pela faixa do alto.
  await expect(page.getByRole('region', { name: 'Livro atual' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Continuar escrevendo' })).toBeInViewport()
})

test('passeio, Guia e Menu falam com os nomes da Nova cara', async ({ page }) => {
  await page.addInitScript(() => {
    const prefs = JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}')
    localStorage.setItem('papirus:prefs', JSON.stringify({ ...prefs, novaCara: true }))
  })
  await page.goto('/app/?exemplo=ostria')

  // O Menu agrupa como os modos (com “Para arrumar”, não “Organizar” dentro de Organizar).
  await abrirMenu(page)
  await expect(page.getByRole('group', { name: 'Organizar', exact: true }).getByRole('button', { name: /^Para arrumar/ })).toBeVisible()
  await page.getByRole('group', { name: 'Ferramentas' }).getByRole('button', { name: /^Guia/ }).click()

  // No Guia, a área é “História” e a Linha do tempo mora no Mundo.
  await expect(page.getByRole('heading', { name: 'História', level: 2 })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Trama', level: 2 })).toHaveCount(0)
  const historia = page.locator('section', { has: page.getByRole('heading', { name: 'História', level: 2 }) })
  await expect(historia.getByRole('button', { name: /^Linha do tempo/ })).toHaveCount(0)
  const mundo = page.locator('section', { has: page.getByRole('heading', { name: 'Mundo', level: 2 }) })
  await expect(mundo.getByRole('button', { name: /^Linha do tempo/ })).toBeVisible()

  // O passeio do Mundo diz as quatro partes (com os modos, a Linha do tempo também é do Mundo).
  await irPara(page, 'Fichas')
  await page.getByRole('button', { name: /^Como usar:/ }).first().click()
  const passeio = page.getByRole('dialog').filter({ hasText: 'As partes do Mundo' })
  await expect(passeio).toContainText('Fichas, Ligações, Mapas e a Linha do tempo')
})
