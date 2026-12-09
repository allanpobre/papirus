import { expect, test, type Page } from './fixtures.ts'
import { irPara } from './areas.ts'

/*
 * O modo Organizar: "Para arrumar" (os avisos em grupos) e "Completar" (as fichas em rascunho, uma por vez).
 * A fila começa pelas fichas só com o nome e pelas mais citadas, lembra de onde parou e deixa desfazer.
 */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

// Duas fichas só com o nome (Zeca tem mais ligações: vem primeiro) e a ligação de Zeca com a Mira, que já existe na Ostria.
const soNome = {
  formato: 'papirus-mundo',
  versao: 1,
  fichas: [
    { nome: 'Casa Torta', tipo: 'lugar' },
    { nome: 'Zeca', tipo: 'personagem' },
  ],
  ligacoes: [
    { de: 'Zeca', para: 'Casa Torta', tipo: 'mora em' },
    { de: 'Zeca', para: 'Mira', tipo: 'amigo de' },
  ],
}

async function trazerSoNome(page: Page) {
  await page.getByRole('region', { name: /mundo/ }).getByRole('button', { name: 'Trazer de outro app' }).click()
  const janela = page.getByRole('region', { name: 'Trazer de outro app' })
  await janela.locator('input[type=file]').setInputFiles({ name: 'mundo.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(soNome)) })
  await janela.getByRole('button', { name: 'Trazer o mundo' }).click()
  await expect(page.getByText(/Mundo trazido: 2 fichas novas/)).toBeVisible()
}

const modos = (page: Page) => page.getByRole('navigation', { name: 'Modos' })

test('Para arrumar mostra o que falta e o Completar leva as fichas uma por vez: Pronta, Desfazer, Pular, Está bom assim e retomar', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await page.getByRole('navigation', { name: 'Áreas' }).first().waitFor()
  await trazerSoNome(page)

  await irPara(page, 'Organizar')
  await expect(page.getByRole('heading', { name: 'Para arrumar' })).toBeVisible()
  await expect(page.getByText('2 fichas nasceram só com o nome')).toBeVisible()
  // A Ostria já tem 4 fichas em rascunho, todas com alguma coisa escrita.
  await expect(page.getByText('4 fichas em rascunho')).toBeVisible()

  // "Revisar" nas só com o nome leva ao Completar: a mais citada (Zeca) primeiro.
  await page.locator('[data-group="nome"]').getByRole('button', { name: /Revisar/ }).click()
  await expect(page.getByText('Ficha 1 de 6')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Zeca' })).toBeVisible()
  await expect(page.getByText('Só com o nome')).toBeVisible()
  await expect(page.getByRole('region', { name: 'O que já se sabe' })).toContainText('amigo de')

  // Uma frase e "Pronta": a ficha guarda o texto e a fila passa para a próxima.
  const frase = page.getByRole('textbox', { name: 'Uma frase sobre esta ficha' })
  await frase.fill('Um moleque do porto.')
  await page.getByRole('button', { name: 'Pronta', exact: true }).click()
  await expect(page.getByText('Ficha 2 de 6')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Casa Torta' })).toBeVisible()

  // Desfazer volta para o Zeca, com a frase que foi escrita.
  // (O aviso de "Mundo trazido" também tem um Desfazer: este é o da fila.)
  await page.locator('.complete-bar').getByRole('button', { name: 'Desfazer' }).click()
  await expect(page.getByText('Ficha 1 de 6')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Zeca' })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Uma frase sobre esta ficha' })).toHaveValue('Um moleque do porto.')

  // Pular deixa para depois; "Está bom assim" tira da fila sem marcar como pronta.
  await page.getByRole('button', { name: 'Pular' }).click()
  await expect(page.getByRole('heading', { name: 'Casa Torta' })).toBeVisible()
  await page.getByRole('button', { name: 'Está bom assim' }).click()
  await expect(page.getByText('Ficha 3 de 6')).toBeVisible()

  // Sair e voltar retoma: a Casa Torta saiu, o Zeca (pulado) foi para o fim; sobram as 4 do exemplo e o Zeca.
  await page.getByRole('navigation', { name: 'Áreas' }).getByRole('button', { name: 'Para arrumar' }).click()
  await expect(page.getByText('5 fichas em rascunho')).toBeVisible()
  await expect(page.getByText(/nasceram só com o nome|nasceu só com o nome/)).toHaveCount(0)
  await page.locator('[data-group="rascunho"]').getByRole('button', { name: /Revisar/ }).click()
  await expect(page.getByText('Ficha 1 de 5')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Zeca' })).toHaveCount(0)
})

test('filtrar por tipo: ao zerar o tipo, o seletor continua nele e há um caminho de volta para todos', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await page.getByRole('navigation', { name: 'Áreas' }).first().waitFor()
  await irPara(page, 'Organizar')
  await page.locator('[data-group="rascunho"]').getByRole('button', { name: /Revisar/ }).click()
  await expect(page.getByText('Ficha 1 de 4')).toBeVisible()
  const filtro = page.getByRole('combobox', { name: 'Só fichas de um tipo' })
  await filtro.selectOption({ label: 'Lugar (1)' })
  await expect(page.getByText('Ficha 1 de 1')).toBeVisible()
  await page.getByRole('button', { name: 'Pronta', exact: true }).click()
  // Fim da fila deste tipo: o seletor não mente (Lugar, 0) e "Ver todos os tipos" leva de volta ao resto.
  await expect(page.getByRole('heading', { name: 'Fim da fila' })).toBeVisible()
  await expect(filtro.locator('option:checked')).toHaveText('Lugar (0)')
  await page.getByRole('button', { name: 'Ver todos os tipos' }).click()
  await expect(page.getByText('Ficha 1 de 3')).toBeVisible()
})

test('um aviso do Para arrumar se esconde e volta', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await page.getByRole('navigation', { name: 'Áreas' }).first().waitFor()
  await irPara(page, 'Organizar')
  const grupo = page.locator('[data-group="rascunho"]')
  await expect(grupo).toBeVisible()
  await grupo.getByRole('button', { name: /Está bom assim, esconder/ }).click()
  await expect(grupo).toHaveCount(0)
  const escondidos = page.getByText(/Avisos escondidos \(1\)/)
  await escondidos.click()
  await page.getByRole('button', { name: 'Mostrar de novo' }).click()
  await expect(page.locator('[data-group="rascunho"]')).toBeVisible()
})

