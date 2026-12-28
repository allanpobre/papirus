import { expect, test } from './fixtures.ts'
import { abrirMenu, irPara } from './areas.ts'

// Pacote D (personas): abas perto do polegar no celular, e a sessão como centro da Mesa. Na Nova cara.
test('celular: com a opção ligada, as partes da História ficam embaixo, logo acima da barra', async ({ page }) => {
  // As partes do Mundo já são a barra de baixo (os modos); a opção vale para as partes que ficam no alto da tela, como as da História.
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto('/app/?exemplo=ostria')
  const areas = page.getByRole('navigation', { name: 'Áreas' })
  // A opção mora em Ajustes › Aparência.
  await abrirMenu(page)
  await page.getByRole('button', { name: /^Ajustes/ }).first().click()
  await page.getByRole('button', { name: /^Aparência/ }).click()
  const opcao = page.getByRole('switch', { name: /partes de cada área .* ficam embaixo/ })
  await page.getByText(/^No celular, as partes de cada área/).click()
  await expect(opcao).toBeChecked()
  await irPara(page, 'História')
  const partes = page.getByRole('tablist', { name: 'Partes da história' }).or(page.getByRole('navigation', { name: 'Partes da história' }))
  await expect(partes).toBeVisible()
  const caixa = (await partes.boundingBox())!
  const barra = (await areas.boundingBox())!
  expect(caixa.y + caixa.height).toBeLessThanOrEqual(barra.y + 1)
  expect(barra.y - (caixa.y + caixa.height)).toBeLessThan(20)
  // Nada passa da largura da tela.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await partes.getByRole('button', { name: /Quem sabe/ }).or(partes.getByRole('tab', { name: /Quem sabe/ })).click()
  await expect(page.getByRole('heading', { name: 'Quem sabe o quê', level: 1 })).toBeAttached()
})

test('computador: no modo sessão, “Revelar” mostra também mapas e pistas, sem sair da cena', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 })
  await page.goto('/app/?exemplo=ostria')
  await irPara(page, /^Mesa/)
  await page.getByRole('button', { name: 'Começar agora' }).click()
  await page.getByRole('button', { name: 'Começar a jogar' }).click()
  await page.getByRole('navigation', { name: 'Partes da sessão' }).getByRole('button', { name: 'Revelar' }).click()
  const revelar = page.getByRole('dialog', { name: 'Revelar', exact: true })
  await revelar.getByText('Procurar outra coisa ou ver os segredos').click()
  const hoje = revelar.getByRole('list', { name: 'Revelado nesta sessão' }).getByRole('listitem')
  // A sessão de exemplo já mostrou algumas coisas: conta a partir daí.
  const antes = await hoje.count()
  await revelar.getByRole('button', { name: 'Fato, pista, mapa…' }).click()
  const outra = page.getByRole('dialog', { name: 'Revelar para o grupo' })
  await outra.getByRole('combobox', { name: 'O que revelar' }).selectOption({ label: 'Mapa' })
  await outra.getByRole('combobox', { name: /^Escolher/ }).selectOption({ index: 1 })
  await outra.getByRole('button', { name: 'Revelar', exact: true }).click()
  await expect(outra).toHaveCount(0)
  await expect(hoje).toHaveCount(antes + 1)
})
