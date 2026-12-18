import AxeBuilder from '@axe-core/playwright'
import { expect, test } from './fixtures.ts'

// Busca com erro de digitação ("doroti") achava nada e só oferecia criar uma ficha nova (auditoria 23).
test('a busca sugere o nome certo, e não oferece criar ficha para uma ação nem para um nome que já existe', async ({ page }) => {
  await page.goto('/app/?exemplo')
  await expect(page.getByRole('navigation', { name: 'Áreas' })).toBeVisible()
  await page.getByRole('button', { name: 'Buscar em tudo' }).first().click()
  const busca = page.getByRole('dialog', { name: 'Buscar' })
  const campo = busca.getByRole('combobox').or(busca.getByRole('textbox')).first()

  await campo.fill('doroti')
  const opcoes = busca.getByRole('option')
  await expect(opcoes.first()).toContainText('Você quis dizer Dorothy?')
  await expect(opcoes.last()).toContainText('Criar ficha “doroti”')
  await page.keyboard.press('Enter')
  await expect(busca).toHaveCount(0)
  await expect(page.locator('#entity-name')).toHaveValue('Dorothy')

  await page.keyboard.press('Control+k')
  await campo.fill('nova cena')
  await expect(busca.getByRole('option').first()).toContainText('Nova cena')
  await expect(busca.getByRole('option', { name: /Criar ficha/ })).toHaveCount(0)

  await campo.fill('Dorothy')
  await expect(busca.getByRole('option', { name: /Criar ficha/ })).toHaveCount(0)
})

// Plano 11, fase 3f: a ficha leva rosto, o trecho traz a palavra marcada e o resultado ativo tem atalhos.
test('a busca marca a palavra, mostra o rosto da ficha e leva às Ligações pelo atalho', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 })
  await page.goto('/app/?exemplo')
  await expect(page.getByRole('navigation', { name: 'Áreas' }).or(page.getByRole('button', { name: 'Buscar em tudo' }).first())).toBeVisible()
  await page.getByRole('button', { name: 'Buscar em tudo' }).first().click()
  const busca = page.getByRole('dialog', { name: 'Buscar' })
  const campo = busca.getByRole('combobox').or(busca.getByRole('textbox')).first()

  await campo.fill('Dorothy')
  const primeira = busca.getByRole('option').first()
  await expect(primeira.locator('.rosto')).toBeVisible()
  await expect(primeira.locator('mark.palette-mark')).toContainText(/Dorothy/i)
  await expect(primeira.locator('.palette-chip', { hasText: 'Ligações' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

  await primeira.locator('.palette-chip', { hasText: 'Ligações' }).click()
  await expect(busca).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Ligações' }).first()).toBeVisible()
})

for (const scheme of ['light', 'dark'] as const) {
  test(`a busca com a palavra marcada e os atalhos não tem violações de acessibilidade (${scheme}, celular)`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 390, height: 780 })
    await page.goto('/app/?exemplo')
    await page.getByRole('button', { name: 'Buscar em tudo' }).first().click()
    const busca = page.getByRole('dialog', { name: 'Buscar' })
    await busca.getByRole('combobox').or(busca.getByRole('textbox')).first().fill('Dorothy')
    await expect(busca.locator('mark.palette-mark').first()).toBeVisible()
    const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
  })
}

test('Ctrl+Enter na busca abre as Ligações da ficha', async ({ page }) => {
  await page.goto('/app/?exemplo')
  await page.getByRole('button', { name: 'Buscar em tudo' }).first().click()
  const busca = page.getByRole('dialog', { name: 'Buscar' })
  await busca.getByRole('combobox').or(busca.getByRole('textbox')).first().fill('Dorothy')
  await expect(busca.getByRole('option').first()).toContainText('Dorothy')
  await page.keyboard.press('Control+Enter')
  await expect(busca).toHaveCount(0)
  await expect(page.locator('.graph, .focus-mural, [aria-label*="Ligações"]').first()).toBeVisible()
})
