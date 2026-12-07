import { expect, test, type Page } from './fixtures.ts'
import { irPara } from './areas.ts'

/*
 * Digitar mais leve: a tela se redesenha sem segurar cada tecla. Aqui, o que não pode mudar com isso: nenhuma letra
 * some (nem num celular lento, nem logo depois de tocar num botão da barra), e o texto fica guardado.
 */
const editor = (page: Page) => page.getByRole('textbox', { name: 'Texto da cena' })

test('tocar num botão da barra não tira o foco do texto (as letras logo depois não somem)', async ({ page }) => {
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Barra')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await page.getByRole('button', { name: 'Começar a escrever' }).click()
  await expect(editor(page)).toBeFocused()
  await page.keyboard.type('Antes.')
  // No instante do toque (antes do quadro seguinte, quando o editor pegaria o foco de volta): o foco continua no texto.
  const botao = page.getByRole('button', { name: 'Separador de cena' })
  await botao.evaluate((b) =>
    b.addEventListener('click', () => ((window as unknown as { foco: boolean }).foco = Boolean(document.activeElement?.closest('.ProseMirror'))), { capture: true }),
  )
  await botao.click()
  expect(await page.evaluate(() => (window as unknown as { foco: boolean }).foco)).toBe(true)
  await page.keyboard.type('Depois.')
  await expect(editor(page)).toContainText('Depois.')
})

test('no Oz inteiro, com o celular 6× mais lento: cada letra chega e fica guardada', async ({ page }) => {
  test.setTimeout(120_000)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => localStorage.setItem('papirus:escrita-modo', 'pagina'))
  await page.goto('/app/?exemplo')
  await irPara(page, /^Escrever/)
  await editor(page).click()
  await page.keyboard.press('Control+End')
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 })
  const frase = ' Totó latiu, e Dorothy riu pela primeira vez desde o ciclone.'
  await page.keyboard.type(frase)
  await expect(editor(page)).toContainText(frase.trim())
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
  await expect(page.getByRole('status').first()).toHaveText('Salvo', { timeout: 20_000 })
  await page.reload()
  await irPara(page, /^Escrever/)
  await expect(editor(page)).toContainText(frase.trim(), { timeout: 20_000 })
})
