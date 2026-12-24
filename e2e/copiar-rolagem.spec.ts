import { irPara } from './areas.ts'
import { expect, test } from './fixtures.ts'

test('copiar a rolagem quando o aparelho não deixa: o botão diz que não copiou', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }))
  await page.goto('/app/?exemplo=ostria')
  await irPara(page, /^Mesa/)
  await page.getByRole('tab', { name: 'Regras' }).click()
  await page.getByRole('tab', { name: 'Dados e tabelas' }).click()
  // Dado de verdade: a bandeja leva o que a pessoa disse, e a parte dos Dados não oferece outra cópia, com o número do app.
  await page.getByRole('button', { name: 'd20', exact: true }).click()
  const quanto = page.getByRole('dialog', { name: 'Quanto saiu no dado?' })
  await quanto.getByRole('spinbutton').fill('18')
  await quanto.getByRole('button', { name: 'Registrar' }).click()
  const bandeja = page.getByRole('complementary', { name: 'Últimas rolagens' })
  await expect(bandeja).toContainText('18')
  await expect(page.locator('.dice-result .copy-roll')).toHaveCount(0)
  await bandeja.getByRole('button', { name: /^Copiar para o chat/ }).click()
  await expect(bandeja.getByRole('button', { name: 'Não deu para copiar' })).toContainText('Não copiou')
})
