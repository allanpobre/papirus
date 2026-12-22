import { expect, test, type Page } from './fixtures.ts'
import type { Browser } from '@playwright/test'
import { createFakeSupabase, PASSWORD, PEOPLE, SERVER } from './fakeSupabase.ts'
import { irPara } from './areas.ts'

const words = (n: number) => Array.from({ length: n }, (_, i) => `palavra${i}`).join(' ')

test('treino de escrita: sprint com tempo e mínimo, resultado, histórico e refazer', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-10T12:00:00') }) // ao meio-dia: perto da meia-noite, o relógio adiantado viraria o dia
  await page.goto('/app/')
  const card = page.getByRole('region', { name: 'Treino de hoje' })
  await card.getByRole('button', { name: 'Começar o treino' }).click()
  const treino = page.getByRole('dialog', { name: 'Treino de escrita' })
  await treino.getByRole('button', { name: /^Aquecimento/ }).click()
  await treino.getByRole('button', { name: /^Começar · 5 min · 100 palavras/ }).click()

  const area = treino.getByRole('textbox', { name: 'Texto do treino' })
  await area.fill(words(60))
  await expect(treino.getByText(/60\s+de 100 palavras/)).toBeVisible()
  await page.clock.runFor(60_000)
  await expect(treino.getByRole('timer')).toHaveText('4:00')
  await area.fill(words(120))
  await expect(treino.getByText('mínimo batido!', { exact: false })).toBeVisible()
  // Acabou o tempo: termina sozinho e mostra o resultado.
  await page.clock.runFor(4 * 60_000 + 500)
  await page.clock.resume()
  await expect(treino.getByText('Mínimo batido!')).toBeVisible()
  await expect(treino.getByRole('definition').first()).toHaveText('120')

  // Fica nos treinos, com o texto, e dá para refazer o mesmo desafio.
  await treino.getByRole('button', { name: 'Ver seus treinos' }).click()
  const historico = page.getByRole('dialog', { name: 'Seus treinos' })
  await expect(historico.getByRole('list', { name: 'Treinos feitos' }).getByRole('listitem')).toHaveCount(1)
  await expect(historico).toContainText('Só neste aparelho')
  await historico.getByRole('list', { name: 'Treinos feitos' }).getByRole('button').click()
  await expect(page.getByRole('dialog', { name: 'Treino' })).toContainText('palavra119')
  await page.getByRole('button', { name: 'Refazer este desafio' }).click()
  await expect(treino.getByText(/Seu recorde neste desafio: 120 palavras em 5 min/)).toBeVisible()

  // Em caracteres, com o meu mínimo; terminar antes do tempo também vale.
  await treino.getByRole('radio', { name: 'Caracteres' }).click()
  await treino.getByText('Do meu jeito').click()
  await treino.getByRole('textbox', { name: 'Mínimo de caracteres' }).fill('50')
  await treino.getByRole('button', { name: /^Começar/ }).click()
  await treino.getByRole('textbox', { name: 'Texto do treino' }).fill('Curto demais.')
  await treino.getByRole('button', { name: 'Terminar' }).click()
  await expect(treino.getByText('Faltaram 37 caracteres')).toBeVisible()
  await treino.getByRole('button', { name: 'Ver seus treinos' }).click()
  await expect(page.getByRole('dialog', { name: 'Seus treinos' }).getByRole('list', { name: 'Treinos feitos' }).getByRole('listitem')).toHaveCount(2)
  await page.getByRole('dialog', { name: 'Seus treinos' }).getByRole('button', { name: 'Fechar' }).click()

  // O cartão de hoje conta o feito, e o treino continua depois de recarregar.
  await expect(card).toContainText('Feito hoje: 120 palavras em 5 min')
  await page.reload()
  await expect(page.getByRole('region', { name: 'Treino de hoje' })).toContainText('Feito hoje')
})

