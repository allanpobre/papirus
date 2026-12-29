import { abrirMenu, openPart } from './areas.ts'
import { expect, test } from './fixtures.ts'

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

test('Pontas soltas no celular: as soltas primeiro, as três respostas com Desfazer, e as amarradas dobradas', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await openPart(page, 'Pontas soltas')
  await expect(page.getByRole('heading', { name: '2 pontas soltas' })).toBeVisible()
  const cartao = page.locator('.end-card', { hasText: 'Os trezentos e doze degraus' })
  await expect(cartao).toContainText('Solta desde a cena 2')
  const amarradas = page.getByRole('list', { name: 'Amarradas' })
  await expect(amarradas).toBeHidden()

  // Vai voltar em…: só as cenas que vêm depois; a volta fica marcada, e a ponta continua solta.
  await cartao.getByRole('button', { name: 'Vai voltar em…' }).click()
  const volta = cartao.getByRole('combobox', { name: 'Em que cena ela volta?' })
  await expect(volta.locator('option').first()).toHaveText(/^3\. /)
  await volta.selectOption({ index: 1 })
  await cartao.getByRole('button', { name: 'Marcar' }).click()
  await expect(cartao).toContainText('Solta desde a cena 2, volta na cena 4')

  // Já amarrei: a cena da volta já vem escolhida. Vai para as amarradas, e dá para desfazer.
  expect((await cartao.getByRole('button', { name: 'Já amarrei' }).boundingBox())!.height).toBeGreaterThanOrEqual(40)
  await cartao.getByRole('button', { name: 'Já amarrei' }).click()
  await cartao.getByRole('button', { name: 'Amarrar', exact: true }).click()
  await expect(page.getByRole('heading', { name: '1 ponta solta' })).toBeVisible()
  await page.getByText('Amarradas, 2').click()
  await expect(amarradas.getByRole('listitem').filter({ hasText: 'Os trezentos e doze degraus' })).toContainText('Amarrada na cena 4')
  await page.locator('.toast', { hasText: 'está amarrada' }).getByRole('button', { name: 'Desfazer' }).click()
  await expect(page.getByRole('heading', { name: '2 pontas soltas' })).toBeVisible()
  await expect(cartao).toContainText('volta na cena 4')

  // Deixar em aberto, e soltar de novo pela janela.
  await cartao.getByRole('button', { name: 'Deixar em aberto' }).click()
  await page.getByText('Deixadas em aberto, 1').click()
  await cartao.locator('.end-open').click()
  await page.getByRole('dialog').getByRole('button', { name: 'Soltar de novo' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Pronto' }).click()
  await expect(page.getByRole('heading', { name: '2 pontas soltas' })).toBeVisible()
})

test('a janela de uma ponta no celular: o caminho cena por cena, uma pista a mais e os campos atrás de "Mudar"', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await openPart(page, 'Pontas soltas')
  await page.locator('.end-open', { hasText: 'Quem é o Homem Pálido' }).click()
  const janela = page.getByRole('dialog', { name: /Homem Pálido/ })
  const passos = janela.getByRole('list', { name: 'O caminho dela pelo livro' }).getByRole('listitem')
  const antes = await passos.count()
  expect(antes).toBeGreaterThan(4)
  const sobra = () =>
    janela.evaluate((d) => {
      const { left, right } = d.getBoundingClientRect()
      return [...d.querySelectorAll('*')].filter((e) => !e.closest('.sr-only, option') && (e.getBoundingClientRect().right > right + 1 || e.getBoundingClientRect().left < left - 1)).length
    })
  await janela.getByRole('button', { name: 'Vai voltar em…' }).click()
  expect(await sobra()).toBe(0)
  await janela.getByRole('textbox', { name: 'Nova pista' }).fill('A sombra na janela da torre')
  await janela.getByRole('button', { name: 'Guardar' }).click()
  await expect(passos).toHaveCount(antes + 1)
  await expect(passos.last()).toContainText('Sem cena ainda')

  await janela.getByRole('button', { name: 'Mudar' }).click()
  await expect(janela.getByRole('textbox', { name: 'Pista', exact: true })).toHaveCount(6)
  expect(await sobra()).toBe(0)
  await janela.getByLabel('Título', { exact: true }).fill('Quem é o Pálido?')
  await page.getByRole('dialog').getByRole('button', { name: 'Ver o caminho' }).click()
  await expect(page.getByRole('dialog', { name: 'Quem é o Pálido?' })).toBeVisible()
})

