import AxeBuilder from '@axe-core/playwright'
import { expect, test } from './fixtures.ts'

test.use({ viewport: { width: 390, height: 780 } })

test('novela visual: um trecho por toque, o rosto de quem fala e o texto no mesmo ponto', async ({ page }) => {
  // Com "menos movimento", cada trecho aparece inteiro: um toque, um trecho.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/app/?exemplo')
  await page.getByRole('button', { name: 'Ler como leitor' }).click()
  const leitor = page.getByRole('dialog', { name: 'Modo leitor' })
  // A cena 2 tem a conversa de Dorothy com a Bruxa do Norte.
  await leitor.getByLabel('Ir para a cena').selectOption({ index: 1 })
  await leitor.getByRole('button', { name: /^Novela/ }).click()

  const caixa = leitor.locator('.novela-caixa')
  await expect(caixa).toBeVisible()
  await expect(leitor.locator('.novela-lugar')).toBeVisible()
  // Sem imagens no exemplo: o rosto é a inicial do nome.
  const avancar = leitor.getByRole('button', { name: 'Avançar' })
  const nome = leitor.locator('.novela-nome')
  for (let i = 0; i < 40 && !(await nome.isVisible()); i++) await avancar.click()
  await expect(nome).toHaveText('Bruxa do Norte')
  await expect(leitor.locator('.novela-rosto.is-aceso .novela-inicial')).toHaveText('B')

  // Teclado: a seta volta um trecho.
  const contador = leitor.locator('.novela-botoes .tabular')
  const antes = await contador.textContent()
  await page.keyboard.press('ArrowLeft')
  await expect(contador).not.toHaveText(antes ?? '')

  // "Texto" volta ao livro, no mesmo parágrafo.
  await leitor.getByRole('button', { name: 'Texto' }).click()
  await expect(leitor.locator('.leitor-text .leitor-aqui')).toBeVisible()
  await expect(caixa).toHaveCount(0)

  // De volta à novela, até o fim da cena: a próxima cena começa na novela.
  await leitor.getByRole('button', { name: /^Novela/ }).click()
  const proxima = leitor.locator('.novela-fim').getByRole('button', { name: 'Próxima cena' })
  // O foco fica na novela: o Espaço avança.
  for (let i = 0; i < 120 && !(await proxima.isVisible()); i++) await page.keyboard.press('Space')
  await proxima.click()
  await expect(leitor.getByLabel('Ir para a cena')).toHaveValue('2')
  await expect(caixa).toBeVisible()
})

test('novela visual: personagem secreto nunca ganha rosto', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/app/?exemplo=ostria')
  await page.getByRole('button', { name: 'Ler como leitor' }).click()
  const leitor = page.getByRole('dialog', { name: 'Modo leitor' })
  await leitor.getByRole('button', { name: /^Novela/ }).click()
  const avancar = leitor.getByRole('button', { name: 'Avançar' })
  const vistos = new Set<string>()
  for (let i = 0; i < 30 && (await avancar.isEnabled()); i++) {
    await avancar.click()
    for (const n of await leitor.locator('.novela-nome').allTextContents()) vistos.add(n)
  }
  expect(vistos.has('Kael')).toBe(true)
  expect([...vistos]).not.toContain('Vaelor')
  await expect(leitor).not.toContainText('Vaelor')
})

for (const scheme of ['light', 'dark'] as const) {
  test(`novela visual: acessível no ${scheme === 'light' ? 'claro' : 'escuro'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    await page.goto('/app/?exemplo')
    await page.getByRole('button', { name: 'Ler como leitor' }).click()
    const leitor = page.getByRole('dialog', { name: 'Modo leitor' })
    await leitor.getByLabel('Ir para a cena').selectOption({ index: 1 })
    await leitor.getByRole('button', { name: /^Novela/ }).click()
    for (let i = 0; i < 6; i++) await leitor.getByRole('button', { name: 'Avançar' }).click()
    const { violations } = await new AxeBuilder({ page }).include('.leitor').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([])
  })
}
