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