test('com a pergunta "Vai voltar em…" aberta, "Marcar" guarda a cena que se vê, mesmo depois de uma aparição nova', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await openPart(page, 'Pontas soltas')
  await page.locator('.end-open', { hasText: 'Os trezentos e doze degraus' }).click()
  const janela = page.getByRole('dialog', { name: 'Os trezentos e doze degraus' })
  const aparece = async (texto: string, cena: RegExp) => {
    await janela.getByRole('textbox', { name: 'Nova aparição' }).fill(texto)
    const lista = janela.getByRole('combobox', { name: 'Cena da nova aparição' })
    await lista.selectOption(await lista.locator('option').filter({ hasText: cena }).first().getAttribute('value'))
    await janela.getByRole('button', { name: 'Guardar' }).click()
  }
  await aparece('Mira conta os degraus de novo', /^3\. /)
  await janela.getByRole('button', { name: 'Vai voltar em…' }).click()
  const volta = janela.getByRole('combobox', { name: 'Em que cena ela volta?' })
  await expect(volta.locator('option').first()).toHaveText(/^4\. /)
  await aparece('Falta um degrau', /^5\. /)
  await expect(volta.locator('option').first()).toHaveText(/^6\. /)
  await janela.getByRole('button', { name: 'Marcar' }).click()
  await expect(janela.getByText('Solta desde a cena 2, volta na cena 6')).toBeVisible()
})

test('no celular, anotar uma ponta solta e criar evento ficam atrás do "+"', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  // Pontas soltas: a lista vem primeiro; o botão abre o campo, que fecha ao anotar.
  await openPart(page, 'Pontas soltas')
  await expect(page.getByRole('textbox', { name: 'Anotar uma ponta solta' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Anotar uma ponta solta' }).click()
  await page.getByRole('textbox', { name: 'Anotar uma ponta solta' }).fill('A chave que some')
  await page.getByRole('button', { name: 'Anotar', exact: true }).click()
  await expect(page.getByRole('textbox', { name: 'Anotar uma ponta solta' })).toHaveCount(0)
  await expect(page.locator('.end-card', { hasText: 'A chave que some' }).first()).toBeAttached()

  // Linha do tempo: o mesmo.
  await openPart(page, 'Linha do tempo')
  await expect(page.getByRole('textbox', { name: 'Novo evento', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Novo evento' }).click()
  await expect(page.getByRole('textbox', { name: 'Novo evento', exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'Fechar' }).click()
  await expect(page.getByRole('textbox', { name: 'Novo evento', exact: true })).toHaveCount(0)

  // Menu: cada parte num bloco do seu modo, e as Ferramentas embaixo.
  await abrirMenu(page)
  const menu = page.getByRole('group', { name: 'Todas as áreas' })
  await expect(menu.getByRole('group', { name: 'Escrita' }).getByRole('button', { name: 'Publicar' })).toBeVisible()
  await expect(menu.getByRole('group', { name: 'Ferramentas' }).getByRole('button', { name: /^Ajustes/ })).toBeVisible()
})

test('título comprido: a janela se chama "Ponta solta" e o título desce para o texto', async ({ page }) => {
  const titulo = 'Por que o faroleiro apagou a luz na noite em que o navio do irmão dele voltava do norte com a chave?'
  await page.goto('/app/?exemplo=ostria')
  await openPart(page, 'Pontas soltas')
  await page.getByRole('button', { name: 'Anotar uma ponta solta' }).click()
  await page.getByRole('textbox', { name: 'Anotar uma ponta solta' }).fill(titulo)
  await page.keyboard.press('Enter')
  const janela = page.getByRole('dialog', { name: 'Ponta solta' })
  if (!(await janela.isVisible())) await page.locator('.end-open', { hasText: 'faroleiro' }).click()
  await expect(janela).toContainText(titulo)
  expect((await janela.getByRole('heading', { name: 'Ponta solta' }).boundingBox())!.height).toBeLessThan(50)
})
