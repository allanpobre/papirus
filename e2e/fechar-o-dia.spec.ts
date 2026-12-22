import AxeBuilder from '@axe-core/playwright'
import { irPara, verTudo } from './areas.ts'
import { expect, test, type Page } from './fixtures.ts'

async function semViolacoes(page: Page) {
  const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}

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
  const janela = page.getByRole('dialog', { name: /^Fechar o dia/ })
  const estante = page.getByRole('dialog', { name: /^A estante/ })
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
  // A manchete conta o que houve (aqui, sem personagem nem lugar, o quanto a história cresceu).
  await expect(janela.getByRole('region', { name: 'O que você fez hoje' })).toContainText('Hoje a história cresceu 14 palavras.')
  await expect(janela.getByRole('region', { name: 'A frase do dia' })).toContainText('A chuva caiu a noite inteira')
  await janela.getByRole('textbox', { name: 'O que acontece depois?' }).fill('A porta da casa se abre sozinha.')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

  // O texto de hoje, montado como no livro de verdade; voltar não perde o bilhete.
  await janela.getByRole('button', { name: 'Ver como fica no livro' }).click()
  await expect(janela.getByText('Hoje virou 1 página.')).toBeVisible({ timeout: 20_000 })
  await expect(page.frameLocator('iframe[title="A página de hoje no livro"]').getByText('A chuva caiu a noite inteira')).toBeVisible()
  await janela.getByRole('button', { name: 'Voltar' }).click()
  await expect(janela.getByRole('textbox', { name: 'O que acontece depois?' })).toHaveValue('A porta da casa se abre sozinha.')

  // O livro do dia vai para a estante inteira, e a janela só fecha quando a pessoa quer.
  await janela.getByRole('button', { name: 'Pôr o livro na estante' }).click()
  await expect(estante.getByRole('heading', { name: '1 dia de criação' })).toBeVisible()
  await expect(estante.getByRole('button', { name: /\(hoje\)$/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(estante.getByRole('status')).toContainText('14 palavras')
  await semViolacoes(page)
  await estante.getByRole('button', { name: 'Por hoje está ótimo' }).click()
  await expect(estante).toHaveCount(0)

  // O bilhete ficou no Início, e a estante também (sem recarregar). "Ver a estante" abre direto nela.
  await expect(page.getByText('A porta da casa se abre sozinha.')).toBeVisible()
  await verTudo(page)
  const naTela = page.getByRole('region', { name: 'A sua estante' })
  await expect(naTela).toContainText('1 livro na estante')
  await naTela.getByRole('button', { name: 'Ver a estante' }).click()
  await expect(estante.getByRole('heading', { name: '1 dia de criação' })).toBeVisible()
  await estante.getByRole('button', { name: 'Fechar a estante' }).click()

  await page.getByRole('dialog', { name: 'Tudo do universo' }).getByRole('button', { name: 'Fechar', exact: true }).click()

  // Fechar o mesmo dia de novo não repete o livro, e o bilhete já vem escrito.
  await page.getByRole('button', { name: 'Fechar o dia' }).first().click()
  await expect(janela.getByRole('textbox', { name: 'O que acontece depois?' })).toHaveValue('A porta da casa se abre sozinha.')
  await semViolacoes(page)
  await janela.getByRole('button', { name: 'Pôr o livro na estante' }).click()
  await expect(estante.getByRole('heading', { name: '1 dia de criação' })).toBeVisible()
})

test('fechar o dia no escuro: sem violações de acessibilidade', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 780 })
  await page.goto('/app/?exemplo=ostria')
  await expect(page.getByRole('navigation', { name: 'Áreas' })).toBeVisible()
  await page.getByRole('button', { name: 'Fechar o dia' }).first().click()
  const janela = page.getByRole('dialog', { name: /^Fechar o dia/ })
  await expect(janela).toBeVisible()
  await semViolacoes(page)
})
