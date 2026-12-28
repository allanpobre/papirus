import { expect, test } from './fixtures.ts'
import { abrirCenas, irPara, momento } from './areas.ts'

/* A História abre na Visão (dez/2026): onde você está, o que vale olhar e o que ficou no ar; e a Estrutura virou "Cenas". */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

test('a Visão cabe numa tela; "É de propósito" cala a pergunta, dá para desfazer e para rever', async ({ page }) => {
  await page.goto('/app/?exemplo')
  await irPara(page, /^História/)
  const aqui = page.getByRole('region', { name: 'Onde você está' })
  await expect(aqui.getByRole('heading')).toHaveText('Você está na cena 1 de 24')
  expect(await page.locator('.stage').evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)

  const olhar = page.getByRole('region', { name: 'Vale olhar' })
  await expect(olhar).toContainText('1 de 4')
  await expect(olhar).toContainText('O meio da história cai em')
  await olhar.getByRole('button', { name: 'É de propósito' }).click()
  await expect(olhar).toContainText('1 de 3')
  await expect(olhar).not.toContainText('O meio da história')
  await page.getByRole('button', { name: 'Desfazer' }).click()
  await expect(olhar).toContainText('1 de 4')
  for (let i = 0; i < 4; i++) await olhar.getByRole('button', { name: 'É de propósito' }).click()
  await expect(olhar).toContainText('Nada pendente por aqui.')
  await olhar.getByRole('button', { name: 'Rever as 4 que você marcou como de propósito' }).click()
  await expect(olhar).toContainText('1 de 4')

  // As resolvidas ficam dobradas; a em aberto leva à pista.
  const pistas = page.getByRole('region', { name: 'Pistas', exact: true })
  await expect(pistas.getByRole('heading', { level: 2 })).toHaveText('1 pista em aberto')
  await pistas.getByText('3 resolvidas').click()
  await expect(pistas.getByRole('region', { name: 'Resolvidas' }).getByRole('listitem')).toHaveCount(3)
  await pistas.getByRole('button', { name: 'A moça Munchkin que espera' }).click()
  await expect(page.getByRole('dialog').getByRole('textbox', { name: 'Título' })).toHaveValue('A moça Munchkin que espera')
})

test('um livro com duas cenas mostra as cenas no lugar da faixa, e a Visão acompanha onde se parou', async ({ page }) => {
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('O último trem')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await irPara(page, /^História/)
  await page.getByRole('button', { name: 'Escrever a primeira cena' }).click()
  await expect(page.getByRole('textbox', { name: 'Texto da cena' })).toBeVisible()
  await irPara(page, /^História/)
  await expect(page.getByRole('heading', { name: 'Uma cena até agora' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Pistas' })).toContainText('Deixou algo no ar?')
  await page.getByRole('button', { name: 'Nova cena', exact: true }).click()
  await expect(page.getByRole('textbox', { name: 'Texto da cena' })).toBeVisible()
  await irPara(page, /^História/)
  await expect(page.getByRole('heading', { name: 'Duas cenas até agora' })).toBeVisible()
  await expect(page.locator('.scene-row.is-here .scene-row-num')).toHaveText('2')
})

test('quem escondia a História volta a ter a porta das Cenas', async ({ page }) => {
  await page.addInitScript(() => {
    const prefs = JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}')
    if (!prefs.menus) localStorage.setItem('papirus:prefs', JSON.stringify({ ...prefs, menus: { escrita: ['tramas'] } }))
  })
  await page.goto('/app/?exemplo')
  await abrirCenas(page)
  await expect(page.locator('.scene-row').first()).toBeVisible()
})

test('no computador, o Escrever tem Página e Revisão, e [ e ] andam pelas partes da História', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/app/?exemplo')
  await irPara(page, /^Escrever/)
  await momento(page, 'Revisão')
  await expect(page.getByRole('navigation', { name: 'Momento da escrita' }).getByRole('button')).toHaveText(['Página', 'Revisão'])
  await irPara(page, /^História/)
  await expect(page.locator('.story-here')).toBeVisible()
  await page.keyboard.press(']')
  await expect(page.locator('.organize-view')).toBeVisible()
  await page.keyboard.press('[')
  await expect(page.locator('.story-here')).toBeVisible()
})

test('com vários livros à vista, a Visão fala só do livro em que se parou; a cena sem texto aparece marcada na faixa', async ({ page }) => {
  await page.goto('/app/?exemplo')
  await abrirCenas(page)
  // Entra no fim do último livro: é lá que a pessoa está agora.
  await page.getByRole('button', { name: 'Nova cena no fim' }).click()
  await expect(page.locator('.view.write')).toBeVisible()
  await irPara(page, /^História/)
  await expect(page.getByRole('region', { name: 'Onde você está' }).getByRole('heading')).toHaveText('Você está na cena 3 de 3')
  expect((await page.locator('.story-here .map-seg.is-here').boundingBox())!.width).toBeGreaterThan(3)
  // A pista em aberto é do primeiro livro: aqui não entra na conta.
  await expect(page.getByRole('region', { name: 'Pistas', exact: true }).getByRole('heading', { level: 2 })).toHaveText('Deixou algo no ar?')
})
