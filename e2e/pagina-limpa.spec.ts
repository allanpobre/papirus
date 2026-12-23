import AxeBuilder from '@axe-core/playwright'
import { ferramentasDaCena, irPara, sairDaPaginaLimpa } from './areas.ts'
import { expect, test } from './fixtures.ts'

// Plano 11, o desenho "mergulhar": no celular, a Página é só a cena, o texto e a pílula de baixo. O resto mora no "⋯".
test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true })

test('a Página é só o texto; as ferramentas e o Menu continuam a um toque', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('papirus:escrita-modo', 'pagina'))
  await page.goto('/app/?exemplo')
  await irPara(page, 'Escrever')
  const pagina = page.locator('.view.write.is-clean')
  await expect(pagina).toBeVisible()
  await expect(page.locator('.phone-top')).toBeHidden()
  // O botão do menu não passa por cima do rodapé.
  expect((await page.locator('.rail-more-btn').boundingBox())!.width).toBeLessThanOrEqual(45)
  await expect(page.locator('.write-foot').getByRole('button', { name: 'Fechar o dia' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)

  // Na primeira visita, a cena abre no começo.
  const rolagem = () => page.locator('.page-scroll').evaluate((el) => el.scrollTop)
  await page.waitForTimeout(400)
  expect(await rolagem()).toBe(0)

  // Tudo o que ficava em volta do texto está nas Ferramentas da cena.
  const folha = await ferramentasDaCena(page)
  for (const nome of ['Estrutura', 'Revisão', /nomes novos/, '15 min', 'Lista de cenas', 'Detalhes da cena', 'Modo foco', 'Procurar e trocar', /^Versões da cena/, 'Trocar de livro ou de universo'])
    await expect(folha.getByRole('button', { name: nome }).first()).toBeVisible()
  const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes[0].target.join(' ')}`)).toEqual([])

  // "O que esta cena precisa fazer" abre o formulário nesta cena, e só nela.
  await folha.getByRole('button', { name: 'O que esta cena precisa fazer' }).click()
  await expect(page.locator('.scene-frame form, .scene-frame.is-editing, .scene-frame textarea').first()).toBeVisible()
  await page.getByRole('button', { name: /Próxima cena/ }).click()
  await expect(page.locator('#scene-title')).toHaveValue('O conselho com os Munchkins')
  await expect(page.locator('.scene-frame textarea')).toHaveCount(0)

  // Voltando depois, ela abre onde a pessoa parou: no fim do texto.
  await sairDaPaginaLimpa(page)
  await irPara(page, 'Escrever')
  await expect(page.locator('#scene-title')).toHaveValue('O conselho com os Munchkins')
  await expect.poll(rolagem).toBeGreaterThan(200)

  // A troca de livro e de universo abre daqui.
  await (await ferramentasDaCena(page)).getByRole('button', { name: 'Trocar de livro ou de universo' }).click()
  await expect(page.locator('.universe-sheet')).toBeVisible()
})
