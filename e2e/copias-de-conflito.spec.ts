import { expect, test, type Page } from './fixtures.ts'
import { irPara } from './areas.ts'

// Cópias "(versão de …)" de conflitos antigos: o aviso, a comparação com a original e as formas de arrumar.
async function novaCena(page: Page, titulo: string, texto?: string) {
  await page.getByRole('navigation', { name: 'Depois desta cena' }).getByRole('button', { name: 'Nova cena depois desta' }).click()
  // A cena nova abre com o título vazio e o foco nele (pronto para trocar): só então mexer (senão o foco volta para o título).
  const campoTitulo = page.getByRole('textbox', { name: 'Título da cena' })
  await expect(campoTitulo).toHaveValue('')
  await expect(campoTitulo).toBeFocused()
  await campoTitulo.fill(titulo)
  await expect(campoTitulo).toHaveValue(titulo)
  if (texto) {
    // Clicar no texto antes de ~0,7 s depois do título faz o que se digita sumir (visto na cena nova; vai para a fila).
    await page.waitForTimeout(800)
    const campo = page.getByRole('textbox', { name: 'Texto da cena' })
    await campo.click()
    await expect(campo).toBeFocused()
    await page.keyboard.type(texto)
    await expect(campo).toContainText(texto)
  }
  await expect(page.getByRole('status').first()).toHaveText('Salvo')
}

async function abrirLixeira(page: Page) {
  await page.getByRole('button', { name: 'Ajustes e dados' }).click()
  await page.getByRole('navigation', { name: 'Categorias dos ajustes' }).getByRole('button', { name: 'Lixeira e histórico' }).click()
}

test('uma cópia sem original avisa, o aviso leva ao cartão, e “Ficar com a cópia” tira o “versão de” do nome', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await irPara(page, /^Escrever/)
  await novaCena(page, 'Cais antigo (versão de Bia)')

  await page.getByRole('button', { name: 'Arrumar' }).click()
  const cartao = page.getByRole('region', { name: 'Cópias de conflitos' })
  await expect(cartao).toBeVisible()
  const linha = cartao.getByRole('listitem').first()
  await expect(linha).toContainText('Cais antigo (versão de Bia)')
  await expect(linha).toContainText('de Bia')
  await expect(linha).toContainText('A original não existe mais')

  await linha.getByRole('button', { name: /Cais antigo/ }).click()
  await linha.getByRole('button', { name: 'Ficar com a cópia' }).click()
  // Sem mais cópias, o cartão some.
  await expect(cartao).toHaveCount(0)
  await irPara(page, /^Escrever/)
  await expect(page.getByRole('textbox', { name: 'Título da cena' })).toHaveValue('Cais antigo')
})

test('cópia igual à original sai de uma vez (vai para a Lixeira); a que tem outro texto vira versão da cena', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await irPara(page, /^Escrever/)
  // O rodapé "Nova cena depois desta" só aparece em cena com texto: todas têm. O par do Cais é igual; o do Porto, não.
  await novaCena(page, 'Cais', 'A maré subiu devagar.')
  await novaCena(page, 'Cais (versão de Bia)', 'A maré subiu devagar.')
  await novaCena(page, 'Porto', 'Chegada ao porto.')
  await novaCena(page, 'Porto (versão de Bia)', 'Outra madrugada.')

  await abrirLixeira(page)
  const cartao = page.getByRole('region', { name: 'Cópias de conflitos' })
  await expect(cartao.getByRole('listitem')).toHaveCount(2)
  const cais = cartao.getByRole('listitem').filter({ hasText: 'Cais (versão de Bia)' })
  const porto = cartao.getByRole('listitem').filter({ hasText: 'Porto (versão de Bia)' })
  await expect(cais).toContainText('Igual à original')
  await expect(porto).toContainText('Tem diferenças')

  // O que só a original tem aparece riscado, e o que só a cópia tem, sublinhado.
  await porto.getByRole('button', { name: /Porto/ }).click()
  await expect(porto.locator('del').filter({ hasText: 'Chegada ao' })).toBeVisible()
  await expect(porto.locator('ins').filter({ hasText: 'madrugada' })).toBeVisible()
  // O “(versão de …)” do nome não vira diferença: só o texto aparece.
  await expect(porto).toContainText('+2')
  await expect(porto).not.toContainText('Título')
  await expect(porto).toContainText('Lixeira')

  // Em massa: só a igual.
  await cartao.getByRole('button', { name: 'Apagar a cópia igual à original' }).click()
  await cartao.getByRole('button', { name: 'Apagar', exact: true }).click()
  await expect(cartao.getByRole('listitem')).toHaveCount(1)
  await expect(cartao).not.toContainText('Cais (versão de Bia)')
  await expect(page.getByRole('region', { name: 'Lixeira' })).toContainText('Cais (versão de Bia)')

  // A que tem texto próprio vira versão da cena original, e a cópia sai.
  await porto.getByRole('button', { name: 'Guardar como versão da cena' }).click()
  await expect(cartao).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Lixeira' })).toContainText('Porto (versão de Bia)')
})
