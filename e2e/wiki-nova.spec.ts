import { readFile, writeFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { irPara } from './areas.ts'
import { expect, test } from './fixtures.ts'

/** Baixa a wiki do exemplo de Oz (retratos, mapa e linha do tempo) e devolve o arquivo salvo, como quem o recebe. */
async function baixar(page: Page, saida: string, estilo?: string) {
  await page.goto('/app/?exemplo')
  await irPara(page, /^Ajustes e dados/)
  await page.getByRole('navigation', { name: 'Categorias dos ajustes' }).getByRole('button', { name: 'Importar e wiki' }).click()
  if (estilo) {
    await page.getByRole('button', { name: 'Personalizar e ver como fica' }).click()
    await page.getByRole('radio', { name: estilo }).click()
  }
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Baixar a wiki (.html)' }).click()
  const html = await readFile((await (await download).path())!, 'utf8')
  await writeFile(saida, html)
  return { html, url: `file://${saida}` }
}

test('o arquivo da wiki: capa, assunto, ficha, busca, mapa sem nomes por cima uns dos outros e voltar', async ({ page, browser }, info) => {
  const { html, url } = await baixar(page, info.outputPath('wiki.html'))
  // Tudo dentro do arquivo: nenhuma letra, imagem ou programa de fora.
  expect(html).toContain("font-family:'Wiki Titulo';src:url(data:font/woff2;base64,")
  expect(html).not.toMatch(/(?:src|href)="https?:/)

  const context = await browser.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true })
  const wiki = await context.newPage()
  const erros: string[] = []
  wiki.on('pageerror', (e) => erros.push(e.message))
  await wiki.goto(url)
  await expect(wiki.getByRole('heading', { level: 1 })).toHaveText('Terra de Oz')
  // Da capa ao assunto, do assunto à ficha.
  await wiki.locator('.assunto', { hasText: 'Lugares' }).click()
  await expect(wiki.locator('.page.on h2').first()).toContainText('Lugares')
  await wiki.locator('.page.on .card', { hasText: 'Cidade das Esmeraldas' }).first().click()
  await expect(wiki.locator('.page.on h2').first()).toHaveText('Cidade das Esmeraldas')
  // O retrato vai uma vez só no arquivo, e os rostos pequenos usam o mesmo.
  await wiki.goto(`${url}#inicio`)
  expect(await wiki.locator('.gente .thumb').first().evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('data:image')

  // Voltar devolve ao ponto em que se estava.
  await wiki.locator('.assunto', { hasText: 'Personagens' }).click()
  const longe = wiki.locator('.page.on .card', { hasText: 'Tiktok' })
  await longe.scrollIntoViewIfNeeded()
  const antes = await wiki.evaluate(() => scrollY)
  expect(antes).toBeGreaterThan(500)
  await longe.click()
  await expect(wiki.locator('.page.on h2').first()).toHaveText('Tiktok')
  expect(await wiki.evaluate(() => scrollY)).toBe(0)
  await wiki.goBack()
  await expect(wiki.locator('.page.on h2').first()).toContainText('Personagens')
  expect(Math.abs((await wiki.evaluate(() => scrollY)) - antes)).toBeLessThan(120)

  // A busca põe o nome na frente e o Enter abre.
  await wiki.locator('#busca').fill('espantalho')
  await expect(wiki.locator('#resultados .card').first().locator('strong')).toHaveText('Espantalho')
  await expect(wiki.locator('#achados')).toContainText('achados')
  await wiki.locator('#busca').press('Enter')
  await expect(wiki.locator('.page.on h2').first()).toHaveText('Espantalho')
  await wiki.locator('#busca').fill('zzzz')
  await expect(wiki.locator('#achados')).toHaveText('Nada com “zzzz”.')
  await wiki.locator('#busca').press('Escape')
  await expect(wiki.locator('.page.on h2').first()).toHaveText('Espantalho')

  // No mapa, nenhum nome à vista cai em cima de outro; a lista diz todos.
  await wiki.goto(`${url}#mapas`)
  await wiki.waitForTimeout(400)
  const batidas = () =>
    wiki.evaluate(() => {
      const r = [...document.querySelectorAll('.page.on :is(.region,.pin span,.road-days)')].filter((e) => getComputedStyle(e).visibility === 'visible').map((e) => e.getBoundingClientRect())
      return r.flatMap((a, i) => r.slice(i + 1).filter((b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)).length
    })
  expect(await batidas()).toBe(0)
  expect(await wiki.locator('.page.on .legenda li').count()).toBeGreaterThan(8)
  await wiki.getByRole('button', { name: 'Ampliar' }).click()
  await expect(wiki.getByRole('button', { name: 'Diminuir' })).toBeVisible()
  expect(await batidas()).toBe(0)
  expect(await wiki.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)

  await wiki.goto(`${url}#inicio`)
  await wiki.getByRole('button', { name: 'Ficha ao acaso' }).click()
  await expect(wiki.locator('.page.on.entry h2').first()).toBeVisible()
  expect(erros).toEqual([])
  await context.close()
})

for (const [estilo, cor] of [['Clássico', 'light'], ['Clássico', 'dark'], ['Moderno', 'light'], ['Pergaminho', 'light'], ['Noturno', 'light']] as const) {
  test(`wiki sem violações de acessibilidade: ${estilo}, ${cor}`, async ({ page, browser }, info) => {
    const { url } = await baixar(page, info.outputPath('wiki.html'), estilo)
    const found: string[] = []
    for (const width of [390, 1280]) {
      const context = await browser.newContext({ viewport: { width, height: 800 }, colorScheme: cor, reducedMotion: 'reduce' })
      const wiki = await context.newPage()
      await wiki.goto(url)
      const ficha = async (nome: string) => wiki.evaluate((n) => [...document.querySelectorAll('article.entry')].find((a) => a.querySelector('h2')?.textContent === n)!.id, nome)
      for (const id of ['inicio', 'g-personagem', await ficha('Dorothy'), await ficha('Cidade das Esmeraldas'), 'linha-do-tempo', 'mapas']) {
        await wiki.goto(`${url}#${id}`)
        await wiki.waitForTimeout(150)
        const { violations } = await new AxeBuilder({ page: wiki }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
        found.push(...violations.map((v) => `${width} ${id}: ${v.id} — ${v.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} [${n.any[0]?.message ?? ''}]`).join(' | ')}`))
      }
      await context.close()
    }
    expect(found).toEqual([])
  })
}
