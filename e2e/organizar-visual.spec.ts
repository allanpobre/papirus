import { expect, test, type Page } from './fixtures.ts'
import { verModos } from './areas.ts'

/*
 * O Organizar no computador (o dono viu o Tales of Papilio numa tela de 1366 px): os avisos do Para arrumar em linha (não
 * em coluna centralizada), a página Nomes sem buracos entre as partes e, no Completar, o fato por inteiro (e marcado
 * como segredo quando o autor o guardou assim).
 */
test.use({ viewport: { width: 1366, height: 768 } })

const mundo = {
  formato: 'papirus-mundo',
  versao: 1,
  fichas: [
    { nome: 'Kael', tipo: 'personagem' },
    { nome: 'Vanderyu', tipo: 'especie' },
    { nome: 'Waterloom', tipo: 'lugar', resumo: 'Cidade do porto.' },
    { nome: 'Waterbloom', tipo: 'lugar', resumo: 'Cidade do porto, com outra grafia.' },
  ],
  fatos: [{ sobre: 'Kael', fato: 'é', valor: 'Vanderyu', segredo: true }],
}

/** Um universo novo e vazio (sem cenas, como o Tales of Papilio: só o roteiro) com o mundo trazido, já no Organizar. */
async function trazer(page: Page) {
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Maré')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect(page.getByRole('heading', { name: 'Comece o mundo' })).toBeVisible()
  await page.getByRole('region', { name: /mundo/ }).getByRole('button', { name: 'Trazer de outro app' }).click()
  const pagina = page.getByRole('region', { name: 'Trazer de outro app' })
  await pagina.locator('input[type=file]').setInputFiles({ name: 'mundo.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(mundo)) })
  await pagina.getByRole('button', { name: 'Trazer o mundo' }).click()
  await expect(page.getByText(/Mundo trazido/)).toBeVisible()
  await (await verModos(page)).getByRole('button', { name: 'Organizar' }).click()
  await expect(page.getByRole('heading', { name: 'Para arrumar' })).toBeVisible()
}

test('no computador, cada aviso do Para arrumar é uma linha: texto à esquerda e botões à direita', async ({ page }) => {
  await trazer(page)
  const aviso = page.locator('.tidy-aviso').first()
  await expect(aviso).toBeVisible()
  expect(await aviso.evaluate((el) => getComputedStyle(el).flexDirection)).toBe('row')
  const texto = await aviso.locator('.tidy-aviso-texto').boundingBox()
  const botoes = await aviso.locator('.tidy-aviso-acoes').boundingBox()
  // Lado a lado: o texto termina antes de os botões começarem, e os dois na mesma altura.
  expect(texto!.x + texto!.width).toBeLessThanOrEqual(botoes!.x + 1)
  expect(Math.abs(texto!.y - botoes!.y)).toBeLessThan(40)
})

test('a página Nomes não abre buracos entre o título, a explicação e as partes', async ({ page }) => {
  await trazer(page)
  await page.locator('[data-group="parecidos"]').getByRole('button', { name: /Revisar|Começar/ }).click()
  await expect(page.getByRole('heading', { name: 'Nomes parecidos' })).toBeVisible()
  const secao = await page.getByRole('heading', { name: 'Nomes parecidos' }).boundingBox()
  // Título, explicação e a parte seguinte ficam juntos no alto. Com as linhas da grade esticadas até a altura da tela (o
  // defeito), a parte descia para perto de y = 500 (e a caixa de cada elemento crescia, então medir a distância entre
  // as caixas não pegava nada).
  expect(secao!.y).toBeLessThan(300)
})

test('o Completar mostra o fato por inteiro e marca o segredo', async ({ page }) => {
  await trazer(page)
  await page.locator('[data-group="nome"]').getByRole('button', { name: /Revisar|Começar/ }).click()
  await expect(page.locator('.complete-card')).toBeVisible()
  // A fila começa pelas fichas só com o nome; vai até a Kael (Vanderyu é uma espécie, Waterloom já tem resumo).
  for (let i = 0; i < 6 && !(await page.locator('.complete-head').filter({ hasText: 'Kael' }).count()); i++) {
    await page.getByRole('button', { name: /^Pular/ }).first().click()
  }
  const sabe = page.locator('.complete-known')
  // São só três linhas até o "Ver tudo".
  const ver = sabe.getByRole('button', { name: /^Ver tudo/ })
  if (await ver.count()) await ver.click()
  await expect(sabe).toContainText('Kael é Vanderyu')
  await expect(sabe).toContainText('Segredo')
})
