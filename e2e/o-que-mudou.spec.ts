import { expect, test, type Page } from './fixtures.ts'
import { irPara } from './areas.ts'

// "O que mudou": quem, de que aparelho e quando; ao tocar, as palavras que entraram e saíram, e dá para voltar atrás.
async function editarUmaCena(page: Page) {
  await page.goto('/app/?exemplo=ostria')
  await irPara(page, /^Escrever/)
  const texto = page.getByRole('textbox', { name: 'Texto da cena' })
  await expect(texto).toBeVisible()
  await texto.click()
  await page.keyboard.press('Control+End')
  await page.keyboard.type(' Kael esperava no cais.')
  await expect(page.getByRole('status').first()).toHaveText('Salvo')
  return texto
}

test('em Ajustes, a mudança abre mostrando as palavras que entraram, e dá para voltar a como estava', async ({ page }) => {
  const texto = await editarUmaCena(page)

  await page.getByRole('button', { name: 'Ajustes e dados' }).click()
  await page.getByRole('navigation', { name: 'Categorias dos ajustes' }).getByRole('button', { name: 'Lixeira e histórico' }).click()
  const cartao = page.getByRole('region', { name: 'O que mudou' })
  const linha = cartao.getByRole('listitem').filter({ hasText: 'editou a cena' }).first()
  await expect(linha).toContainText('Você editou a cena')
  // O aparelho (aqui, o computador) vai na linha de baixo, ao lado da hora.
  await expect(linha).toContainText('no computador')

  await linha.getByRole('button', { name: /editou a cena/ }).click()
  await expect(linha.getByRole('button', { name: /editou a cena/ })).toHaveAttribute('aria-expanded', 'true')
  await expect(linha).toContainText('+4 palavras que entraram')
  await expect(linha).toContainText('−0 que saíram')
  await expect(linha.locator('ins').filter({ hasText: 'esperava' })).toBeVisible()
  // Nunca só pela cor: o que entrou é sublinhado, e quem ouve a tela recebe "entrou".
  await expect(linha.locator('ins').first()).toHaveCSS('text-decoration-line', 'underline')
  await expect(linha.locator('ins').first()).toContainText('[entrou:')

  await linha.getByRole('button', { name: 'Voltar a como estava' }).click()
  await irPara(page, /^Escrever/)
  await expect(texto).toBeVisible()
  await expect(texto).not.toContainText('Kael esperava no cais.')
})

test('Ctrl K › “Ver o que mudou” abre a janela, e a mudança é aberta com o antes e o depois dos campos', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await irPara(page, 'Mundo', { exact: true })
  await page.getByRole('button', { name: /^Kael/ }).first().click()
  const resumo = page.getByRole('textbox', { name: 'Resumo' })
  await expect(resumo).toBeVisible()
  expect((await resumo.inputValue()).length).toBeGreaterThan(60)
  await resumo.fill('Contrabandista que mudou de ideia.')
  await expect(page.getByRole('status').first()).toHaveText('Salvo')

  await page.keyboard.press('Control+k')
  await page.getByRole('combobox', { name: 'Buscar no universo' }).fill('o que mudou')
  await page.getByRole('option', { name: /Ver o que mudou/ }).click()
  const janela = page.getByRole('dialog', { name: 'O que mudou' })
  await expect(janela).toBeVisible()
  const linha = janela.getByRole('listitem').filter({ hasText: 'editou a ficha' }).first()
  await linha.getByRole('button', { name: /editou a ficha/ }).click()
  await expect(linha).toContainText('Resumo')
  // Texto longo: as palavras que saíram (riscadas) e as que entraram (sublinhadas).
  await expect(linha.locator('del').first()).toBeVisible()
  await expect(linha.locator('del').first()).toHaveCSS('text-decoration-line', 'line-through')
  await expect(linha.locator('ins').filter({ hasText: 'ideia' })).toBeVisible()
  await janela.getByRole('button', { name: 'Fechar' }).click()
  await expect(janela).toHaveCount(0)
})
