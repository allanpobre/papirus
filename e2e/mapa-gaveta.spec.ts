import { expect, test } from './fixtures.ts'
import { irPara } from './areas.ts'

/*
 * Nova cara: tocar num país do mapa abre a gaveta com quem vive lá (cartas). Editar continua num botão.
 */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

test('mapa: o país abre a gaveta com quem vive lá', async ({ page }) => {
  await page.addInitScript(() => {
    const prefs = JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}')
    localStorage.setItem('papirus:prefs', JSON.stringify({ ...prefs, novaCara: true }))
  })
  await page.goto('/app/?exemplo')
  await irPara(page, 'Mapas', { exact: true })
  await page.locator('.atlas-view, .view').getByRole('button', { name: 'Terra dos Munchkins', exact: true }).first().dispatchEvent('click')
  const gaveta = page.getByRole('complementary', { name: /^Lugar: .*Munchkins/ })
  await expect(gaveta).toBeVisible()
  await expect(gaveta.locator('.place-card').first()).toBeVisible()
  // Editar no mapa mostra as ferramentas de antes (anos da região).
  await gaveta.getByRole('button', { name: 'Editar no mapa' }).click()
  await expect(page.getByRole('group', { name: /^Região de/ })).toBeVisible()
  // Abrir uma carta leva à ficha.
  await page.getByRole('button', { name: 'Terra dos Winkies' }).dispatchEvent('click')
  const outra = page.getByRole('complementary', { name: /^Lugar: .*Winkies/ })
  await outra.getByRole('button', { name: 'Abrir ficha' }).click()
  await expect(page.locator('article.entity').first()).toBeVisible()
})

test('mapa no celular: "Ampliar" abre o mapa grande, com os lugares numa gaveta; "Reduzir" volta', async ({ page }) => {
  await page.goto('/app/?exemplo')
  await irPara(page, 'Mapas', { exact: true })
  const mapa = page.locator('.atlas-scroll')
  const pequeno = (await mapa.boundingBox())!
  await expect(page.locator('.atlas-places')).toBeVisible()
  await page.getByRole('button', { name: 'Ampliar' }).click()
  // Tela cheia: o mapa fica bem mais alto, e a lista de baixo sai (os lugares passam para a gaveta).
  await expect(page.locator('.atlas.is-big')).toBeVisible()
  await expect(page.locator('.atlas-places')).toBeHidden()
  await expect.poll(async () => (await mapa.boundingBox())!.height).toBeGreaterThan(pequeno.height * 2)
  const grande = (await mapa.boundingBox())!
  expect(grande.width).toBeGreaterThan(340)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  // A gaveta de Lugares: tocar num nome fecha a lista e abre a gaveta daquele lugar.
  await page.getByRole('button', { name: /^Lugares \(/ }).click()
  const lista = page.getByRole('complementary', { name: 'Lugares do mapa' })
  await expect(lista).toBeVisible()
  await lista.getByRole('button', { name: 'Cidade das Esmeraldas' }).click()
  await expect(lista).toBeHidden()
  await expect(page.getByRole('complementary', { name: /^Lugar: .*Esmeraldas/ })).toBeVisible()
  // O mapa vai até o lugar escolhido (senão, aproximado, ele ficaria fora da tela).
  await expect(page.locator('.pin.selected')).toBeInViewport()
  // Reduzir: volta o mapa inteiro, com a lista de baixo.
  await page.getByRole('button', { name: 'Reduzir' }).click()
  await expect(page.locator('.atlas.is-big')).toHaveCount(0)
  await expect(page.locator('.atlas-places')).toBeVisible()
  expect((await mapa.boundingBox())!.height).toBeLessThan(pequeno.height + 4)
})

test('mapa: "você parou aqui" mostra o lugar da cena em que se parou, com quem estava nela', async ({ page }) => {
  await page.goto('/app/?exemplo')
  await irPara(page, 'Mapas', { exact: true })
  const faixa = page.locator('.atlas-stopped')
  await expect(faixa).toContainText('Você parou em “O ciclone”')
  await expect(faixa).toContainText('Kansas')
  // Quem estava na cena aparece com o rosto (a Dorothy tem retrato; os outros, a inicial).
  await expect(faixa.locator('.rosto').first()).toBeVisible()
  // O marcador do lugar ganha o aviso para quem usa leitor de tela.
  await expect(page.getByRole('button', { name: /^Kansas.*onde você parou/ })).toBeAttached()
  // "Ver o lugar" abre a gaveta do lugar.
  await faixa.getByRole('button', { name: 'Ver o lugar' }).click()
  await expect(page.getByRole('complementary', { name: /^Lugar: Kansas/ })).toBeVisible()
  // Marcando um lugar novo, a faixa sai do caminho.
  await page.getByRole('button', { name: 'Marcar lugar' }).click()
  await expect(faixa).toHaveCount(0)
})
