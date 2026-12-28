import AxeBuilder from '@axe-core/playwright'
import { fakeRealtime } from './fakeRealtime.ts'
import { expect, test, type BrowserContext, type Page } from './fixtures.ts'
import { irPara } from './areas.ts'

const SERVER = 'https://papirus-teste.supabase.co'
/** As funções do supabase/codex.sql, em memória. */
async function fakeCodex(context: BrowserContext) {
  const store = new Map<string, { data: unknown; updated_at: string }>()
  await context.route(`${SERVER}/rest/v1/rpc/*`, async (route) => {
    const fn = route.request().url().split('/rpc/')[1].split('?')[0]
    const body = route.request().postDataJSON() as Record<string, string>
    const json = (data: unknown) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(data), headers: { 'access-control-allow-origin': '*' } })
    if (fn === 'codex_put') {
      const updated_at = new Date().toISOString()
      store.set(body.codex_id, { data: body.codex_data, updated_at })
      return json(updated_at)
    }
    const row = store.get(body.codex_id)
    return json(fn === 'codex_get' && row ? [row] : [])
  })
  await context.route(`${SERVER}/realtime/v1/api/**`, (route) => route.abort())
}

/** Ostria com o servidor configurado e uma sessão ao vivo; devolve o link do grupo. */
async function mesaAoVivo(page: Page, baseURL: string, exemplo = 'exemplo=ostria') {
  await page.goto(`/app/?${exemplo}`)
  await irPara(page, 'Ajustes e dados')
  await page.getByRole('navigation', { name: 'Categorias dos ajustes' }).getByText('Avançado').click()
  await page.getByRole('navigation', { name: 'Categorias dos ajustes' }).getByRole('button', { name: 'Servidor próprio' }).click()
  await page.getByRole('textbox', { name: 'Endereço do projeto' }).fill(SERVER)
  await page.getByRole('textbox', { name: 'Chave pública (anon key)' }).fill('eyJ.chave-de-teste')
  await page.getByRole('textbox', { name: 'Endereço público do Papirus' }).fill(baseURL + '/')
  await irPara(page, 'Mesa')
  await page.getByRole('button', { name: 'Começar agora' }).click()
  await page.getByRole('button', { name: 'Começar a jogar' }).click()
  await page.locator('.sm-bar').getByRole('button', { name: 'Convidar jogadores' }).click()
  await page.getByRole('dialog', { name: 'Convidar jogadores' }).getByRole('button', { name: 'Criar o link do grupo' }).click()
  const link = await page.getByRole('textbox', { name: 'Link para os jogadores' }).inputValue()
  await page.keyboard.press('Escape')
  return link
}

const semRolagemDeLado = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)

