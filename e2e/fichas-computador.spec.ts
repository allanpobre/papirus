import { expect, test } from './fixtures.ts'
import { fichaModo, openPart } from './areas.ts'

/*
 * Fichas no computador (o dono viu numa tela de 1366 px): sem ficha aberta, a galeria ocupa a tela e o resumo do
 * mundo fica numa coluna estreita; nada empurra a lista para o lado. Com a ficha aberta, três retratos por linha.
 */
test.use({ viewport: { width: 1366, height: 640 } })

test('no computador, a galeria de fichas ocupa a tela, sem rolar de lado', async ({ page }) => {
  await page.goto('/app/?exemplo')
  await openPart(page, 'Fichas')
  const lista = page.getByRole('region', { name: 'Lista de fichas' })
  const resumo = page.getByRole('region', { name: 'O mundo em resumo' })
  await expect(resumo).toBeVisible()
  const largura = async (loc: typeof lista) => (await loc.boundingBox())!.width
  // A galeria é a parte grande; o resumo, a pequena.
  expect(await largura(lista)).toBeGreaterThan((await largura(resumo)) * 1.8)
  // Nada sai da lista para o lado (um resumo longo de carta empurrava tudo).
  expect(await lista.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
  const cartas = lista.locator('.entity-list.is-cards > li:not(.entity-group-head)')
  // As cartas entram em cascata (animação `row-in`, 18 ms entre uma e outra): só se mede depois que ela acaba, senão
  // cada carta está alguns pixels adiantada em relação à anterior e o teste passa ou falha conforme a velocidade.
  const assentar = () =>
    page.evaluate(() =>
      Promise.all(
        document
          .getAnimations()
          .filter((a) => (a as CSSAnimation).animationName === 'row-in')
          .map((a) => a.finished.catch(() => null)),
      ),
    )
  const topo = async (i: number) => (await cartas.nth(i).boundingBox())!.y
  await assentar()
  expect(Math.abs((await topo(3)) - (await topo(0)))).toBeLessThan(2)

  // Com uma ficha aberta: a lista estreita, com três retratos por linha, e a faixa de referências não se repete em Editar.
  await cartas.first().locator('.entity-row').click()
  await fichaModo(page, 'Editar')
  await expect(page.getByRole('region', { name: 'Referências desta ficha' })).toHaveCount(0)
  await assentar()
  expect(Math.abs((await topo(2)) - (await topo(0)))).toBeLessThan(2)
  expect(await lista.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
})
