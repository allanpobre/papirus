import AxeBuilder from '@axe-core/playwright'
import { verTudo } from './areas.ts'
import { expect, test } from './fixtures.ts'

// Plano 11, fase 8: o atlas que se acende, no Início de quem tem lugares.
test('o atlas do Início do Mundo acende os lugares com resumo que aparecem no texto, e abre a ficha ao tocar', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 844 })
  // O atlas é o que cresce para quem escolheu "Crio mundos".
  await page.addInitScript(() => localStorage.setItem('papirus:prefs', JSON.stringify({ perfil: 'mundo', chegada: false })))
  await page.goto('/app/?exemplo=ostria')
  await expect(page.getByRole('heading', { name: /As Cinzas de Ostria/ }).first()).toBeVisible()
  // No celular, ele mora no Início do Mundo, e abre numa folha.
  await (await verTudo(page)).getByRole('button', { name: /^Início do Mundo/ }).click()
  await page.getByRole('button', { name: /^O seu atlas/ }).click()
  const atlas = page.locator('details.home-atlas')
  await expect(atlas).toContainText(/\d+ de \d+ lugares acesos/)
  await expect(atlas.getByRole('button').first()).toBeVisible()
  const { violations } = await new AxeBuilder({ page }).include('[aria-label="O seu atlas"]').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
})

test('quem escreve não vê o atlas no Início (tem a estante)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/app/?exemplo=ostria')
  await expect(page.getByRole('heading', { name: /As Cinzas de Ostria/ }).first()).toBeVisible()
  await verTudo(page)
  await expect(page.locator('details.home-atlas')).toHaveCount(0)
})
