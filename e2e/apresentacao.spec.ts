import { expect, test } from './fixtures.ts'

test('a apresentação leva ao app e ao exemplo', async ({ page }) => {
  await page.goto('/')
  // A palavra do meio troca (escrito, jogado, mapeado, lido); o leitor de tela ouve todas.
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Seu mundo, escrito, jogado, mapeado e lido')
  await expect(page.getByRole('heading', { name: 'O mesmo mundo, agora na mesa.' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Áreas' })).toHaveCount(0)

  await page.getByRole('link', { name: 'Abrir o exemplo: O Mágico de Oz' }).click()
  await expect(page).toHaveURL(/\/app\/$/)
  // O exemplo abre direto, no Início do universo.
  await expect(page.getByRole('heading', { name: 'Exemplo — Terra de Oz' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Continuar escrevendo' })).toBeVisible()
  await page.getByRole('button', { name: 'Continuar escrevendo' }).click()
  await expect(page.getByRole('textbox', { name: 'Texto da cena' })).toContainText('Dorothy')

  // Voltando à apresentação, quem já usa vê "Continuar".
  await page.goto('/')
  await expect(page.getByRole('link', { name: /Continuar no Papirus/ }).first()).toBeVisible()
})

test('links antigos de jogadores e retornos de login vão para o app', async ({ page }) => {
  await page.goto('/?mesa=6f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f')
  await expect(page).toHaveURL(/\/app\/\?mesa=6f1c2d3e/)
  // O retorno de login vai para o app, que explica o erro e limpa o endereço.
  await page.goto('/#error_description=teste&error=x')
  await expect(page.getByRole('dialog', { name: 'O link não funcionou' })).toContainText('teste')
  await expect(page).toHaveURL(/\/app\/$/)
})

test('a apresentação mostra os mundos para abrir, a mesa nova e o gerador da Oficina', async ({ page }) => {
  await page.goto('/')
  // A vitrine: três mundos prontos, cada um abre de verdade (com o mapa dele na capa).
  const mundos = page.locator('#mundos')
  await expect(mundos.getByRole('heading', { level: 3 })).toHaveText(['Terra de Oz', 'O Alienista', 'As Cinzas de Ostria'])
  await expect(mundos.getByRole('link', { name: 'Abrir o mundo' }).nth(1)).toHaveAttribute('href', /exemplo=alienista/)
  await expect(page.locator('.lp-num')).toHaveCount(5)
  // A Mesa mostra quatro coisas e guarda o resto num "ver mais"; o Mundo mostra os quadros que se desenham sozinhos.
  await expect(page.locator('.lp-mesa').getByText('Mais 3 coisas da Mesa')).toBeVisible()
  await expect(page.getByRole('heading', { name: /Os quadros se desenham sozinhos/ })).toBeVisible()
  await expect(page.getByRole('img', { name: /Terra de Oz se divide em Munchkins, Winkies, Quadlings e Norte/ })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Temas da mesa' }).getByRole('listitem')).toHaveCount(6)

  const ideia = page.getByRole('figure', { name: 'Gerador de ideias da Oficina' })
  await ideia.scrollIntoViewIfNeeded()
  await ideia.getByRole('radio', { name: 'Mesa' }).click()
  await expect(ideia.getByText('Quem pede')).toBeVisible()
  await ideia.getByRole('button', { name: 'Sortear outra' }).click()
  await expect(ideia.getByText('A complicação')).toBeVisible()
  // As barras do celular seguem a cor da página.
  await expect(page.locator('meta[name="theme-color"]').first()).toHaveAttribute('content', /^#[0-9a-f]{6}$/)
})

test('a apresentação mostra a mesa dos dois lados e as telas de cada setor', async ({ page }) => {
  await page.goto('/')
  const trio = page.getByRole('figure', { name: /o mestre com o escudo no tablet e dois jogadores com o cartão no celular/ })
  await trio.scrollIntoViewIfNeeded()
  // A vez da Kaya chega no meio da tela; ela rola; o mestre confere e tira o dano; ela termina, a vez vai ao Taren e a revelação chega aos dois (uns 15 segundos).
  await expect(trio.locator('.lp-turn-now').getByText('Sua vez, Kaya!')).toBeVisible({ timeout: 6_000 })
  await expect(trio.locator('.lp-tray').getByText('Kaya · Espada longa contra Goblin')).toBeVisible({ timeout: 8_000 })
  await expect(trio.getByText('Goblin derrotado')).toBeVisible({ timeout: 10_000 })
  await expect(trio.getByText('Sua vez, Taren!').first()).toBeVisible({ timeout: 6_000 })
  await expect(trio.getByText('Revelado', { exact: true })).toBeVisible({ timeout: 8_000 })
  await expect(trio.getByText('O mestre revelou: a Ordem do Corvo')).toHaveCount(2)

  // Os passos da escrita e os amigos também têm a sua telinha.
  await expect(page.locator('.lp-steps .lp-mini')).toHaveCount(3)
  await expect(page.getByRole('figure', { name: /novidades dos amigos/ })).toBeVisible()

  // Por dentro: cada setor com as suas telas.
  const setores = page.getByRole('group', { name: 'Setor' })
  await expect(setores.getByRole('button')).toHaveCount(3)
  await expect(page.getByRole('tablist', { name: 'Telas: Escrita' }).getByRole('tab')).toHaveText(['Estrutura', 'Página e Revisão', 'Ficha do mundo', 'Treino', 'Placar'])
  await setores.getByRole('button', { name: 'Mesa de RPG' }).click()
  const mesa = page.getByRole('tablist', { name: 'Telas: Mesa de RPG' })
  await expect(mesa.getByRole('tab')).toHaveText(['Escudo do mestre', 'Combate', 'Ficha de jogo'])
  await mesa.getByRole('tab', { name: 'Combate' }).click()
  await expect(page.getByRole('tabpanel')).toBeVisible()
  await expect(page.locator('.lp-show-note')).toContainText('três jeitos de iniciativa: clássica, por lados ou pipoca')
  // Escolher uma tela para de girar sozinho.
  await page.waitForTimeout(8500)
  await expect(mesa.getByRole('tab', { name: 'Combate' })).toHaveAttribute('aria-selected', 'true')
})

test('a página de privacidade abre pela apresentação e pela Casa, e serve sem script', async ({ page, browser, baseURL }) => {
  await page.goto('/')
  await page.getByRole('contentinfo').getByRole('link', { name: 'Privacidade e combinados' }).click()
  await expect(page).toHaveURL(/\/privacidade\/$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Privacidade e combinados' })).toBeVisible()
  await page.getByRole('link', { name: 'Abrir o Papirus' }).click()
  await expect(page).toHaveURL(/\/app\/$/)
  await expect(page.getByRole('link', { name: 'Privacidade', exact: true })).toHaveAttribute('href', '../privacidade/')

  // Só texto: abre com o script desligado e cabe no celular mais estreito.
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false, viewport: { width: 320, height: 640 } })
  const plain = await context.newPage()
  await plain.goto('/privacidade/')
  for (const name of ['O que fica no aparelho', 'O que sai do aparelho, e quando', 'Ver, levar embora e apagar', 'Idade', 'Contato']) await expect(plain.getByRole('heading', { name, exact: true })).toBeVisible()
  await context.close()
})

test('no celular: o atalho leva à parte escolhida, os mundos passam de lado e o resto das listas abre em "Mais"', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await page.goto('/')
  const atalho = page.getByRole('navigation', { name: 'Ir direto para' })
  await expect(atalho.getByRole('link')).toHaveText(['Escrita', 'Mundo', 'Livro', 'Mesa de RPG', 'Oficina', 'Amigos'])
  await atalho.getByRole('link', { name: 'Mesa de RPG' }).click()
  await expect(page.getByRole('heading', { name: 'O mesmo mundo, agora na mesa.' })).toBeInViewport()

  // O terceiro mundo fica fora da tela até passar de lado; a página em si não rola de lado.
  const ultimo = page.locator('#mundos').getByRole('link', { name: 'Abrir o mundo' }).nth(2)
  await ultimo.focus()
  await expect(ultimo).toBeInViewport()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)

  await expect(page.getByRole('heading', { name: 'Linha do tempo', exact: true })).toBeHidden()
  await page.getByText('Mais 10 coisas que ele faz').click()
  await expect(page.getByRole('heading', { name: 'Linha do tempo', exact: true })).toBeVisible()
  await page.getByText('Mais 2 coisas com os amigos').click()
  await expect(page.getByRole('heading', { name: 'Placar dos treinos' })).toBeVisible()
})

test('as cores: quem chega vê a Noite; quem já usava o Vinho continua com ele, na apresentação, na privacidade e no app', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-accent', 'noite')
  await page.evaluate(() => localStorage.setItem('papirus:prefs', JSON.stringify({ accent: 'vinho' })))
  for (const url of ['/', '/privacidade/', '/app/']) {
    await page.goto(url)
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    await expect(page.locator('html')).not.toHaveAttribute('data-accent', /./)
  }
})
