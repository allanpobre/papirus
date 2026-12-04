import { irPara, openPart } from './areas.ts'
import { expect, test } from './fixtures.ts'

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

test('Pistas e mistérios no celular: uma lista só, do estado escolhido no alto, e "Mover para…" com Desfazer', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await openPart(page, 'Pistas e mistérios')
  await expect(page.locator('.seed-card').first()).toBeVisible()
  // Uma lista só (nada rola de lado): a das abertas, na largura da tela.
  const estados = page.getByRole('group', { name: 'Estado das tramas' })
  await expect(estados.getByRole('button', { name: /^Aberta/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.seed-col-aberta')).toBeVisible()
  await expect(page.locator('.seed-col-resolvida')).toBeHidden()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  const lista = (await page.locator('.seed-col-aberta').boundingBox())!
  expect(lista.width).toBeGreaterThan(330)

  // Os botões do alto trocam a lista.
  await estados.getByRole('button', { name: /^Resolvida/ }).click()
  await expect(estados.getByRole('button', { name: /^Resolvida/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.seed-col-resolvida')).toBeVisible()
  await expect(page.locator('.seed-col-aberta')).toBeHidden()
  await estados.getByRole('button', { name: /^Aberta/ }).click()

  // "Mover para…": a trama aberta vai para Resolvida, com um toque, e dá para desfazer.
  const cartao = page.locator('.seed-col-aberta .seed-card', { hasText: 'Os trezentos e doze degraus' })
  const mover = cartao.getByRole('button', { name: /^Mover .* para…$/ })
  expect((await mover.boundingBox())!.height).toBeGreaterThanOrEqual(38)
  await mover.click()
  const opcoes = cartao.getByRole('group', { name: /^Mover .* para$/ })
  await expect(opcoes.getByRole('button')).toHaveText(['Parcial', 'Resolvida', 'Abandonada'])
  expect((await opcoes.getByRole('button', { name: 'Resolvida' }).boundingBox())!.height).toBeGreaterThanOrEqual(38)
  await opcoes.getByRole('button', { name: 'Resolvida' }).click()
  await expect(page.locator('.seed-col-resolvida .seed-card', { hasText: 'Os trezentos e doze degraus' })).toBeAttached()
  await expect(page.locator('.seed-col-aberta .seed-card', { hasText: 'Os trezentos e doze degraus' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Desfazer' }).click()
  await expect(page.locator('.seed-col-aberta .seed-card', { hasText: 'Os trezentos e doze degraus' })).toBeVisible()
})

test('a janela da trama no celular: tipo e estado lado a lado, nada passa da largura e as pistas se alcançam', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await openPart(page, 'Pistas e mistérios')
  await page.getByRole('group', { name: 'Estado das tramas' }).getByRole('button', { name: /^Parcial/ }).click()
  await page.locator('.seed-card-open', { hasText: 'Quem é o Homem Pálido' }).click()
  const janela = page.getByRole('dialog', { name: 'Mistério' })
  await expect(janela).toBeVisible()
  const caixa = async (nome: string) => (await janela.getByLabel(nome, { exact: true }).boundingBox())!
  const tipo = await caixa('Tipo')
  const estado = await caixa('Estado')
  // Lado a lado: mesma altura, um depois do outro.
  expect(Math.abs(tipo.y - estado.y)).toBeLessThan(4)
  expect(estado.x).toBeGreaterThan(tipo.x + tipo.width - 4)
  const prep = await caixa('Preparada em')
  const paga = await caixa('Paga em')
  expect(Math.abs(prep.y - paga.y)).toBeLessThan(4)
  // Nada passa da largura da janela.
  const sobra = await janela.evaluate((d) => [...d.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > d.getBoundingClientRect().right + 1).length)
  expect(sobra).toBe(0)
  // As pistas estão na janela e dá para chegar nelas rolando.
  const pistas = janela.getByRole('textbox', { name: 'Pista', exact: true })
  await expect(pistas).toHaveCount(5)
  await pistas.last().scrollIntoViewIfNeeded()
  const pb = (await pistas.last().boundingBox())!
  expect(pb.width).toBeGreaterThan(150)
  expect(pb.y + pb.height).toBeLessThanOrEqual(844)
  // Adicionar uma pista com o dedo.
  await janela.getByRole('textbox', { name: 'Nova pista' }).fill('A sombra na janela da torre')
  await janela.getByRole('button', { name: 'Pista', exact: true }).click()
  await expect(pistas).toHaveCount(6)
})

test('no celular, criar trama e criar evento ficam atrás do "+", e o Menu não repete a frase do que a barra já mostra', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  // Pistas: a lista vem primeiro; "Nova trama" abre o formulário, que fecha ao criar.
  await openPart(page, 'Pistas e mistérios')
  await expect(page.getByRole('textbox', { name: 'Nova trama' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Nova trama' }).click()
  await page.getByRole('textbox', { name: 'Nova trama' }).fill('A chave que some')
  await page.getByRole('button', { name: 'Criar', exact: true }).click()
  await expect(page.getByRole('textbox', { name: 'Nova trama' })).toHaveCount(0)
  await expect(page.locator('.seed-card', { hasText: 'A chave que some' }).first()).toBeAttached()

  // Linha do tempo: o mesmo.
  await openPart(page, 'Linha do tempo')
  await expect(page.getByRole('textbox', { name: 'Novo evento', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Novo evento' }).click()
  await expect(page.getByRole('textbox', { name: 'Novo evento', exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'Fechar' }).click()
  await expect(page.getByRole('textbox', { name: 'Novo evento', exact: true })).toHaveCount(0)

  // Menu: quem já está na barra de baixo vai sem a frase; o resto continua com ela.
  await irPara(page, 'Menu')
  const menu = page.getByRole('group', { name: 'Todas as áreas' })
  await expect(menu.getByRole('button', { name: /^Publicar/ })).not.toContainText('Montar o livro')
  await expect(menu.getByRole('button', { name: /^Ajustes/ })).toContainText('Este universo')
})
