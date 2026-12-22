import AxeBuilder from '@axe-core/playwright'
import { expect, test } from './fixtures.ts'
import { irPara } from './areas.ts'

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
  // O exemplo tem os retratos de Denslow (1900).
  const avancar = leitor.getByRole('button', { name: 'Avançar' })
  const nome = leitor.locator('.novela-nome')
  for (let i = 0; i < 40 && !(await nome.isVisible()); i++) await avancar.click()
  await expect(nome).toHaveText('Bruxa do Norte')
  await expect(leitor.locator('.novela-rosto.is-aceso img')).toBeVisible()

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
  let inicial = false
  for (let i = 0; i < 30 && (await avancar.isEnabled()); i++) {
    await avancar.click()
    for (const n of await leitor.locator('.novela-nome').allTextContents()) vistos.add(n)
    inicial ||= (await leitor.locator('.novela-inicial').count()) > 0
  }
  expect(vistos.has('Kael')).toBe(true)
  // Sem imagens: o rosto é a inicial do nome.
  expect(inicial).toBe(true)
  expect([...vistos]).not.toContain('Vaelor')
  await expect(leitor).not.toContainText('Vaelor')
})

test('novela visual: o autor diz quem fala, completa o apelido e pode desligar a novela', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/app/?exemplo')
  await page.getByRole('button', { name: 'Ler como leitor' }).click()
  const leitor = page.getByRole('dialog', { name: 'Modo leitor' })
  await leitor.getByLabel('Ir para a cena').selectOption({ index: 1 })
  await leitor.getByRole('button', { name: /^Novela/ }).click()
  const caixa = leitor.locator('.novela-caixa')
  const avancar = leitor.getByRole('button', { name: 'Avançar' })
  // "— O próprio Oz é o Grande Mágico — respondeu a Bruxa": "a Bruxa" não é apelido de ninguém, então fica sem rosto.
  for (let i = 0; i < 60 && !(await caixa.textContent())?.includes('O próprio Oz é o Grande Mágico'); i++) await avancar.click()
  await expect(leitor.locator('.novela-nome')).toHaveCount(0)

  const quem = leitor.getByLabel('Quem fala?')
  await quem.selectOption({ label: 'Bruxa do Norte' })
  await expect(leitor.locator('.novela-nome')).toHaveText('Bruxa do Norte')
  const sugestao = leitor.getByRole('status').filter({ hasText: 'nos apelidos' })
  await expect(sugestao).toContainText('Pôr “a Bruxa” nos apelidos de Bruxa do Norte?')
  await sugestao.getByRole('button', { name: 'Pôr' }).click()
  await expect(sugestao).toHaveCount(0)

  // Com o apelido, o palpite já acerta: a marca pode sair, e as outras falas da Bruxa ganham rosto.
  await quem.selectOption({ index: 0 })
  await expect(quem.locator('option').first()).toHaveText('Palpite do Papirus (Bruxa do Norte)')
  await expect(leitor.locator('.novela-nome')).toHaveText('Bruxa do Norte')
  for (let i = 0; i < 40 && !(await caixa.textContent())?.includes('A estrada para a Cidade das Esmeraldas'); i++) await avancar.click()
  await expect(leitor.locator('.novela-nome')).toHaveText('Bruxa do Norte')

  // A marca fica no texto: fechar e abrir de novo mantém.
  await quem.selectOption({ label: 'Dorothy' })
  await leitor.getByRole('button', { name: 'Voltar ao universo' }).click()
  await page.getByRole('button', { name: 'Ler como leitor' }).click()
  await expect(leitor.locator('.novela-nome')).toHaveText('Dorothy')

  // Desligada no universo: o leitor só mostra o texto.
  await leitor.getByRole('button', { name: 'Voltar ao universo' }).click()
  await irPara(page, 'Menu', { exact: true })
  await page.getByRole('group', { name: 'Todas as áreas' }).getByRole('button', { name: /Ajustes/ }).click()
  await page.getByRole('navigation', { name: 'Categorias dos ajustes' }).getByRole('button', { name: /^Universo/ }).click()
  await page.getByLabel('Deixar ler como novela visual').uncheck()
  await irPara(page, 'Início', { exact: true })
  await page.getByRole('button', { name: 'Ler como leitor' }).click()
  await expect(leitor.locator('.novela')).toHaveCount(0)
  await expect(leitor.getByRole('button', { name: /^Novela/ })).toHaveCount(0)
})

