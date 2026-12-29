import AxeBuilder from '@axe-core/playwright'
import { readFile } from 'node:fs/promises'
import { irPara } from './areas.ts'
import { expect, test } from './fixtures.ts'

/* A história até aqui: a campanha inteira para reler, e o arquivo para o grupo. */
test.use({ viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true })

test('reler a campanha, escrever o resumo dali e baixar só o que o grupo sabe', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await irPara(page, /^Mesa/)
  await page.getByRole('tab', { name: 'Sessões' }).click()
  await page.getByRole('button', { name: 'A história até aqui' }).click()
  const janela = page.getByRole('dialog', { name: 'A história até aqui' })
  const noite = janela.getByRole('list', { name: 'As noites da campanha' }).locator('> li').first()
  await expect(noite).toContainText('Neblina no porto')
  // Abre no começo: o título da primeira noite à vista.
  await expect(noite.getByRole('heading', { level: 3 })).toBeInViewport()
  await expect(noite).toContainText('Das suas notas')
  await expect(noite).toContainText('O que descobriram')
  await page.waitForTimeout(300)
  if (process.env.FOTOS) await page.screenshot({ path: process.env.FOTOS + '/h1.png' })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.map((v) => v.id)).toEqual([])

  // O arquivo não leva as notas, que são só do mestre.
  const baixar = async () => {
    const [arquivo] = await Promise.all([page.waitForEvent('download'), janela.getByRole('button', { name: 'Baixar para o grupo' }).click()])
    expect(arquivo.suggestedFilename()).toMatch(/^a-historia-ate-aqui-.+\.html$/)
    return readFile(await arquivo.path(), 'utf8')
  }
  expect(await baixar()).not.toContain('seguiram o estranho')

  // Escrever o resumo e publicar: a noite muda, e o arquivo passa a levar.
  await noite.getByRole('button', { name: /Escrever o resumo/ }).click()
  await expect(janela).toHaveCount(0)
  await page.getByRole('textbox', { name: 'Resumo da sessão' }).fill('O navio sem nome chegou com a neblina.')
  await page.getByRole('button', { name: 'A estrada', exact: true }).click()
  if (process.env.FOTOS) await page.screenshot({ path: process.env.FOTOS + '/h0.png' })
  await page.getByRole('button', { name: 'A história até aqui' }).click()
  await expect(noite).toContainText('Resumo não publicado')
  await expect(janela).toContainText('Um resumo ainda não foi publicado e fica de fora.')
  expect(await baixar()).not.toContain('navio sem nome')
  await noite.getByRole('button', { name: /Abrir a sessão/ }).click()
  await page.getByText('Mostrar aos jogadores, no diário').click()
  await page.getByRole('button', { name: 'A estrada', exact: true }).click()
  await page.getByRole('button', { name: 'A história até aqui' }).click()
  await expect(noite).not.toContainText('só você vê')
  const html = await baixar()
  expect(html).toContain('O navio sem nome chegou com a neblina.')
  if (process.env.FOTOS) {
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.waitForTimeout(300)
    await page.screenshot({ path: process.env.FOTOS + '/h2.png' })
    await page.setContent(html)
    await page.screenshot({ path: process.env.FOTOS + '/h3.png' })
  }
})
