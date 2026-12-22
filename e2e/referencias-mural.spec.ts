import { expect, test } from './fixtures.ts'
import { fichaModo, irPara, openPart } from './areas.ts'

/*
 * Referências: editar o nome, o texto e o "não é" direto na janela grande, e o Mural do universo (as referências
 * de todas as fichas juntas, no alto do Mundo). No celular.
 */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

async function colar(page: import('@playwright/test').Page, ficha: RegExp, textos: string[]) {
  await openPart(page, 'Fichas')
  await page.getByRole('region', { name: 'Lista de fichas' }).getByRole('button', { name: ficha }).first().click()
  await fichaModo(page, 'Ler')
  const faixa = page.getByRole('region', { name: 'Referências desta ficha' })
  await faixa.getByRole('button', { name: 'Nova referência' }).click()
  const campo = faixa.getByRole('textbox', { name: 'Colar uma referência' })
  for (const t of textos) {
    await campo.fill(t)
    await campo.press('Enter')
  }
  return faixa
}

test('editar na janela da referência e ver tudo no Mural do universo', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  // Sem nenhuma referência, o Mural não aparece.
  await openPart(page, 'Fichas')
  await expect(page.getByRole('button', { name: 'Mural', exact: true })).toHaveCount(0)

  const faixa = await colar(page, /^Kael/, ['Arya Stark', '“Um homem não tem nome.”'])

  // Editar ali mesmo: o nome, a nota e o que ela não é.
  await faixa.getByRole('button', { name: 'Abrir referência: Arya Stark' }).click()
  let janela = page.getByRole('dialog', { name: 'Arya Stark' })
  await janela.getByRole('button', { name: 'Editar' }).click()
  await janela.getByRole('textbox', { name: 'Nome' }).fill('Arya, a sem rosto')
  janela = page.getByRole('dialog', { name: 'Arya, a sem rosto' })
  await janela.getByRole('textbox', { name: 'O que lembra' }).fill('A teimosia de quem perdeu tudo')
  await janela.getByRole('textbox', { name: 'Não é' }).fill('Não é nobre')
  await janela.getByRole('group', { name: 'O que peguei daqui' }).getByRole('button', { name: 'personalidade' }).click()
  await janela.getByRole('button', { name: 'Pronto' }).click()
  await expect(janela.getByText('A teimosia de quem perdeu tudo')).toBeVisible()
  await expect(janela.getByText('Não é: Não é nobre')).toBeVisible()
  await janela.getByRole('button', { name: 'Fechar' }).click()
  await expect(faixa.getByRole('button', { name: 'Abrir referência: Arya, a sem rosto' })).toBeVisible()

  // Outra ficha, outra referência.
  await colar(page, /^Ostria/, ['https://example.com/porto-de-inverno'])

  // O Mural (no alto do Mundo; no celular, de volta à lista): as duas fichas, cada uma com as suas.
  await page.getByRole('button', { name: 'Voltar para a lista' }).click()
  await page.getByRole('button', { name: 'Mural', exact: true }).click()
  const mural = page.getByRole('dialog', { name: 'Mural do universo' })
  await expect(mural).toContainText('3 referências em 2 fichas')
  await expect(mural.getByRole('region', { name: /^Referências de Kael/ })).toBeVisible()
  await expect(mural.getByRole('region', { name: /^Referências de Ostria/ })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await mural.getByRole('group', { name: 'Mostrar só o que peguei' }).getByRole('button', { name: 'personalidade' }).click()
  await expect(mural.getByRole('region', { name: /^Referências de Ostria/ })).toHaveCount(0)
  await expect(mural.locator('.ref-card')).toHaveCount(1)

  // Um cartão sem figura também abre (e edita) por cima do mural.
  await mural.getByRole('button', { name: 'Abrir referência: Arya, a sem rosto' }).click()
  janela = page.getByRole('dialog', { name: 'Arya, a sem rosto' })
  await janela.getByRole('button', { name: 'Editar' }).click()
  await janela.getByRole('textbox', { name: 'O que lembra' }).fill('A coragem miúda')
  await janela.getByRole('button', { name: 'Pronto' }).click()
  await janela.getByRole('button', { name: 'Fechar' }).click()
  await expect(mural).toContainText('A coragem miúda')

  // "Abrir a ficha" fecha o mural e leva à ficha.
  await mural.getByRole('group', { name: 'Mostrar só o que peguei' }).getByRole('button', { name: 'Tudo' }).click()
  await mural.getByRole('region', { name: /^Referências de Ostria/ }).getByRole('button', { name: 'Abrir a ficha' }).click()
  await expect(mural).toHaveCount(0)
  await expect(page.getByRole('article', { name: /^Ler a ficha Ostria/ })).toBeVisible()

  // Guardado: depois de recarregar, o texto novo continua lá.
  await page.reload()
  await irPara(page, /^Fichas/)
  const voltar = page.getByRole('button', { name: 'Voltar para a lista' })
  const botao = page.getByRole('button', { name: 'Mural', exact: true })
  await expect(botao.or(voltar).first()).toBeVisible()
  if (await voltar.isVisible()) await voltar.click()
  await botao.click()
  await expect(page.getByRole('dialog', { name: 'Mural do universo' })).toContainText('A coragem miúda')
})