test('treino em andamento sobrevive ao app fechar, e no universo (pela Oficina) o texto vira cena', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  // Dentro do universo, o treino do dia mora na Oficina (o Início é do universo).
  const oficina = async () => irPara(page, /^Oficina/)
  await oficina()
  await page.getByRole('region', { name: 'Treino de hoje' }).getByRole('button', { name: 'Começar o treino' }).click()
  const treino = page.getByRole('dialog', { name: 'Treino de escrita' })
  await treino.getByRole('button', { name: /^Começar/ }).click()
  await treino.getByRole('textbox', { name: 'Texto do treino' }).fill('Primeira linha do treino.\nSegunda linha.')
  await page.reload()
  // Espera a área de trabalho voltar (ela reabre onde estava) antes de decidir se precisa abrir a Oficina de novo.
  await expect(page.getByRole('navigation', { name: 'Áreas' })).toBeVisible()
  await page.waitForTimeout(600)
  if (!(await page.getByRole('region', { name: 'Treino de hoje' }).count())) await oficina()
  await page.getByRole('region', { name: 'Treino de hoje' }).getByRole('button', { name: 'Continuar o treino' }).click()
  await expect(treino.getByRole('textbox', { name: 'Texto do treino' })).toHaveValue('Primeira linha do treino.\nSegunda linha.')
  await expect(treino.getByText('Relógio parado.', { exact: false })).toBeVisible()
  await treino.getByRole('button', { name: 'Terminar' }).click()
  await treino.getByRole('button', { name: 'Guardar como cena' }).click()
  await expect(treino.getByRole('button', { name: 'Virou uma cena' })).toBeDisabled()
  await page.keyboard.press('Escape')
  const fechar = page.getByRole('button', { name: 'Fechar a Oficina' })
  if (await fechar.count()) await fechar.click()
  await irPara(page, /^Escrever/)
  await expect(page.getByText(/^Treino: /).first()).toBeVisible()
})

async function device(browser: Browser, fake: ReturnType<typeof createFakeSupabase>): Promise<Page> {
  const context = await browser.newContext()
  await context.addInitScript(() => localStorage.setItem('papirus:prefs', JSON.stringify({ tourDone: true, perfil: 'nenhum' })))
  await fake.attach(context)
  return context.newPage()
}

async function signIn(page: Page, email: string) {
  await page.getByRole('button', { name: 'Entrar', exact: true }).first().click()
  const dialog = page.getByRole('dialog', { name: 'Entrar no Papirus' })
  await dialog.getByRole('textbox', { name: 'Endereço do projeto' }).fill(SERVER)
  await dialog.getByRole('textbox', { name: 'Chave pública (anon key)' }).fill('eyJ.chave-de-teste')
  await dialog.getByRole('button', { name: 'Pronto' }).click()
  await dialog.getByRole('textbox', { name: 'E-mail' }).fill(email)
  await dialog.getByLabel('Senha').fill(PASSWORD)
  await dialog.getByRole('button', { name: 'Entrar', exact: true }).click()
  const mine = page.getByRole('dialog', { name: 'Sua conta' })
  await expect(mine).toContainText(email)
  await mine.getByRole('button', { name: 'Fechar' }).click()
}

