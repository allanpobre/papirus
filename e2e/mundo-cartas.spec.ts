import { expect, test } from './fixtures.ts'
import { fichaModo, irPara } from './areas.ts'

/*
 * Nova cara: o modo Mundo abre nas Fichas (o mapa fica a um toque, em Mapas), as fichas viram cartas com
 * rosto e os filtros ficam num botão. No celular.
 */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

test('Mundo pelas fichas, que viram cartas, com os filtros num botão', async ({ page }) => {
  await page.addInitScript(() => {
    const prefs = JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}')
    localStorage.setItem('papirus:prefs', JSON.stringify({ ...prefs, novaCara: true }))
  })
  await page.goto('/app/?exemplo')
  await irPara(page, 'Mundo', { exact: true })
  // O modo Mundo abre nas Fichas; o mapa fica a um toque.
  const partes = page.locator('[data-tour="partes"]')
  await expect(partes.getByRole('button', { name: 'Fichas' })).toHaveAttribute('aria-current', /true|page/)
  await expect(partes.getByRole('button', { name: 'Mapas' })).toBeVisible()

  const lista = page.getByRole('region', { name: 'Lista de fichas' })
  await expect(lista.locator('.entity-list.is-cards')).toBeVisible()
  await expect(lista.locator('.entity-card-face').first()).toBeVisible()
  // Em grupos, por tipo: Personagens primeiro, com a protagonista na frente.
  await expect(lista.locator('.entity-group-head h3').first()).toHaveText(/^Personagens/)
  await expect(lista.locator('.entity-list.is-cards .entity-row-name').first()).toHaveText(/^Dorothy/)
  // Plano 11: os tipos ficam à vista, com a contagem; o resto dos filtros, num botão.
  const tipos = lista.getByRole('group', { name: 'Filtrar por tipo' })
  await tipos.getByRole('button', { name: /^Personagens \d+/ }).click()
  await expect(tipos.getByRole('button', { name: /^Personagens/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(lista.getByRole('button', { name: /^Filtros$/ })).toBeVisible()
  // A carta da protagonista diz o papel e quantas cenas, e abre a ficha.
  const dorothy = lista.getByRole('button', { name: /^Dorothy/ }).first()
  await expect(dorothy).toContainText('Protagonista')
  await expect(dorothy).toContainText(/\d+ cenas/)
  await lista.getByRole('button', { name: /^Dorothy/ }).first().click()
  await fichaModo(page, 'Ler')
  await expect(page.getByRole('region', { name: 'Retrato de Dorothy' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})
