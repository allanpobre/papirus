import { expect, test } from './fixtures.ts'
import { irPara } from './areas.ts'

test('a Mesa mostra a iniciativa em palavras, sem as chaves da fórmula', async ({ page }) => {
  await page.goto('/app/?exemplo')
  await irPara(page, /^Mesa/)
  const sistema = page.getByText(/6 atributos, 2 recursos/)
  await expect(sistema).toContainText('Iniciativa: 1d20 + modificador de Destreza.')
  await expect(sistema).not.toContainText('{')
})