test('com quatro modos, o alto do celular cabe em 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await page.goto('/app/?exemplo=ostria')
  await page.getByRole('navigation', { name: 'Áreas' }).first().waitFor()
  const barra = modos(page)
  for (const nome of ['Escrita', 'Mundo', 'Mesa', 'Organizar']) await expect(barra.getByRole('button', { name: nome, exact: true })).toBeVisible()
  // Nada passa da largura da tela e nenhum nome fica cortado.
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(sobra).toBeLessThanOrEqual(0)
  const cortados = await page.locator('.phone-top .app-mode-label').evaluateAll((els) => els.filter((el) => el.scrollWidth > el.clientWidth).map((el) => el.textContent))
  expect(cortados).toEqual([])
})

test('no nível Simples o modo Organizar fica escondido (e a lista de ferramentas diz por quê)', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await page.getByRole('navigation', { name: 'Áreas' }).first().waitFor()
  await expect(modos(page).getByRole('button', { name: 'Organizar' })).toBeVisible()
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await page.getByRole('group', { name: 'Todas as áreas' }).getByRole('button', { name: /Ajustes e dados/ }).click()
  await page.getByRole('button', { name: /^Universo/ }).click()
  await page.getByRole('radio', { name: 'Simples' }).click()
  await expect(modos(page).getByRole('button', { name: 'Organizar' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await page.getByRole('group', { name: 'Todas as áreas' }).getByRole('button', { name: /Todas as ferramentas/ }).click()
  await expect(page.getByRole('region', { name: 'Todas as ferramentas' }).getByRole('button', { name: /^Organizar/ })).toContainText('modo Simples')
})
