import { expect, test } from './fixtures.ts'
import { botaoSecao } from './areas.ts'

test('Ctrl+K: ações além da busca', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await expect(page.getByRole('button', { name: 'Ler como leitor' })).toBeVisible()
  await page.keyboard.press('Control+k')
  const input = page.getByRole('combobox', { name: 'Buscar no universo' })
  await input.fill('nova cena')
  await expect(page.getByRole('option', { name: /Nova cena/ }).first()).toBeVisible()
  await input.press('Enter')
  await expect(page.getByRole('textbox', { name: 'Texto da cena' })).toBeVisible()
  await expect(page.locator('.write-tree')).toContainText('Nova cena')

  // Sem acento e com palavras soltas: "lixeira".
  await page.keyboard.press('Control+k')
  await input.fill('lixeira')
  await input.press('Enter')
  await expect(page.getByRole('region', { name: 'Lixeira' })).toBeVisible()

  // Tema.
  await page.keyboard.press('Control+k')
  await input.fill('tema escuro')
  await input.press('Enter')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('no celular, a busca leva direto a uma aba da Mesa e a uma categoria dos Ajustes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/app/?exemplo')
  // Na Mesa o grupo ocupa o lugar da lupa: Buscar está na janelinha do primeiro botão da barra.
  const buscarDaMesa = async () => {
    await botaoSecao(page).click()
    await page.locator('#menu-mais').getByRole('button', { name: 'Buscar', exact: true }).click()
  }
  const input = page.getByRole('combobox', { name: 'Buscar no universo' })
  // "tabelas": Mesa › Regras › Dados e tabelas, sem passar por Regras.
  await page.getByRole('button', { name: 'Buscar em tudo' }).first().click()
  await input.fill('tabelas')
  await page.getByRole('option', { name: /Mesa › Regras › Dados e tabelas/ }).click()
  await expect(page.getByRole('tab', { name: 'Dados e tabelas', exact: true })).toHaveAttribute('aria-selected', 'true')
  // "sessões": Mesa › Preparar › Sessões.
  await buscarDaMesa()
  await input.fill('sessoes')
  await page.getByRole('option', { name: /Mesa › Preparar › Sessões/ }).click()
  await expect(page.getByRole('tab', { name: 'Sessões', exact: true })).toHaveAttribute('aria-selected', 'true')
  // "aparência": a categoria dos Ajustes.
  await buscarDaMesa()
  await input.fill('aparencia')
  await page.getByRole('option', { name: /Ajustes › Aparência/ }).click()
  await expect(page.getByRole('heading', { name: 'Aparência', level: 2 }).first()).toBeVisible()
})
