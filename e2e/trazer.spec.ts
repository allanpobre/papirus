import { expect, test, type Locator, type Page } from './fixtures.ts'
import { fecharModos, openPart, verModos } from './areas.ts'

/*
 * Trazer (página do modo Organizar): antes de trazer, a lista das fichas do arquivo por tipo, com uma caixa em cada uma
 * (novas, só com o nome, parecidas com outra) e o que fica de fora quando se desmarca.
 */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

const mundo = {
  formato: 'papirus-mundo',
  versao: 1,
  fichas: [
    { nome: 'Mira', tipo: 'personagem', resumo: 'Faroleira.' },
    { nome: 'Lia', tipo: 'personagem' },
    { nome: 'Waterloom', tipo: 'lugar' },
    { nome: 'Waterbloom', tipo: 'lugar' },
  ],
  ligacoes: [
    { de: 'Mira', para: 'Lia', tipo: 'amiga de' },
    { de: 'Mira', para: 'Kael', tipo: 'irmã de' },
  ],
}
const arquivo = { name: 'mundo.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(mundo)) }

async function abrir(page: Page) {
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Maré')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect(page.getByRole('heading', { name: 'Comece o mundo' })).toBeVisible()
  await page.getByRole('region', { name: /mundo/ }).getByRole('button', { name: 'Trazer de outro app' }).click()
  const pagina = page.getByRole('region', { name: 'Trazer de outro app' })
  await pagina.locator('input[type=file]').setInputFiles(arquivo)
  return pagina
}

/** Abre uma caixa da mudança (uma por vez). */
const abrirCaixa = (lista: Locator, tipo: string) => lista.locator(`[data-kind="${tipo}"] .moving-box-label`).click()

test('a lista mostra cada ficha por tipo, avisa do nome parecido e deixa desmarcar antes de trazer', async ({ page }) => {
  const pagina = await abrir(page)
  await expect(pagina.getByText('Mundo em JSON: 5 fichas novas (1 só com o nome), 2 ligações.')).toBeVisible()
  const lista = pagina.getByRole('group', { name: 'Fichas do arquivo' })
  await expect(lista.getByText(/5 de 5 fichas marcadas para trazer/)).toBeVisible()
  // As caixas vêm fechadas, com o que há dentro na etiqueta; "Waterbloom" parece com "Waterloom" já aparece nela.
  const lugares = lista.locator('[data-kind="lugar"]')
  await expect(lugares).toContainText('Lugares · 2')
  await expect(lugares).toContainText(/parece com/)
  await abrirCaixa(lista, 'lugar')
  await expect(lista.getByText('parece com Waterloom: é a mesma?')).toBeVisible()
  await abrirCaixa(lista, 'personagem')
  await expect(lista.getByRole('checkbox', { name: 'Mira' })).toBeChecked()
  await expect(lista.locator('[data-status="so-nome"]').getByRole('checkbox', { name: 'Kael' })).toBeChecked()

  // Desmarcou a Lia: ela não entra, e a ligação dela cai com ela.
  await lista.getByRole('checkbox', { name: 'Lia' }).uncheck()
  await expect(pagina.getByText('Mundo em JSON: 4 fichas novas (1 só com o nome), 1 ligação.')).toBeVisible()
  await expect(pagina.getByText('Sem a ficha desmarcada, fica de fora: 1 ligação e o que mais cita esses nomes.')).toBeVisible()
  await expect(lista.getByText(/4 de 5 fichas marcadas/)).toBeVisible()

  // A marca da caixa dos lugares (as duas Water…) deixa a caixa inteira de fora.
  await lista.getByRole('checkbox', { name: 'Trazer a caixa Lugares' }).uncheck()
  await expect(lugares).toContainText('deixada de fora por você')
  await expect(pagina.getByText('Mundo em JSON: 2 fichas novas (1 só com o nome), 1 ligação.')).toBeVisible()
  await expect(lista.getByText(/2 de 5 fichas marcadas/)).toBeVisible()
  // Marcar a Lia de novo traz a ligação dela de volta.
  await lista.getByRole('checkbox', { name: 'Lia' }).check()
  await expect(pagina.getByText('Mundo em JSON: 3 fichas novas (1 só com o nome), 2 ligações.')).toBeVisible()
  await pagina.getByRole('button', { name: 'Trazer o mundo' }).click()
  await expect(page.getByRole('status', { name: 'Chegou do arquivo' })).toContainText('3 fichas novas, 2 ligações.')
})

test('desmarcado de verdade: a ficha não entra no universo', async ({ page }) => {
  const pagina = await abrir(page)
  const lista = pagina.getByRole('group', { name: 'Fichas do arquivo' })
  await abrirCaixa(lista, 'lugar')
  await lista.getByRole('checkbox', { name: 'Waterbloom' }).uncheck()
  await abrirCaixa(lista, 'personagem')
  await lista.getByRole('checkbox', { name: 'Kael' }).uncheck()
  await pagina.getByRole('button', { name: 'Trazer o mundo' }).click()
  await expect(page.getByRole('status', { name: 'Chegou do arquivo' })).toContainText('3 fichas novas, 1 ligação.')
  // A ligação de Mira e Lia está nas Ligações, e a do Kael não.
  await openPart(page, 'Ligações')
  await expect(page.getByText('amiga de').first()).toBeVisible()
  await expect(page.getByText('irmã de')).toHaveCount(0)
})

test('em 360 px a página não passa da largura e o Trazer está no modo Organizar', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  const pagina = await abrir(page)
  await expect(pagina.getByRole('group', { name: 'Fichas do arquivo' })).toBeVisible()
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(sobra).toBeLessThanOrEqual(0)
  await expect((await verModos(page)).getByRole('button', { name: 'Organizar', exact: true })).toHaveAttribute('aria-current', 'true')
  await fecharModos(page)
})

test('Ajustes › Importar e wiki tem o atalho que leva para a página Trazer', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await page.getByRole('navigation', { name: 'Áreas' }).first().waitFor()
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await page.getByRole('group', { name: 'Todas as áreas' }).getByRole('button', { name: /Ajustes e dados/ }).click()
  await page.getByRole('button', { name: /^Importar e wiki/ }).click()
  await page.getByRole('button', { name: /Abrir o Trazer/ }).click()
  const pagina = page.getByRole('region', { name: 'Trazer de outro app' })
  await expect(pagina.getByRole('button', { name: 'Escolher arquivos' })).toBeVisible()
  await expect((await verModos(page)).getByRole('button', { name: 'Organizar', exact: true })).toHaveAttribute('aria-current', 'true')
  await fecharModos(page)
})
