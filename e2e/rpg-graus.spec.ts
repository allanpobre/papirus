import { expect, test } from './fixtures.ts'
import { abrirCampanhas } from './areas.ts'

/*
 * Modelos de sistema sem o nome de nenhum jogo (o nome diz como se rola) e os graus de treino das perícias: na ficha,
 * escolher "Veterano" põe o número do grau. No celular.
 */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

test('vários d20: o treino da perícia num seletor de graus, e o total certo no Jogar', async ({ page }) => {
  await page.goto('/app/')
  await abrirCampanhas(page)
  const sistemas = page.getByRole('radiogroup', { name: 'Sistema' })
  await expect(sistemas.getByRole('radio')).toHaveText(['Sem sistema (narrativo)', 'd20 com modificador', 'd20 direto', 'Vários d20, fica o maior', 'Porcentagem (d100)', 'Parada de dados (d10)'])
  await page.getByRole('textbox', { name: 'Nome da campanha' }).fill('Casa da Névoa')
  await sistemas.getByRole('radio', { name: 'Vários d20, fica o maior' }).click()
  await page.getByRole('button', { name: 'Criar campanha' }).click()
  await expect(page.locator('body')).toHaveAttribute('data-mesa-tema', 'paranormal')

  await page.getByRole('button', { name: 'Criar personagens' }).click()
  await page.getByRole('textbox', { name: 'Personagem 1' }).fill('Iara')
  await page.getByRole('button', { name: 'Criar personagem' }).click()
  await page.getByRole('region', { name: 'Personagens da mesa' }).getByRole('button', { name: /^Iara/ }).click()
  const modo = page.getByRole('group', { name: 'Modo da ficha de jogo' })
  await modo.getByRole('button', { name: 'Editar' }).click()

  // O grau põe o número; mudar o número para outro valor vira "Outro".
  const treino = page.getByRole('combobox', { name: 'Treino de Ocultismo' })
  await expect(treino).toHaveValue('0')
  await treino.selectOption({ label: 'Veterano (+10)' })
  await expect(page.getByRole('textbox', { name: 'Valor de Ocultismo' })).toHaveValue('10')
  await page.getByRole('textbox', { name: 'Valor de Furtividade' }).fill('7')
  await expect(page.getByRole('combobox', { name: 'Treino de Furtividade' })).toHaveValue('outro')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

  // No Jogar, a perícia treinada soma o grau.
  await modo.getByRole('button', { name: 'Jogar' }).click()
  await expect(page.getByRole('button', { name: /^Ocultismo/ })).toContainText('+10')
})
