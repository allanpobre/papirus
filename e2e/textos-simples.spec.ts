import { expect, test } from './fixtures.ts'
import { abrirCenas, irPara, verPor } from './areas.ts'

// Auditoria 21: textos sem jargão ("sem cartão") e sem "clique" no celular.
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

test('as Cenas dizem "sem planejar" e o mapa pede "Toque no mapa"', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await abrirCenas(page)
  await verPor(page, 'Mural')
  await expect(page.getByText(/sem planejar/).first()).toBeVisible()
  await expect(page.getByText(/sem cartão/)).toHaveCount(0)
  await irPara(page, /^Mundo/)
  await page.locator('[data-tour="partes"]').getByRole('button', { name: 'Mapas' }).click()
  await page.getByRole('button', { name: 'Marcar lugar' }).click()
  await expect(page.getByRole('button', { name: 'Toque no mapa…' })).toBeVisible()
})