test('o celular do jogador a 360 px: a ficha, o Codex, os avisos do mestre e voltar depois que o celular dormiu', async ({ page, context, baseURL }) => {
  test.setTimeout(150_000)
  await fakeCodex(context)
  const realtime = await fakeRealtime(context, SERVER)
  const link = await mesaAoVivo(page, baseURL!)

  const taren = await context.newPage()
  await taren.setViewportSize({ width: 360, height: 740 })
  await taren.goto(link)
  await taren.getByRole('region', { name: 'Qual é o seu personagem?' }).getByRole('button', { name: 'Taren' }).click()
  const estado = taren.locator('.player-live')
  await expect(estado).toHaveText(/ao vivo/)
  expect(await semRolagemDeLado(taren)).toBe(true)

  // A barra de baixo: três partes, cada uma um alvo de toque inteiro (≥ 44 px).
  const partes = taren.getByRole('navigation').last()
  for (const nome of ['Eu', 'Palco', 'O grupo sabe']) {
    const b = (await partes.getByRole('button', { name: nome }).boundingBox())!
    expect(b.height, nome).toBeGreaterThanOrEqual(44)
    expect(b.width, nome).toBeGreaterThanOrEqual(44)
  }

  // A ficha ("Eu"): cabe na tela e o botão de rolar fica à mão.
  await partes.getByRole('button', { name: 'Eu' }).click()
  await expect(taren.getByRole('button', { name: 'Rolar como Taren' })).toBeVisible()
  expect(await semRolagemDeLado(taren)).toBe(true)
  const rolar = (await taren.getByRole('button', { name: 'Rolar como Taren' }).boundingBox())!
  expect(rolar.height).toBeGreaterThanOrEqual(44)
  expect(rolar.y + rolar.height).toBeLessThanOrEqual(740)

  // O Codex: rola até o fim, sem rolagem de lado, e cada parte abre.
  await partes.getByRole('button', { name: 'O grupo sabe' }).click()
  await taren.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
  expect(await semRolagemDeLado(taren)).toBe(true)

  // Um aviso do mestre chega na hora, na tela inteira (ou toque para fechar).
  await page.getByRole('button', { name: 'Anunciar', exact: true }).click()
  const anunciar = page.getByRole('dialog', { name: 'Anunciar para o grupo' })
  await anunciar.getByRole('button', { name: 'Um inimigo aparece!' }).click()
  await anunciar.getByRole('button', { name: 'Anunciar', exact: true }).click()
  const aviso = taren.getByRole('alert').filter({ hasText: 'Um inimigo aparece!' })
  await expect(aviso).toBeVisible()
  const ab = (await aviso.boundingBox())!
  expect(ab.x).toBeGreaterThanOrEqual(0)
  expect(ab.x + ab.width).toBeLessThanOrEqual(360)
  await aviso.click()
  await expect(aviso).toHaveCount(0)

  // O celular dorme: a conexão cai e o aparelho fica sem rede. O jogador vê "Reconectando…" (e não um erro).
  realtime.refuse(true)
  realtime.drop()
  await expect(estado).toHaveText(/Reconectando…/, { timeout: 30_000 })
  await expect(estado).not.toHaveText(/ao vivo/)

  // Enquanto dorme, o mestre anuncia outra coisa: não chega pelo canal.
  await page.getByRole('button', { name: 'Anunciar', exact: true }).click()
  await anunciar.getByRole('button', { name: 'Uma sombra passa pela janela.' }).click()
  await anunciar.getByRole('button', { name: 'Anunciar', exact: true }).click()
  await expect(anunciar).toHaveCount(0)

  // O celular acorda (a rede volta): reconecta sozinho, volta a "ao vivo" e o aviso que perdeu aparece.
  realtime.refuse(false)
  await taren.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(estado).toHaveText(/ao vivo/, { timeout: 30_000 })
  // (Um aviso de mistério abre como "status"; o de perigo, como "alert". O recado fica também na parte de cima do Codex.)
  await expect(taren.locator('.player-notice')).toContainText('Uma sombra passa pela janela.', { timeout: 30_000 })
  await expect(taren.getByRole('status').filter({ hasText: 'Uma sombra passa pela janela.' }).first()).toBeVisible()
  expect(await semRolagemDeLado(taren)).toBe(true)

  // E depois de acordar, o canal serve de novo: o mestre anuncia e chega na hora.
  await taren.getByRole('status').filter({ hasText: 'Uma sombra passa pela janela.' }).first().click()
  await page.getByRole('button', { name: 'Anunciar', exact: true }).click()
  await anunciar.getByRole('button', { name: 'Emboscada!' }).click()
  await anunciar.getByRole('button', { name: 'Anunciar', exact: true }).click()
  await expect(taren.getByRole('alert').filter({ hasText: 'Emboscada!' })).toBeVisible({ timeout: 15_000 })
})

