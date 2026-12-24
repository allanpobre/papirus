import AxeBuilder from '@axe-core/playwright'
import { irPara, verTudo } from './areas.ts'
import { expect, test, type Page } from './fixtures.ts'

const next = (page: Page) => page.getByRole('region', { name: 'O próximo passo' })

test('o próximo passo: a última frase, o bilhete para amanhã e 15 minutos', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await expect(next(page).getByRole('heading', { name: 'A chegada' })).toBeVisible()
  await expect(next(page)).toContainText('impossível ver os olhos de alguém naquela neblina')
  const note = next(page).getByRole('note', { name: 'Bilhete para amanhã' })
  await expect(note).toContainText('Kael segue o estranho até a taverna')

  // Mudar o bilhete no próprio Início; Enter guarda.
  await note.getByRole('button', { name: 'Mudar o bilhete' }).click()
  await next(page).getByRole('textbox', { name: 'Bilhete para amanhã' }).fill('Kael sobe no navio e acha a bolsa de moedas.')
  await page.keyboard.press('Enter')
  await expect(note).toContainText('Kael sobe no navio e acha a bolsa de moedas.')

  // Na cena, o bilhete fica no fim do texto; apagado, volta o convite.
  await next(page).getByRole('button', { name: 'Continuar escrevendo' }).click()
  const inScene = page.getByRole('note', { name: 'Bilhete para amanhã' })
  await expect(inScene).toContainText('Bilhete para amanhã: Kael sobe no navio')
  await inScene.getByRole('button', { name: 'Apagar o bilhete' }).click()
  await expect(page.getByRole('button', { name: 'Deixar um bilhete para amanhã' })).toBeVisible()

  // 15 minutos: um sprint na cena, com o relógio no rodapé.
  await page
    .getByRole('navigation', { name: 'Áreas' })
    .getByRole('button', { name: /^Início/ })
    .click()
  await expect(next(page).getByRole('note')).toHaveCount(0)
  await page.getByRole('button', { name: '15 minutos' }).click()
  await expect(page.getByRole('timer', { name: /^Sprint: faltam 1[45]:/ })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Título da cena' })).toHaveValue('A chegada')
})

test('para quando der: até três coisas, sem cobrar rascunhos nem pistas abertas', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  const later = page.getByRole('region', { name: 'Para quando der' })
  await expect(later.getByRole('listitem')).toHaveCount(3)
  await expect(later).toContainText('5 perguntas da Revisão')
  await expect(later).toContainText('1 ideia esperando')
  await expect(later).toContainText('Sessão 2 — A Torre')
  await expect(page.locator('.home')).not.toContainText('em rascunho')
  await expect(page.locator('.home')).not.toContainText('tramas abertas')
  await expect(page.getByRole('region', { name: 'Mexido por último' })).toHaveCount(0)
  // Um treino só (com a dica numa linha) e o ritmo dobrado.
  await expect(page.getByRole('region', { name: 'Dica do dia' })).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Seu progresso' })).toHaveCount(0)
  // A capa do livro abre por cima ao entrar; o contraste se mede depois que ela sai.
  await expect(page.locator('.book-gate')).toHaveCount(0)
  // E depois que as entradas animadas terminam (no meio do fade, a cor ainda não é a final).
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity))
  const { violations } = await new AxeBuilder({ page }).include('.home').analyze()
  expect(violations.map((v) => v.id)).toEqual([])
  // As perguntas abrem a cena na Revisão, com a margem.
  await later.getByRole('button', { name: /5 perguntas da Revisão/ }).click()
  await expect(page.getByRole('complementary', { name: 'Margem viva' })).toBeVisible()
})