test('novela visual: o automático avança sozinho, um toque para e segue na cena seguinte', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.clock.install({ time: new Date('2026-12-10T12:00:00') }) // ao meio-dia: perto da meia-noite, o relógio adiantado viraria o dia
  await page.goto('/app/?exemplo')
  await page.getByRole('button', { name: 'Ler como leitor' }).click()
  const leitor = page.getByRole('dialog', { name: 'Modo leitor' })
  await leitor.getByLabel('Ir para a cena').selectOption({ index: 1 })
  await leitor.getByRole('button', { name: /^Novela/ }).click()
  const contador = leitor.locator('.novela-botoes .tabular')
  await expect(contador).toHaveText(/^1 \//)

  await leitor.getByRole('button', { name: 'Automático' }).click()
  await expect(leitor.getByRole('status').filter({ hasText: 'Avançando sozinho' })).toBeVisible()
  await page.clock.runFor(20_000)
  await expect(contador).not.toHaveText(/^1 \//)
  // Um toque na caixa só para (não avança).
  const parado = await contador.textContent()
  await leitor.locator('.novela-caixa').click()
  await expect(leitor.getByRole('button', { name: 'Automático' })).toBeVisible()
  await expect(contador).toHaveText(parado ?? '')
  await page.clock.runFor(30_000)
  await expect(contador).toHaveText(parado ?? '')

  // Até o fim da cena, sozinho: passa para a próxima e continua.
  await leitor.getByRole('button', { name: 'Automático' }).click()
  for (let i = 0; i < 80 && (await leitor.getByLabel('Ir para a cena').inputValue()) === '1'; i++) await page.clock.runFor(20_000)
  await expect(leitor.getByLabel('Ir para a cena')).toHaveValue('2')
  await expect(leitor.getByRole('button', { name: 'Parar' })).toBeVisible()
  await leitor.getByRole('button', { name: 'Parar' }).click()
  await expect(leitor.getByRole('button', { name: 'Automático' })).toBeVisible()
})

test('novela visual: com o Ouvir, a voz lê cada trecho e avança', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { falas: string[] }
    w.falas = []
    const synth = {
      cancel() {},
      pause() {},
      resume() {},
      getVoices: () => [{ lang: 'pt-BR', name: 'teste' }],
      speak(u: { text: string; onend?: () => void }) {
        w.falas.push(u.text)
        setTimeout(() => u.onend?.(), 30)
      },
    }
    Object.defineProperty(window, 'speechSynthesis', { value: synth })
    ;(window as unknown as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance = function (this: { text: string }, t: string) {
      this.text = t
    }
  })
  await page.goto('/app/?exemplo')
  await page.getByRole('button', { name: 'Ler como leitor' }).click()
  const leitor = page.getByRole('dialog', { name: 'Modo leitor' })
  await leitor.getByLabel('Ir para a cena').selectOption({ index: 1 })
  await leitor.getByRole('button', { name: /^Novela/ }).click()
  await leitor.getByRole('button', { name: 'Ouvir' }).click()
  await expect.poll(() => page.evaluate(() => (window as unknown as { falas: string[] }).falas.length)).toBeGreaterThan(3)
  const primeira = await page.evaluate(() => (window as unknown as { falas: string[] }).falas[0])
  await expect(leitor.locator('.novela-caixa')).not.toContainText(primeira.slice(0, 30))
  await leitor.getByRole('button', { name: 'Parar' }).click()
  const n = await page.evaluate(() => (window as unknown as { falas: string[] }).falas.length)
  await page.waitForTimeout(300)
  expect(await page.evaluate(() => (window as unknown as { falas: string[] }).falas.length)).toBe(n)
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
