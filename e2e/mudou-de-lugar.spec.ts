import { expect, test } from './fixtures.ts'
import { irPara } from './areas.ts'

/*
 * "Mudou de lugar": quem já usava o app vê, no lugar antigo, uma dica que leva ao novo (por algumas semanas).
 * Quem chegou depois da mudança nunca viu o lugar antigo e não vê nada. No celular.
 */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

const dica = /O “Importar” agora fica no “⋯” do livro/

test('quem já usava vê a dica do Importar no Publicar; "Importar agora" abre o importar e a dica não volta', async ({ page }) => {
  // Alguém de antes: já tinha visto novidades, sem a marca de "desde quando".
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('ja')) localStorage.setItem('papirus:novidades-vistas', '2000-01-01')
    sessionStorage.setItem('ja', '1')
  })
  await page.goto('/app/?exemplo')
  await irPara(page, 'Publicar')
  const nota = page.getByRole('note').filter({ hasText: dica })
  await expect(nota).toBeVisible()
  await nota.getByRole('button', { name: 'Importar agora' }).click()
  await expect(page.getByRole('region', { name: 'Importar um texto' })).toBeVisible()
  await expect(nota).toHaveCount(0)
  // Vista uma vez, não volta.
  await page.reload()
  await irPara(page, 'Publicar')
  await expect(page.getByRole('heading').first()).toBeVisible()
  await expect(page.getByText(dica)).toHaveCount(0)
})

test('quem chegou agora não vê dica de mudança', async ({ page }) => {
  await page.goto('/app/?exemplo')
  await irPara(page, 'Publicar')
  await expect(page.getByRole('heading').first()).toBeVisible()
  await page.waitForTimeout(500)
  await expect(page.getByText(dica)).toHaveCount(0)
  await expect(page.locator('.moved-hint')).toHaveCount(0)
})
