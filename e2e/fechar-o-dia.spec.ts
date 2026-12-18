import AxeBuilder from '@axe-core/playwright'
import { irPara } from './areas.ts'
import { expect, test } from './fixtures.ts'

// Plano 11, fase 4: "Fechar o dia" mostra o que se fez hoje, a frase do dia, o bilhete e a estante.
test('fechar o dia: resumo, frase, bilhete e estante, no celular', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 780 })
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Dia')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect(page.getByRole('navigation', { name: 'Áreas' })).toBeVisible()

  // Hoje ainda não teve nada: a janela diz isso, sem cobrar nada.
  await page.getByRole('button', { name: 'Fechar o dia' }).first().click()
  const janela = page.getByRole('dialog', { name: 'Fechar o dia' })
  await expect(janela).toContainText('Hoje ainda não teve nada')
  await janela.getByRole('button', { name: 'Por hoje está ótimo' }).click()
  await expect(janela).toHaveCount(0)

  // Escreve uma cena com uma frase de tamanho de frase do dia.
  await page.getByRole('button', { name: 'Começar a escrever' }).first().click()
  const editor = page.getByRole('textbox', { name: 'Texto da cena' })
  await editor.click()
  await page.keyboard.type('A chuva caiu a noite inteira sobre o telhado da velha casa de pedra.')
  await expect(page.getByRole('status').first()).toBeVisible()
  // No celular, a barra de baixo some enquanto se digita: tira o foco do texto para voltar ao Início.
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await irPara(page, 'Início')

  await page.getByRole('button', { name: 'Fechar o dia' }).first().click()
  await expect(janela).toContainText('O que você fez hoje')
  await expect(janela).toContainText('Escreveu')
  await expect(janela.getByRole('region', { name: 'A frase do dia' })).toContainText('A chuva caiu a noite inteira')
  await janela.getByRole('textbox', { name: 'O que acontece depois?' }).fill('A porta da casa se abre sozinha.')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await janela.getByRole('button', { name: 'Por hoje está ótimo' }).click()
  await expect(janela).toHaveCount(0)

  // O bilhete ficou no Início e a estante guardou o livro do dia.
  await expect(page.getByText('A porta da casa se abre sozinha.')).toBeVisible()
  // E o Início mostra a estante sem precisar recarregar (aparece na hora em que o dia é fechado).
  await expect(page.getByRole('region', { name: 'A sua estante' })).toContainText('1 livro na estante')
  await page.getByRole('button', { name: 'Fechar o dia' }).first().click()
  await expect(janela.getByRole('region', { name: 'A estante' })).toContainText('1 livro na estante')
  const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
})

test('fechar o dia no escuro: sem violações de acessibilidade', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 780 })
  await page.goto('/app/?exemplo=ostria')
  await expect(page.getByRole('navigation', { name: 'Áreas' })).toBeVisible()
  await page.getByRole('button', { name: 'Fechar o dia' }).first().click()
  const janela = page.getByRole('dialog', { name: 'Fechar o dia' })
  await expect(janela).toBeVisible()
  const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
})