test('treinos vão para a nuvem e aparecem no outro aparelho; apagar some dos dois', async ({ browser }) => {
  const fake = createFakeSupabase()
  const a = await device(browser, fake)
  await a.goto('/app/')
  await signIn(a, PEOPLE.ana.email)
  await a.getByRole('region', { name: 'Treino de hoje' }).getByRole('button', { name: 'Começar o treino' }).click()
  const treino = a.getByRole('dialog', { name: 'Treino de escrita' })
  await treino.getByRole('button', { name: /^Começar/ }).click()
  await treino.getByRole('textbox', { name: 'Texto do treino' }).fill(words(40))
  await treino.getByRole('button', { name: 'Terminar' }).click()
  await expect.poll(() => fake.tables.papirus_treinos.length).toBe(1)
  expect(fake.tables.papirus_treinos[0]).toMatchObject({ user_id: PEOPLE.ana.id, words: 40, unit: 'palavras' })

  const b = await device(browser, fake)
  await b.goto('/app/')
  await signIn(b, PEOPLE.ana.email)
  await b.getByRole('region', { name: 'Treino de hoje' }).getByRole('button', { name: /Seus treinos/ }).click()
  const hist = b.getByRole('dialog', { name: 'Seus treinos' })
  await expect(hist.getByRole('list', { name: 'Treinos feitos' }).getByRole('listitem')).toHaveCount(1)
  await expect(hist).toContainText('Guardados na sua conta.')
  await hist.getByRole('list', { name: 'Treinos feitos' }).getByRole('button').click()
  await b.getByRole('button', { name: 'Apagar' }).click()
  await b.getByRole('button', { name: 'Apagar', exact: true }).last().click()
  await expect.poll(() => fake.tables.papirus_treinos.length).toBe(0)

  // Outra pessoa não vê os treinos de ninguém.
  const c = await device(browser, fake)
  await c.goto('/app/')
  await signIn(c, PEOPLE.bia.email)
  await c.getByRole('region', { name: 'Treino de hoje' }).getByRole('button', { name: /Seus treinos/ }).click()
  await expect(c.getByRole('dialog', { name: 'Seus treinos' })).toContainText('Nenhum treino ainda')
})

test('placar dos treinos: amigos e todo mundo, e cada um escolhe quem vê os pontos', async ({ browser }) => {
  const fake = createFakeSupabase()
  const d = new Date()
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  fake.tables.papirus_profiles.push(
    { user_id: PEOPLE.ana.id, handle: 'ana', name: 'Ana', bio: '', avatar: null, placar: 'amigos' },
    { user_id: PEOPLE.bia.id, handle: 'bia', name: 'Bia', bio: '', avatar: null, placar: 'amigos' },
    { user_id: PEOPLE.caio.id, handle: 'caio', name: 'Caio', bio: '', avatar: null, placar: 'todos' },
  )
  fake.tables.papirus_friendships.push({ requester: PEOPLE.ana.id, addressee: PEOPLE.bia.id, status: 'aceita' })
  const row = (user: string, minutes: number) => ({ user_id: user, id: crypto.randomUUID(), day: today, prompt: 'P', daily: true, minutes, target: 10, unit: 'palavras', words: 300, chars: 1500, seconds: minutes * 60, done: true, text: '', at: new Date().toISOString(), ranked: true })
  fake.tables.papirus_treinos.push(row(PEOPLE.bia.id, 30), row(PEOPLE.caio.id, 15))

  const a = await device(browser, fake)
  await a.clock.install({ time: new Date(new Date().setHours(12, 0, 0, 0)) }) // ao meio-dia de hoje, pela mesma razão
  await a.goto('/app/')
  await signIn(a, PEOPLE.ana.email)
  const card = a.getByRole('region', { name: 'Treino de hoje' })
  await card.getByRole('button', { name: 'Começar o treino' }).click()
  const treino = a.getByRole('dialog', { name: 'Treino de escrita' })
  await treino.getByRole('button', { name: /^Aquecimento/ }).click()
  await treino.getByRole('button', { name: /^Começar/ }).click()
  await treino.getByRole('textbox', { name: 'Texto do treino' }).fill(words(120))
  await a.clock.runFor(120_000)
  await a.clock.resume()
  await treino.getByRole('button', { name: 'Terminar' }).click()
  await expect(treino.getByText('Mínimo batido!')).toBeVisible()
  await expect.poll(() => fake.tables.papirus_treinos.filter((t) => t.user_id === PEOPLE.ana.id).length).toBe(1)
  await treino.getByRole('button', { name: 'Fechar o treino' }).click()

  await card.getByRole('button', { name: 'Placar' }).click()
  const placar = a.getByRole('dialog', { name: 'Placar dos treinos' })
  const linhas = placar.getByRole('list', { name: 'Placar' }).getByRole('listitem')
  // Entre amigos: a Bia (30) e você (5). O Caio não é amigo.
  await expect(linhas).toHaveCount(2)
  await expect(linhas.first()).toContainText('Bia')
  await expect(linhas.nth(1)).toContainText('Você')
  await expect(linhas.nth(1)).toContainText('5')
  // Todo mundo: o Caio aparece (escolheu "todo mundo"); a Bia não; a sua linha só você vê.
  await placar.getByRole('radio', { name: 'Todo mundo' }).first().click()
  await expect(linhas).toHaveCount(2)
  await expect(linhas.first()).toContainText('Caio')
  await expect(placar.getByText('Só você vê a sua linha aqui.', { exact: false })).toBeVisible()
  await placar.getByRole('radiogroup', { name: 'Quem vê os seus pontos' }).getByRole('radio', { name: 'Todo mundo' }).click()
  await expect(placar.getByText('Só você vê a sua linha aqui.', { exact: false })).toHaveCount(0)
  await expect.poll(() => fake.tables.papirus_profiles.find((p) => p.user_id === PEOPLE.ana.id)?.placar).toBe('todos')
})

