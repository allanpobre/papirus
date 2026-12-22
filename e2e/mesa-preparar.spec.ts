import AxeBuilder from '@axe-core/playwright'
import { expect, test } from './fixtures.ts'
import { irPara } from './areas.ts'

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

test('Preparar em 15 minutos: os seis passos escrevem na sessão e o relógio não cobra', async ({ page }) => {
  await page.goto('/app/?exemplo')
  await irPara(page, 'Mesa')
  const abrir = page.getByRole('button', { name: /Preparar em 15 minutos/ })
  await expect(abrir).toContainText('de 6 passos')
  await abrir.click()
  const janela = page.getByRole('dialog', { name: 'Preparar em 15 minutos' })
  await expect(janela.getByRole('button', { name: /Um começo forte/ })).toBeVisible()
  await expect(janela.getByRole('button', { name: /Monstros do bestiário/ })).toBeVisible()
  await expect(janela).toContainText('Começou agora')
  // Uma cena nova entra no roteiro da sessão.
  await janela.getByRole('button', { name: /Cenas possíveis/ }).click()
  await janela.getByLabel('Nova cena possível').fill('O túnel dos ratos')
  await janela.getByRole('button', { name: 'Cena', exact: true }).click()
  await expect(janela.getByText('O túnel dos ratos')).toBeVisible()
  // Um monstro do bestiário vai para a sessão.
  await janela.getByRole('button', { name: /Monstros do bestiário/ }).click()
  await janela.locator('.prep15-body .prep15-pick button').first().click()
  await expect(janela.locator('.prep15-step').last()).toHaveClass(/is-done/)
  await janela.getByRole('button', { name: 'Pronto para jogar' }).click()
  await expect(janela).toBeHidden()
  // Nada cabe fora da tela.
  const largura = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(largura).toBeLessThanOrEqual(390)
})

test('o Painel do mestre: o mapa onde o grupo parou, a última vez, os segredos numa linha e as escolhas do dia', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/app/?exemplo')
  await irPara(page, 'Mesa')
  const alto = page.getByRole('region', { name: 'Próxima sessão' })
  await expect(alto).toContainText('Bom te ver, mestre.')
  await expect(alto).toContainText('A próxima é a sessão 2, “A estrada para o Oeste”.')
  await expect(alto).toContainText('Tila tentou abrir a fechadura')
  await expect(alto.getByRole('note', { name: 'A sua preparação' })).toContainText('Não há estrada para o Oeste')
  await expect(alto.locator('.gm-hero-map')).toBeVisible()
  // Começar cabe na primeira tela, acima da barra de baixo.
  const comecar = (await alto.getByRole('button', { name: 'Começar agora' }).boundingBox())!
  expect(comecar.y + comecar.height).toBeLessThanOrEqual(844 - 60)
  // A janela abre por cima de tudo, inclusive do botão do universo no alto.
  await alto.getByRole('button', { name: /Preparar em 15 minutos/ }).click()
  expect(await page.evaluate(() => !!document.elementFromPoint(30, 36)?.closest('.phone-top'))).toBe(false)
  await page.getByRole('dialog', { name: 'Preparar em 15 minutos' }).getByRole('button', { name: 'Pronto para jogar' }).click()
  // Os segredos ficam recolhidos: um toque mostra tudo o que havia antes.
  await expect(alto.getByRole('button', { name: 'Gerenciar revelações' })).toBeHidden()
  await alto.getByText('1 segredo que o grupo não sabe').click()
  await expect(alto).toContainText('Conhecidos só em parte')
  await expect(alto).toContainText('Mistérios em jogo')
  await expect(alto.getByRole('button', { name: 'Gerenciar revelações' })).toBeVisible()
  // Sistema e grupos: recolhido quando já há sistema.
  await expect(page.getByRole('combobox', { name: 'Sistema do grupo' })).toBeHidden()
  await page.getByText('Sistema e grupos').click()
  await expect(page.getByRole('combobox', { name: 'Sistema do grupo' })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Nome do grupo' })).toHaveValue('Grupo de sábado')
  // Tela baixa: ainda diz qual é a sessão.
  await page.setViewportSize({ width: 360, height: 640 })
  await expect(alto.getByText('A próxima é a sessão 2')).toBeVisible()
  for (const largura of [390, 360, 1280]) {
    await page.setViewportSize({ width: largura, height: 844 })
    await page.waitForTimeout(200)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(largura)
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([])
  }
  // “Sem tema” no celular, com o app no claro: o texto continua legível.
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Mais da Mesa' }).click()
  await page.getByRole('button', { name: 'Tema da Mesa' }).click()
  await page.getByRole('radio', { name: /^Sem tema/ }).click()
  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(violations.map((v) => v.id)).toEqual([])
})