test('universo novo: só a primeira cena; depois de escrever, o dia e o bilhete', async ({ page }) => {
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Maré Baixa')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect(next(page).getByRole('heading', { name: 'Comece por uma cena.' })).toBeVisible()
  // Sem zeros, sem nível, sem calendário vazio.
  await expect(page.getByRole('navigation', { name: 'O seu mundo' })).toHaveCount(0)
  await expect(page.getByText('Seu ritmo', { exact: true })).toHaveCount(0)
  await expect(page.locator('.home-stats')).toHaveText('')
  await expect(next(page).getByText('Deixar um bilhete para amanhã')).toHaveCount(0)
  // O caminho já vem começado: criar o universo é o primeiro passo, feito.
  const passos = page.getByRole('region', { name: 'Primeiros passos' })
  await expect(passos.getByRole('listitem').first()).toHaveText('Criou o universo (feito)')
  await expect(passos).toContainText('1 de 4')
  // No celular, tudo isso e os Primeiros passos cabem sem rolar.
  await page.setViewportSize({ width: 360, height: 740 })
  await expect(page.getByRole('region', { name: 'Primeiros passos' })).toBeVisible()
  await expect.poll(() => page.locator('.stage').evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1)
  await page.setViewportSize({ width: 1280, height: 800 })

  await next(page).getByRole('button', { name: 'Começar a escrever' }).click()
  await page.getByRole('textbox', { name: 'Texto da cena' }).click()
  await page.keyboard.type('Ela abriu a porta e o mar tinha ido embora.')
  await page.getByRole('button', { name: 'Deixar um bilhete para amanhã' }).click()
  await page.getByRole('textbox', { name: 'Bilhete para amanhã' }).fill('Ela entra no barco e acha a carta do pai.')
  await page.getByRole('button', { name: 'Guardar o bilhete' }).click()
  await expect(page.getByRole('status').first()).toHaveText('Salvo')

  await page.reload()
  await page
    .getByRole('navigation', { name: 'Áreas' })
    .getByRole('button', { name: /^Início/ })
    .click()
  await expect(next(page).getByRole('note', { name: 'Bilhete para amanhã' })).toContainText('Ela entra no barco e acha a carta do pai.')
  await expect(page.locator('.home-stats')).toContainText('10 palavras hoje')
  await expect(page.locator('.home-stats')).toContainText('1 dia seguido')
  await expect(page.getByRole('navigation', { name: 'O seu mundo' })).toContainText('1 cena, 10 palavras')
  await expect(page.getByText('Seu ritmo', { exact: true })).toBeVisible()

  // No celular, os passos que faltam moram em "Ver tudo"; o tour fecha a folha antes de começar.
  await page.setViewportSize({ width: 390, height: 844 })
  const folha = await verTudo(page)
  await folha.getByRole('button', { name: 'Fazer o tour' }).click()
  await expect(folha).toHaveCount(0)
  await expect(page.locator('.tour')).toBeVisible()
})

