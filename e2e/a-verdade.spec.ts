import { expect, test } from './fixtures.ts'
import { fichaModo } from './areas.ts'

// "A verdade" na ficha: o que só o autor sabe até a cena em que o leitor descobre (e o que se conta até lá).
test.use({ viewport: { width: 1280, height: 800 } })

test('a verdade da ficha: o leitor lê o que se conta até a cena, e descobre a verdade nela', async ({ page }) => {
  await page.goto('/app/?exemplo')
  await page.getByRole('navigation', { name: 'Áreas' }).getByRole('button', { name: /^Mundo/ }).first().click()
  await page.getByText('Totó', { exact: true }).first().click()
  await fichaModo(page, 'Editar')

  const verdade = page.getByRole('textbox', { name: 'A verdade', exact: true })
  await verdade.fill('Totó é, na verdade, um espião de Oz.')
  // Sem cena escolhida, a verdade fica escondida do leitor (e o aviso diz isso).
  await expect(page.getByText('Sem cena escolhida, a verdade fica escondida do leitor.')).toBeVisible()
  await page.getByRole('combobox', { name: 'O leitor descobre a verdade em' }).selectOption({ index: 6 })
  await expect(page.getByText('Sem cena escolhida')).toHaveCount(0)
  await page.getByRole('textbox', { name: 'O que se conta até lá (opcional)' }).fill('Totó é só um cachorrinho.')

  // O autor vê tudo, e a descrição de sempre não ganha as marcações na caixa de texto.
  await fichaModo(page, 'Ler')
  await expect(page.getByText('Totó é, na verdade, um espião de Oz.')).toBeVisible()

  // Como o leitor, no começo da história: só o que se conta.
  const ponto = page.getByRole('group', { name: 'Ponto da história' })
  await ponto.getByRole('combobox', { name: 'Até onde na história' }).selectOption({ index: 1 })
  await ponto.getByRole('switch', { name: /Ver como o leitor/ }).check({ force: true })
  await expect(page.getByText('Totó é só um cachorrinho.')).toBeVisible()
  await expect(page.getByText('Totó é, na verdade, um espião de Oz.')).toHaveCount(0)

  // Depois da cena da descoberta: a verdade aparece, e o que se contava some.
  await ponto.getByRole('combobox', { name: 'Até onde na história' }).selectOption({ index: 10 })
  await expect(page.getByText('Totó é, na verdade, um espião de Oz.')).toBeVisible()
  await expect(page.getByText('Totó é só um cachorrinho.')).toHaveCount(0)
})

test('com uma verdade escrita, a descrição aceita espaço e linha nova no fim; apagar e reescrever a verdade traz a cena de volta', async ({ page }) => {
  await page.goto('/app/?exemplo')
  await page.getByRole('navigation', { name: 'Áreas' }).getByRole('button', { name: /^Mundo/ }).first().click()
  await page.getByText('Totó', { exact: true }).first().click()
  await fichaModo(page, 'Editar')
  const verdade = page.getByRole('textbox', { name: 'A verdade', exact: true })
  await verdade.fill('Totó guarda um segredo.')
  const cena = page.getByRole('combobox', { name: 'O leitor descobre a verdade em' })
  await cena.selectOption({ index: 4 })
  const escolhida = await cena.inputValue()
  await page.getByRole('textbox', { name: 'O que se conta até lá (opcional)' }).fill('Só um cachorrinho.')

  // Digitar no fim da descrição não "come" o espaço nem a linha nova.
  const descricao = page.getByRole('textbox', { name: 'Descrição' })
  await descricao.click()
  await page.keyboard.press('Control+End')
  await page.keyboard.type('Fim. ')
  await expect(descricao).toHaveValue(/Fim\. $/)
  await page.keyboard.press('Enter')
  await expect(descricao).toHaveValue(/Fim\. \n$/)

  // Apagar a verdade tira o bloco; escrever de novo traz a cena e o "o que se conta" de volta.
  await verdade.fill('')
  await expect(cena).toHaveCount(0)
  await verdade.fill('Outra verdade.')
  await expect(cena).toHaveValue(escolhida)
  await expect(page.getByRole('textbox', { name: 'O que se conta até lá (opcional)' })).toHaveValue('Só um cachorrinho.')
})