test('sem internet, o celular do jogador diz "sem internet" e volta sozinho quando a rede volta', async ({ page, context, baseURL }) => {
  test.setTimeout(120_000)
  await fakeCodex(context)
  const realtime = await fakeRealtime(context, SERVER)
  const link = await mesaAoVivo(page, baseURL!)
  const taren = await context.newPage()
  await taren.setViewportSize({ width: 360, height: 740 })
  await taren.goto(link)
  await taren.getByRole('region', { name: 'Qual é o seu personagem?' }).getByRole('button', { name: 'Taren' }).click()
  const estado = taren.locator('.player-live')
  await expect(estado).toHaveText(/ao vivo/)

  // A rede se vai: o aparelho avisa (offline), o canal cai. Fica "sem internet", e não "Reconectando…" à toa.
  const rede = (on: boolean) =>
    taren.evaluate((online) => {
      Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => online })
      dispatchEvent(new Event(online ? 'online' : 'offline'))
    }, on)
  realtime.refuse(true)
  realtime.drop()
  await rede(false)
  await expect(estado).toHaveText(/sem internet/, { timeout: 30_000 })
  expect(await taren.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)

  // A rede volta: o aparelho reconecta sozinho, sem o jogador recarregar a página.
  realtime.refuse(false)
  await rede(true)
  await expect(estado).toHaveText(/ao vivo/, { timeout: 30_000 })
})