/*
 * No celular (360 px, toque). O teclado é de mentira: no Android e no iPhone a janela não encolhe,
 * só a área visível (visualViewport), e tudo que fica no pé da tela vai para baixo do teclado.
 */
test.describe('no celular', () => {
  test.use({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true })

  const TECLADO = 280

  async function tecladoDeMentira(page: Page) {
    await page.addInitScript((kb) => {
      const ouvintes = new Set<() => void>()
      let aberto = false
      const falso = {
        get height() {
          return aberto ? innerHeight - kb : innerHeight
        },
        width: innerWidth,
        offsetTop: 0,
        offsetLeft: 0,
        scale: 1,
        addEventListener: (_: string, f: () => void) => ouvintes.add(f),
        removeEventListener: (_: string, f: () => void) => ouvintes.delete(f),
      }
      Object.defineProperty(window, 'visualViewport', { configurable: true, get: () => falso })
      ;(window as unknown as { __teclado: (a: boolean) => void }).__teclado = (a) => {
        aberto = a
        ouvintes.forEach((f) => f())
      }
    }, TECLADO)
  }
  const teclado = (page: Page, aberto: boolean) => page.evaluate((a) => (window as unknown as { __teclado: (a: boolean) => void }).__teclado(a), aberto)
  const semRolagemLateral = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

  /** Esconde ou mostra o app, como ao trocar de aplicativo no celular. */
  const trocarDeApp = (page: Page, escondido: boolean) =>
    page.evaluate((h) => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') })
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => h })
      document.dispatchEvent(new Event('visibilitychange'))
    }, escondido)

  /** Os botões do treino com menos de 44 px de altura (os que o dedo precisa acertar). */
  const pequenos = (page: Page) =>
    page.evaluate(() =>
      [...document.querySelectorAll('.treino-page button, .treino-page summary')]
        .filter((e) => !e.closest('.treino-prompt-mini'))
        .map((e) => ({ nome: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30), h: Math.round(e.getBoundingClientRect().height) }))
        .filter((b) => b.h < 44),
    )

  const abrirTreino = async (page: Page) => {
    await page.getByRole('region', { name: 'Treino de hoje' }).getByRole('button', { name: 'Começar o treino' }).click()
    return page.getByRole('dialog', { name: 'Treino de escrita' })
  }

  test('escrever com o teclado aberto: a contagem e o fim do texto ficam acima do teclado', async ({ page }) => {
    await tecladoDeMentira(page)
    await page.goto('/app/')
    const treino = await abrirTreino(page)
    // Escolher o treino cabe na tela sem escorregar para os lados, e o que se toca tem pelo menos 44 px.
    expect(await semRolagemLateral(page)).toBe(true)
    expect(await pequenos(page)).toEqual([])
    await treino.getByRole('button', { name: /^Começar/ }).click()
    expect(await pequenos(page)).toEqual([])
    const area = treino.getByRole('textbox', { name: 'Texto do treino' })
    await area.click()
    await area.fill(words(30))
    await teclado(page, true)
    const lugares = () =>
      page.evaluate(() => {
        const base = (s: string) => Math.round(document.querySelector(s)!.getBoundingClientRect().bottom)
        return { visivel: Math.round(window.visualViewport!.height), contagem: base('.treino-count'), texto: base('.treino-area'), pagina: base('.treino-page'), terminar: Math.round(document.querySelector('.treino-top .btn-primary')!.getBoundingClientRect().bottom) }
      })
    const aberto = await lugares()
    expect(aberto.visivel).toBe(640 - TECLADO)
    expect(aberto.contagem, 'a contagem fica acima do teclado').toBeLessThanOrEqual(aberto.visivel)
    expect(aberto.texto).toBeLessThan(aberto.contagem)
    expect(aberto.terminar).toBeLessThan(aberto.visivel)
    await expect(treino.getByText(/30\s+de \d+ palavras/)).toBeVisible()
    // O texto ainda tem um bom pedaço da tela para escrever.
    expect(await area.evaluate((e) => e.getBoundingClientRect().height)).toBeGreaterThan(120)
    // Fechou o teclado: a página volta a ocupar a tela toda.
    await teclado(page, false)
    await expect.poll(async () => (await lugares()).pagina).toBe(640)
  })

  test('trocar de app no meio: o relógio para, o texto fica, e continuar é só voltar a escrever', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-10T12:00:00') }) // ao meio-dia: perto da meia-noite, o relógio adiantado viraria o dia
    await page.goto('/app/')
    const treino = await abrirTreino(page)
    await treino.getByRole('button', { name: /^Aquecimento/ }).click()
    await treino.getByRole('button', { name: /^Começar · 5 min/ }).click()
    const area = treino.getByRole('textbox', { name: 'Texto do treino' })
    await area.fill('Começo do texto, ainda sem pressa')
    await page.clock.runFor(30_000)
    await expect(treino.getByRole('timer')).toHaveText('4:30')

    // Foi olhar outra coisa por dez minutos (mais do que o treino inteiro).
    await trocarDeApp(page, true)
    await page.clock.runFor(10 * 60_000)
    await trocarDeApp(page, false)
    await expect(treino.getByRole('timer')).toHaveText('4:30')
    await expect(treino.getByText('Você saiu do app', { exact: false })).toBeVisible()
    // Não terminou sozinho, e o texto está lá.
    await expect(treino.getByRole('textbox', { name: 'Texto do treino' })).toHaveValue('Começo do texto, ainda sem pressa')
    await expect(treino.getByRole('button', { name: 'Terminar' })).toBeVisible()

    // Escrever de novo faz o relógio voltar a andar.
    await area.press('End')
    await area.pressSequentially(' e segue.')
    await expect(treino.getByText('Você saiu do app', { exact: false })).toHaveCount(0)
    await page.clock.runFor(10_000)
    await expect(treino.getByRole('timer')).toHaveText('4:20')
  })

  test('o app fechado pelo sistema ou o "voltar" do aparelho no meio do treino não perdem o texto', async ({ page }) => {
    await page.goto('/app/')
    const treino = await abrirTreino(page)
    await treino.getByRole('button', { name: /^Começar/ }).click()
    await treino.getByRole('textbox', { name: 'Texto do treino' }).fill('Um texto que não pode se perder.')
    // "Voltar" do Android: fecha a tela do treino, mas o rascunho fica guardado.
    await page.goBack()
    await expect(treino).toHaveCount(0)
    await page.getByRole('region', { name: 'Treino de hoje' }).getByRole('button', { name: 'Continuar o treino' }).click()
    await expect(treino.getByRole('textbox', { name: 'Texto do treino' })).toHaveValue('Um texto que não pode se perder.')
    await expect(treino.getByText('Relógio parado.', { exact: false })).toBeVisible()
    // Sistema matou o app: abre de novo e o treino continua.
    await page.reload()
    await page.getByRole('region', { name: 'Treino de hoje' }).getByRole('button', { name: 'Continuar o treino' }).click()
    await expect(treino.getByRole('textbox', { name: 'Texto do treino' })).toHaveValue('Um texto que não pode se perder.')
  })

  test('terminar sem sinal guarda no aparelho e, quando a internet volta, vai para a nuvem; o placar cabe na tela', async ({ browser }) => {
    const fake = createFakeSupabase()
    fake.tables.papirus_profiles.push(
      { user_id: PEOPLE.ana.id, handle: 'ana', name: 'Ana', bio: '', avatar: null, placar: 'amigos' },
      { user_id: PEOPLE.bia.id, handle: 'bia', name: 'Bia', bio: '', avatar: null, placar: 'amigos' },
    )
    fake.tables.papirus_friendships.push({ requester: PEOPLE.ana.id, addressee: PEOPLE.bia.id, status: 'aceita' })
    const d = new Date()
    const hoje = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    fake.tables.papirus_treinos.push({ user_id: PEOPLE.bia.id, id: crypto.randomUUID(), day: hoje, prompt: 'P', daily: true, minutes: 30, target: 10, unit: 'palavras', words: 300, chars: 1500, seconds: 1800, done: true, text: '', at: new Date().toISOString(), ranked: true })
    const context = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true })
    await context.addInitScript(() => localStorage.setItem('papirus:prefs', JSON.stringify({ tourDone: true, perfil: 'nenhum' })))
    await fake.attach(context)
    const a = await context.newPage()
    await a.goto('/app/')
    await signIn(a, PEOPLE.ana.email)

    // No túnel: sem sinal. Escreve, termina, o resultado aparece normalmente.
    fake.setOffline(true)
    const treino = await abrirTreino(a)
    await treino.getByRole('button', { name: /^Começar/ }).click()
    await treino.getByRole('textbox', { name: 'Texto do treino' }).fill(words(40))
    await treino.getByRole('button', { name: 'Terminar' }).click()
    await expect(treino.getByText('Faltaram', { exact: false })).toBeVisible()
    expect(await semRolagemLateral(a)).toBe(true)
    expect(await pequenos(a)).toEqual([])
    await expect(treino.getByRole('definition').first()).toHaveText('40')
    expect(fake.tables.papirus_treinos.filter((t) => t.user_id === PEOPLE.ana.id)).toHaveLength(0)

    // O histórico diz que ainda não foi para a nuvem.
    await treino.getByRole('button', { name: 'Ver seus treinos' }).click()
    const historico = a.getByRole('dialog', { name: 'Seus treinos' })
    await expect(historico).toContainText('Não foi para a nuvem')
    expect(await semRolagemLateral(a)).toBe(true)

    // A internet volta: sobe sozinho, sem precisar abrir nada de novo.
    fake.setOffline(false)
    await a.evaluate(() => window.dispatchEvent(new Event('online')))
    await expect.poll(() => fake.tables.papirus_treinos.filter((t) => t.user_id === PEOPLE.ana.id).length).toBe(1)
    await expect(historico).toContainText('Guardados na sua conta.')
    await historico.getByRole('button', { name: 'Fechar' }).click()

    // O placar, no celular: sem barra lateral, e os controles ao alcance do dedo.
    await a.getByRole('region', { name: 'Treino de hoje' }).getByRole('button', { name: 'Placar' }).click()
    const placar = a.getByRole('dialog', { name: 'Placar dos treinos' })
    await expect(placar.getByRole('list', { name: 'Placar' })).toBeVisible()
    expect(await semRolagemLateral(a)).toBe(true)
    for (const nome of ['Amigos', 'Todo mundo']) {
      const altura = await placar.getByRole('radio', { name: nome }).first().evaluate((e) => e.getBoundingClientRect().height)
      expect(Math.round(altura), nome).toBeGreaterThanOrEqual(44)
    }
    await context.close()
  })
})