test.describe('no celular', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  // O Início cabe numa tela: onde parou, o bilhete, o dia, a sugestão e "Ver tudo", sem rolar.
  for (const [exemplo, largura, altura] of [
    ['exemplo', 390, 844],
    ['exemplo', 360, 740],
    ['exemplo=alienista', 360, 740],
    ['exemplo=ostria', 390, 760],
    ['exemplo=ostria', 360, 640],
  ] as const) {
    test(`cabe numa tela, sem rolar (${exemplo}, ${largura}×${altura})`, async ({ page }) => {
      await page.setViewportSize({ width: largura, height: altura })
      await page.goto(`/app/?${exemplo}`)
      for (const nome of ['Continuar escrevendo', 'Fechar o dia', /^Cuidar do mundo/, /^Ver tudo/]) await expect(page.locator('.home').getByRole('button', { name: nome })).toBeInViewport({ ratio: 1 })
      const sobra = () => page.locator('.stage').evaluate((el) => el.scrollHeight - el.clientHeight)
      await expect.poll(sobra).toBeLessThanOrEqual(1)
    })
  }

  test('no Painel da Mesa, em tela baixa, o "Da última vez" continua com o texto', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 660 })
    await page.goto('/app/?exemplo=ostria')
    await irPara(page, 'Mesa')
    await expect(page.locator('.gm-hero .entry-excerpt')).toBeVisible()
  })

  test('"Ver tudo" guarda o resto: o que pede um olhar, o mundo, a estante e o ritmo; o voltar fecha a folha', async ({ page }) => {
    await page.goto('/app/?exemplo=ostria')
    await expect(page.getByRole('navigation', { name: 'O seu mundo' })).toHaveCount(0)
    await page.getByRole('button', { name: /^Ver tudo/ }).click()
    const folha = page.getByRole('dialog', { name: 'Tudo do universo' })
    for (const parte of ['Para quando der', 'Início do Mundo']) await expect(folha.getByRole('region', { name: parte })).toBeVisible()
    await expect(folha.getByRole('navigation', { name: 'O seu mundo' })).toBeVisible()
    await expect(folha.getByText('Seu ritmo', { exact: true })).toBeVisible()
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity))
    const { violations } = await new AxeBuilder({ page }).include('.home-all-sheet').analyze()
    expect(violations.map((v) => v.id)).toEqual([])
    await page.goBack()
    await expect(folha).toHaveCount(0)
    // Dela se vai a qualquer parte, e o voltar traz ao Início.
    await page.getByRole('button', { name: /^Ver tudo/ }).click()
    await folha.getByRole('button', { name: /\d+ fichas$/ }).click()
    await expect(folha).toHaveCount(0)
    await expect(page.locator('.home')).toHaveCount(0)
    await page.goBack()
    await expect(next(page)).toBeVisible()
    // Os atalhos têm nome à vista; capa e "Seus universos" ficam no ⋯.
    await expect(page.getByRole('button', { name: 'Anotar uma ideia' })).toContainText('Ideia')
    await page.getByRole('button', { name: 'Mais do universo' }).click()
    await expect(page.getByRole('button', { name: 'Seus universos' })).toBeVisible()
  })
})

test('um setor guardado que não existe mais (o "Mundos") não derruba o app', async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('semeado')) {
      localStorage.setItem('papirus:prefs', JSON.stringify({ sector: 'mundo', onboarded: true, menus: { escrita: ['rpg', 'wiki'] } }))
      sessionStorage.setItem('semeado', '1')
    }
  })
  await page.goto('/app/')
  await expect(page.getByText('O Papirus encontrou um erro.')).toHaveCount(0)
  await expect(page.getByRole('navigation', { name: 'Setores' }).getByRole('button', { name: 'Casa' })).toHaveAttribute('aria-current', 'page')
})

/* O Início no celular, olhado como usuário: o próximo passo logo na primeira tela e nada passando da borda. */
for (const [largura, altura] of [
  [390, 844],
  [360, 640],
] as const) {
  test(`Início no celular (${largura}×${altura}): o próximo passo está à vista e nada passa da borda`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: altura })
    await page.goto('/app/?exemplo')
    const continuar = next(page).getByRole('button', { name: 'Continuar escrevendo' })
    await expect(continuar).toBeVisible()
    // Sem rolar: "Escrever" fica acima da barra de baixo (uns 60 px).
    const caixa = (await continuar.boundingBox())!
    expect(caixa.y + caixa.height, 'Escrever na primeira tela').toBeLessThan(altura - 64)
    expect(caixa.height, 'área de toque do botão').toBeGreaterThanOrEqual(44)

    // Nada passa da borda: nem a página, nem os botões do alto.
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
    for (const nome of ['Anotar uma ideia', 'Buscar em tudo']) {
      const b = (await page.getByRole('button', { name: nome }).first().boundingBox())!
      expect(b.x + b.width, `${nome} dentro da tela`).toBeLessThanOrEqual(largura)
    }
  })
}