test('o mestre mostra, a sessão termina, e a estrela do jogador chega na estrada do grupo', async ({ page, context, baseURL }) => {
  test.setTimeout(120_000)
  await fakeCodex(context)
  await fakeRealtime(context, SERVER)
  const link = await mesaAoVivo(page, baseURL!)
  const taren = await context.newPage()
  await taren.emulateMedia({ reducedMotion: 'reduce' })
  await taren.setViewportSize({ width: 360, height: 740 })
  await taren.goto(link)
  await taren.getByRole('region', { name: 'Qual é o seu personagem?' }).getByRole('button', { name: 'Taren' }).click()
  await taren.getByRole('navigation', { name: 'Partes da mesa' }).getByRole('button', { name: 'Palco' }).click()

  // O mestre revela uma ficha (só o nome): o Palco mostra só isso, sem o resumo.
  await page.locator('.sm-bar').getByRole('button', { name: /^Mais/ }).click()
  await page.getByRole('button', { name: 'Sair do modo sessão' }).click()
  await page.getByRole('tab', { name: 'Sessões' }).click()
  await page.locator('.road-step.is-em-andamento').click()
  await page.getByRole('combobox', { name: 'Revelar ficha' }).fill('Ilsa')
  await page.getByRole('option', { name: /Ilsa/ }).first().click()
  await page.locator('.session-reveal').getByRole('button', { name: 'Revelar', exact: true }).first().click()
  const mostrou = taren.getByRole('region', { name: /O mestre mostrou: .*Ilsa/ })
  await expect(mostrou).toContainText('Agora o grupo sabe', { timeout: 30_000 })
  await taren.locator('.player-moment').first().click({ timeout: 3000 }).catch(() => undefined)

  // Encerrou: o celular pergunta. A resposta vai para o mestre, e o celular sabe que chegou.
  await page.locator('.session-head').getByRole('button', { name: 'Encerrar sessão' }).click()
  const fim = page.getByRole('dialog', { name: 'Fim da sessão' })
  const pergunta = taren.getByRole('form', { name: 'Estrelas e desejos' })
  await expect(pergunta).toBeVisible({ timeout: 30_000 })
  await taren.locator('.player-moment').first().click({ timeout: 3000 }).catch(() => undefined)
  expect(await semRolagemDeLado(taren)).toBe(true)
  await pergunta.getByRole('textbox', { name: 'Do que você gostou hoje?' }).fill('a janela da Torre')
  await pergunta.getByRole('textbox', { name: 'O que quer ver na próxima?' }).fill('falar com Ilsa')
  await pergunta.getByRole('button', { name: 'Mandar para o mestre' }).click()
  await expect(taren.getByText('O mestre recebeu a sua estrela e o seu desejo.')).toBeVisible({ timeout: 20_000 })
  await expect(fim.locator('.stars-list')).toContainText('a janela da Torre · Taren')
  // Recarregar não pergunta de novo.
  await taren.reload()
  await expect(taren.getByText('O mestre recebeu a sua estrela e o seu desejo.')).toBeVisible()

  // Quem não tem celular: o mestre anota.
  await fim.getByRole('textbox', { name: 'Uma estrela' }).fill('os lobos')
  await fim.getByRole('button', { name: 'Anotar' }).click()
  await expect(fim.locator('.stars-list li')).toHaveCount(3)
  await fim.getByRole('button', { name: 'Fechar', exact: true }).click()

  // A estrada: a parada da sessão, a estrela da noite e os desejos.
  await page.setViewportSize({ width: 360, height: 740 })
  await page.getByRole('button', { name: 'A estrada', exact: true }).click()
  const estrada = page.getByRole('list', { name: 'Sessões' })
  await expect(estrada.locator('.road-step.is-last')).toContainText('“a janela da Torre”')
  await expect(page.getByRole('region', { name: 'Desejos para a próxima' })).toContainText('falar com Ilsa')
  expect(await semRolagemDeLado(page)).toBe(true)
  for (const scheme of ['light', 'dark'] as const) {
    for (const quem of [page, taren]) {
      await quem.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
      await quem.waitForTimeout(200)
      const { violations } = await new AxeBuilder({ page: quem }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
      expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([])
    }
  }

  // Os desejos voltam na hora de preparar a próxima.
  await page.getByRole('button', { name: 'Nova sessão' }).click()
  await page.getByRole('tab', { name: 'Painel', exact: true }).click()
  await page.getByRole('button', { name: /Preparar em 15 minutos/ }).click()
  await expect(page.getByRole('dialog', { name: 'Preparar em 15 minutos' })).toContainText('falar com Ilsa')
  await page.getByRole('button', { name: 'Pronto para jogar' }).click()
  // "Abrir sessão", no Painel, abre a sessão, e não a estrada; uma data pela metade não derruba a tela.
  await page.getByRole('button', { name: 'Abrir sessão' }).click()
  await expect(page.getByRole('textbox', { name: 'Título da sessão' })).toHaveValue(/Sessão 3/)
})

test('o mestre mostrou, com retrato: a imagem viaja dentro do Codex e aparece no Palco', async ({ page, context, baseURL }) => {
  test.setTimeout(90_000)
  await fakeCodex(context)
  await fakeRealtime(context, SERVER)
  const link = await mesaAoVivo(page, baseURL!, 'exemplo')
  const tila = await context.newPage()
  await tila.setViewportSize({ width: 360, height: 740 })
  await tila.goto(link)
  await tila.getByRole('region', { name: 'Qual é o seu personagem?' }).getByRole('button', { name: /Tila/ }).click()
  await tila.getByRole('navigation', { name: 'Partes da mesa' }).getByRole('button', { name: 'Palco' }).click()
  await page.locator('.sm-bar').getByRole('button', { name: /^Mais/ }).click()
  await page.getByRole('button', { name: 'Sair do modo sessão' }).click()
  await page.getByRole('tab', { name: 'Sessões' }).click()
  await page.locator('.road-step.is-em-andamento').click()
  await page.getByRole('combobox', { name: 'Revelar ficha' }).fill('Dorothy')
  await page.getByRole('option', { name: /Dorothy/ }).first().click()
  await page.locator('.session-reveal').getByRole('combobox', { name: 'Quanto revelar' }).selectOption('resumo')
  await page.locator('.session-reveal').getByRole('button', { name: 'Revelar', exact: true }).first().click()
  const imagem = tila.getByRole('region', { name: /O mestre mostrou: Dorothy/ }).locator('img')
  await expect(imagem).toHaveAttribute('src', /^data:image/, { timeout: 30_000 })
  expect(await imagem.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(100)
})

test('a carta vira no celular dos dois, desfazer tira, e o celular parado escurece até ter o que mostrar', async ({ page, context, baseURL }) => {
  test.setTimeout(120_000)
  await fakeCodex(context)
  await fakeRealtime(context, SERVER)
  const link = await mesaAoVivo(page, baseURL!)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const taren = await context.newPage()
  await taren.clock.install()
  await taren.emulateMedia({ reducedMotion: 'reduce' })
  await taren.setViewportSize({ width: 360, height: 740 })
  await taren.goto(link)
  await taren.getByRole('region', { name: 'Qual é o seu personagem?' }).getByRole('button', { name: 'Taren' }).click()
  await taren.getByRole('navigation', { name: 'Partes da mesa' }).getByRole('button', { name: 'Palco' }).click()

  // Parado, escurece; um toque traz de volta.
  const quieto = taren.getByRole('region', { name: 'Celular quieto' })
  await taren.clock.fastForward(95_000)
  await expect(quieto).toContainText('Acende na sua vez')
  // O toque que acende não aperta o botão que estava escondido embaixo.
  const rolar = (await taren.getByRole('button', { name: 'Rolar como Taren' }).boundingBox())!
  await taren.mouse.click(rolar.x + rolar.width / 2, rolar.y + rolar.height / 2)
  await expect(quieto).toHaveCount(0)
  await expect(taren.getByRole('dialog')).toHaveCount(0)
  await taren.clock.fastForward(95_000)
  await expect(quieto).toBeVisible()

  // O mestre vira a carta da frente: ela acende o celular do jogador.
  await page.getByRole('navigation', { name: 'Partes da sessão' }).getByRole('button', { name: 'Revelar' }).click()
  const cartas = page.getByRole('region', { name: 'Cartas' })
  const quem = await cartas.locator('.is-frente strong').innerText()
  await cartas.locator('.is-frente').click()
  const carta = taren.locator('.player-moment.is-carta')
  await expect(carta).toContainText('O grupo descobriu', { timeout: 30_000 })
  await expect(carta).toContainText(quem)
  await expect(quieto).toHaveCount(0)
  for (const quem of [page, taren]) {
    const { violations } = await new AxeBuilder({ page: quem }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([])
    expect(await semRolagemDeLado(quem)).toBe(true)
  }
  // Desfez: a carta sai da tela do jogador.
  await cartas.getByRole('button', { name: 'Desfazer' }).click()
  await expect(carta).toHaveCount(0, { timeout: 30_000 })
  await cartas.locator('.is-frente').click()
  await expect(carta).toContainText(quem, { timeout: 30_000 })
  await cartas.getByRole('button', { name: 'Voltar à cena' }).click()
  // Saiu da carta: o Desfazer ainda fica um pouco.
  await expect(page.getByText(`O grupo agora sabe o resumo de ${quem}`).first()).toBeVisible()

  // O fim da noite, nos dois.
  await page.locator('.sm-bar').getByRole('button', { name: /^Mais/ }).click()
  await page.getByRole('button', { name: 'Encerrar sessão' }).click()
  await page.getByRole('group', { name: 'Encerrar a sessão?' }).getByRole('button', { name: 'Encerrar' }).click()
  const fim = page.getByRole('dialog', { name: /Fim da sessão/ })
  await expect(fim.getByRole('heading', { name: 'Até a próxima.' })).toBeVisible()
  await expect(fim.locator('.noite-numeros')).toContainText('descoberta')
  const pergunta = taren.getByRole('form', { name: 'Estrelas e desejos' })
  await expect(pergunta).toContainText('de jogo', { timeout: 30_000 })
  await taren.locator('.player-moment').first().click({ timeout: 3000 }).catch(() => undefined)
  await pergunta.getByRole('textbox', { name: 'Do que você gostou hoje?' }).fill('a janela da Torre')
  await pergunta.getByRole('button', { name: 'Mandar para o mestre' }).click()
  await expect(taren.getByRole('region', { name: 'O fim da sessão' })).toContainText('“a janela da Torre”')
  await expect(fim.locator('.noite-momento')).toContainText('a janela da Torre', { timeout: 20_000 })
  expect(await semRolagemDeLado(page)).toBe(true)
})
