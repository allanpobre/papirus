import { expect, test } from './fixtures.ts'
import { irPara } from './areas.ts'

/*
 * Os modos (dezembro de 2026): Escrita, Mundo e Mesa. Cada modo mostra no menu só as partes dele, o modo
 * segue a tela (abrir uma ficha leva ao Mundo; o voltar traz de volta), o app lembra o modo de cada
 * universo, e em Ajustes › Menu e ajuda dá para voltar ao menu de antes.
 */

test.describe('no celular', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('o modo segue a tela: a ficha aberta pela busca leva ao Mundo, e o voltar traz de volta', async ({ page }) => {
    await page.goto('/app/?exemplo=ostria')
    const modos = page.getByRole('navigation', { name: 'Modos' })
    await expect(modos.getByRole('button', { name: 'Escrita' })).toHaveAttribute('aria-current', 'true')
    await irPara(page, 'Escrever')

    // Uma ficha aberta pela busca: o modo passa para o Mundo, com as partes dele na barra.
    await page.keyboard.press('Control+k')
    const busca = page.getByRole('dialog', { name: 'Buscar' })
    await busca.getByRole('combobox').or(busca.getByRole('textbox')).first().fill('Kael')
    await busca.getByRole('option', { name: /Kael/ }).first().click()
    await expect(modos.getByRole('button', { name: 'Mundo' })).toHaveAttribute('aria-current', 'true')
    await expect(page.getByRole('navigation', { name: 'Partes do mundo' })).toBeVisible()

    // O voltar do aparelho: de volta ao Escrever, no modo Escrita.
    await page.goBack()
    await expect(modos.getByRole('button', { name: 'Escrita' })).toHaveAttribute('aria-current', 'true')
    await expect(page.getByRole('navigation', { name: 'Áreas' }).getByRole('button', { name: 'Escrever' })).toHaveAttribute('aria-current', 'page')
  })

  test('na Mesa, as quatro partes na barra; fora dela (nos Ajustes), elas levam de volta à parte escolhida', async ({ page }) => {
    await page.goto('/app/?exemplo=ostria')
    await irPara(page, 'Mesa')
    const barra = page.getByRole('navigation', { name: 'Áreas' })
    await barra.getByRole('tab', { name: 'Personagens' }).click()
    await expect(barra.getByRole('tab', { name: 'Personagens' })).toHaveAttribute('aria-selected', 'true')
    // As partes não se repetem no alto da Mesa.
    await expect(page.locator('.rpg-view .view-top-parts')).toHaveCount(0)

    // Os Ajustes são de todos os modos: a Mesa continua aberta no menu.
    await irPara(page, 'Menu')
    await page.getByRole('group', { name: 'Todas as áreas' }).getByRole('button', { name: /^Ajustes/ }).click()
    await expect(page.getByRole('navigation', { name: 'Modos' }).getByRole('button', { name: 'Mesa' })).toHaveAttribute('aria-current', 'true')
    await barra.getByRole('group', { name: 'Partes da Mesa' }).getByRole('button', { name: 'Codex' }).click()
    await expect(barra.getByRole('tab', { name: 'Codex' })).toHaveAttribute('aria-selected', 'true')
  })
})

test.describe('campanha, no celular', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('só Mundo, Mesa e Organizar (sem a Escrita), e o botão "Seus universos" no alto leva à tela inicial', async ({ page }) => {
    await page.goto('/app/')
    await page.getByRole('navigation', { name: 'Setores' }).getByRole('button', { name: 'Campanhas' }).click()
    await page.getByRole('textbox', { name: 'Nome da campanha' }).fill('Mar')
    await page.getByRole('button', { name: 'Criar campanha' }).click()
    await expect(page.locator('.mesa-bar')).toBeVisible()
    const modos = page.getByRole('navigation', { name: 'Modos' })
    await expect(modos.getByRole('button')).toHaveText(['Mundo', 'Mesa', 'Organizar'])
    await expect(modos.getByRole('button', { name: 'Mesa' })).toHaveAttribute('aria-current', 'true')
    await expect(modos.getByRole('button', { name: 'Escrita' })).toHaveCount(0)

    // A História (do Menu) abre no Mundo, sem trazer a Escrita de volta.
    await irPara(page, 'Menu')
    await page.getByRole('group', { name: 'Todas as áreas' }).getByRole('button', { name: /^História/ }).click()
    await expect(modos.getByRole('button', { name: 'Escrita' })).toHaveCount(0)
    await expect(modos.getByRole('button', { name: 'Mundo' })).toHaveAttribute('aria-current', 'true')

    // "Seus universos" à vista no alto: um toque e está na tela inicial.
    await page.getByRole('button', { name: 'Sair deste universo', exact: true }).click()
    await expect(page.getByRole('navigation', { name: 'Setores' })).toBeVisible()
  })
})

test('o app lembra o modo de cada universo, e “Usar modos” desligado volta ao menu de antes', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  const modos = page.getByRole('navigation', { name: 'Modos' })
  const menu = page.getByRole('navigation', { name: 'Áreas' })
  await irPara(page, 'Mundo')
  await expect(menu.getByRole('button', { name: 'Ligações' })).toBeVisible()
  await expect(menu.getByRole('button', { name: 'Escrever' })).toHaveCount(0)

  // O Início é de todos os modos: abrir o Início não tira do Mundo, nem depois de recarregar.
  await menu.getByRole('button', { name: 'Início' }).click()
  await page.reload()
  await expect(modos.getByRole('button', { name: 'Mundo' })).toHaveAttribute('aria-current', 'true')

  // Ajustes › Menu e ajuda › Usar modos: desligado, o menu de antes (Mundo e História como entradas).
  await irPara(page, /^Ajustes e dados/)
  await page.getByRole('navigation', { name: 'Categorias dos ajustes' }).getByRole('button', { name: 'Menu e ajuda' }).click()
  const usar = page.getByRole('switch', { name: /^Usar modos/ })
  await expect(usar).toBeChecked()
  await page.getByText(/^Usar modos/).click()
  await expect(usar).not.toBeChecked()
  await expect(modos).toHaveCount(0)
  await expect(menu.getByRole('button', { name: 'Escrever', exact: true })).toBeVisible()
  await expect(menu.getByRole('button', { name: 'Mundo', exact: true })).toBeVisible()
  await expect(menu.getByRole('button', { name: 'História', exact: true })).toBeVisible()
  await page.reload()
  await expect(modos).toHaveCount(0)
  await page.getByText(/^Usar modos/).click()
  await expect(modos.getByRole('button', { name: 'Mundo' })).toBeVisible()
})