test('Início com vários livros: o próximo passo vem antes das capas, e as capas são menores', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/app/?exemplo')
  const proximo = await next(page).boundingBox()
  const capas = page.getByRole('region', { name: 'Em qual livro você vai trabalhar?' })
  await expect(capas).toBeAttached()
  const escolha = await capas.boundingBox()
  expect(proximo!.y).toBeLessThan(escolha!.y)
  // O botão de continuar escrevendo aparece sem rolar.
  await expect(next(page).getByRole('button', { name: 'Continuar escrevendo' })).toBeInViewport()
  const largura = await capas.locator('.book-cover-art').first().evaluate((e) => e.getBoundingClientRect().width)
  expect(largura).toBeLessThanOrEqual(80)
})

test('esta semana na história: a cena que ficou pronta aparece no Início e leva a ela', async ({ page }) => {
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Maré Baixa')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  // Sem nada para contar, não há cartão.
  await expect(page.locator('.home-first')).toBeVisible()
  const semana = page.getByRole('region', { name: 'Esta semana na história' })
  await expect(semana).toHaveCount(0)

  await next(page).getByRole('button', { name: 'Começar a escrever' }).click()
  await page.getByRole('textbox', { name: 'Texto da cena' }).click()
  await page.keyboard.type('Ela abriu a porta e o mar tinha ido embora.')
  await irPara(page, 'Início')
  await expect(semana.getByRole('button', { name: /1 cena nova/ })).toBeVisible()

  await semana.getByRole('button', { name: /1 cena nova/ }).click()
  await page.getByRole('button', { name: /^Detalhes/ }).first().click()
  await page.getByRole('combobox', { name: 'Estado' }).selectOption('pronta')
  await irPara(page, 'Início')
  await expect(semana.getByRole('listitem')).toHaveCount(1)
  await expect(semana).toContainText('Cena pronta:')
  // No celular, mora em "Ver tudo", e o Início continua sem rolar.
  await page.setViewportSize({ width: 360, height: 740 })
  await expect(semana).toHaveCount(0)
  await expect.poll(() => page.locator('.stage').evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1)
  await page.getByRole('button', { name: /^Ver tudo/ }).click()
  await expect(semana).toContainText('Cena pronta:')
})

test('semana só de mundo: o Início chama alguém para uma cena, e dá para esconder', async ({ page }) => {
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Maré Baixa')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  const criar = async (nomes: string[]) => {
    await irPara(page, 'Fichas')
    await page.getByRole('button', { name: 'Criar várias de uma vez' }).click()
    const varias = page.getByRole('dialog', { name: 'Criar várias fichas' })
    await varias.getByRole('textbox', { name: 'Um nome por linha' }).fill(nomes.join('\n'))
    await varias.getByRole('combobox', { name: 'Tipo' }).selectOption('personagem')
    await varias.getByRole('button', { name: `Criar ${nomes.length}` }).click()
    await expect(varias).toHaveCount(0)
    await irPara(page, 'Início')
  }
  const semana = page.getByRole('region', { name: 'Esta semana na história' })
  // No primeiro dia, quem chama para escrever são os Primeiros passos.
  await page.clock.setFixedTime(new Date(Date.now() - 2 * 86_400_000))
  await criar(['Kaya', 'Brenn'])
  await expect(semana).toHaveCount(0)
  await page.clock.setFixedTime(new Date())
  await criar(['Ilsa', 'Doran', 'Vael'])
  await expect(semana).toContainText('O mundo ganhou 5 fichas. Que tal pôr alguém numa cena?')
  await semana.getByRole('button', { name: 'Esconder até a semana que vem' }).click()
  await expect(semana).toHaveCount(0)
  await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes('puxar-cena')).forEach((k) => localStorage.removeItem(k)))
  await irPara(page, 'Fichas')
  await irPara(page, 'Início')
  await semana.getByRole('button', { name: /^Escrever uma cena com / }).click()
  await expect(page.getByRole('textbox', { name: 'Texto da cena' })).toBeVisible()
})
