import AxeBuilder from '@axe-core/playwright'
import { irPara } from './areas.ts'
import { fakeRealtime } from './fakeRealtime.ts'
import { expect, test, type Page } from './fixtures.ts'
import { fakeCodex, ostria, SERVER } from './mesaServidor.ts'

/* A sessão na TV: a segunda janela no mesmo computador (sem servidor) e o link em outro aparelho. */

const problemas = async (page: Page) =>
  (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)

const comecar = async (page: Page) => {
  await page.getByRole('button', { name: 'Começar agora' }).click()
  await page.getByRole('button', { name: 'Começar a jogar' }).click()
}

const mostrarNaTv = async (page: Page) => {
  await page.getByRole('button', { name: 'Mais da sessão' }).click()
  await page.getByRole('button', { name: 'Mostrar na TV' }).click()
  return page.getByRole('dialog', { name: 'Mostrar na TV' })
}

test('na TV ligada ao computador: a cena, a carta e a luta aparecem sem servidor, e nada do que é só do mestre', async ({ page }) => {
  test.setTimeout(75_000)
  await page.goto('/app/?exemplo=ostria')
  await expect(page.getByRole('button', { name: 'Continuar escrevendo' })).toBeVisible()
  await irPara(page, 'Mesa')
  await comecar(page)

  const janela = await mostrarNaTv(page)
  expect(await problemas(page)).toEqual([])
  const [tv] = await Promise.all([page.waitForEvent('popup'), janela.getByRole('button', { name: 'Abrir a janela da TV' }).click()])
  await tv.setViewportSize({ width: 1280, height: 720 })
  await tv.emulateMedia({ reducedMotion: 'reduce' })
  await expect(tv.getByRole('list', { name: 'Grupo' })).toContainText('Taren')
  // Tudo o que chega à TV daqui em diante, para conferir no fim.
  await tv.evaluate(() => {
    const w = window as unknown as { chegou: string[] }
    w.chegou = []
    new BroadcastChannel('papirus-tv').onmessage = (e) => w.chegou.push(JSON.stringify(e.data))
  })

  // Uma cena que ainda não começou é só do mestre; começada, enche a TV.
  await page.getByRole('textbox', { name: 'Nova cena' }).fill('A emboscada na ponte')
  await page.getByRole('button', { name: 'Cena', exact: true }).click()
  await page.getByRole('textbox', { name: 'Nova cena' }).fill('O traidor se mostra')
  await page.getByRole('button', { name: 'Cena', exact: true }).click()
  await page.getByRole('button', { name: 'Começar a cena: A emboscada na ponte' }).click()
  await expect(tv.getByRole('heading', { name: 'A emboscada na ponte' })).toBeVisible()
  expect(await problemas(tv)).toEqual([])

  // A carta virada aparece inteira; desfeita, sai.
  await page.getByRole('navigation', { name: 'Partes da sessão' }).getByRole('button', { name: 'Revelar' }).click()
  const cartas = page.getByRole('region', { name: 'Cartas' })
  const quem = await cartas.locator('.is-frente strong').innerText()
  await cartas.locator('.is-frente').click()
  await expect(tv.locator('.player-moment.is-carta')).toContainText(quem)
  await cartas.getByRole('button', { name: 'Desfazer' }).click()
  await expect(tv.locator('.player-moment.is-carta')).toHaveCount(0)
  await page.keyboard.press('Escape')

  // A luta na grade: o tabuleiro inteiro, a fila, e a vida só de quem joga.
  await page.getByRole('button', { name: 'Luta!' }).click()
  const init = page.getByRole('region', { name: 'Iniciativa' })
  await init.getByRole('button', { name: /^Grade/ }).click()
  await init.getByRole('textbox', { name: 'Nome' }).fill('Goblin')
  await init.getByRole('button', { name: 'Adicionar', exact: true }).click()
  for (let i = 0; i < 7; i++) {
    await init.getByRole('textbox', { name: 'Nome' }).fill(`Lobo da neve ${'abcdefg'[i]}`)
    await init.getByRole('button', { name: 'Adicionar', exact: true }).click()
  }
  await init.getByRole('button', { name: /Rolar pelos/ }).click()
  await init.getByRole('button', { name: 'Definir turnos' }).click()
  const tab = tv.getByRole('group', { name: 'Tabuleiro da luta' })
  await expect(tab.getByRole('img', { name: 'Goblin' })).toBeVisible()
  const caixa = (await tab.boundingBox())!
  expect(caixa.y).toBeGreaterThanOrEqual(0)
  expect(caixa.y + caixa.height).toBeLessThanOrEqual(720)
  const fila = tv.getByRole('list', { name: 'Fila de turnos' })
  await expect(fila.getByRole('listitem').filter({ hasText: 'Taren' })).toContainText(/PV \d+ de \d+/)
  await expect(fila.getByRole('listitem').filter({ hasText: 'Goblin' })).not.toContainText(/\d/)
  // Todos os da fila cabem: na TV ninguém rola.
  await expect(fila.getByRole('listitem')).toHaveCount(11)
  for (const li of await fila.getByRole('listitem').all()) {
    const b = (await li.boundingBox())!
    expect(b.height).toBeGreaterThan(40)
    expect(b.y + b.height).toBeLessThanOrEqual(720)
  }
  expect(await problemas(tv)).toEqual([])

  const chegou = (await tv.evaluate(() => (window as unknown as { chegou: string[] }).chegou)).join('\n')
  expect(chegou).toContain('A emboscada na ponte')
  expect(chegou).not.toContain('O traidor se mostra')
  expect(chegou).not.toMatch(/\[segredo|"(roteiro|notes|log|prep|hp|defense)"/)

  // O Papirus fechou: a TV avisa e continua mostrando o que tinha.
  await page.close()
  await expect(tv.getByText('O Papirus do mestre foi fechado neste computador')).toBeVisible({ timeout: 25_000 })
  await expect(tab).toBeVisible()
})

test('pelo link, em outro aparelho: a TV recebe a cena e o dado do jogador, e não conta como alguém na mesa', async ({ page, context, baseURL }) => {
  test.setTimeout(75_000)
  await fakeCodex(context)
  await fakeRealtime(context, SERVER)
  await ostria(page, baseURL!)
  await comecar(page)
  const janela = await mostrarNaTv(page)
  await janela.getByRole('button', { name: 'Criar o link do grupo' }).click()
  const link = await janela.getByRole('textbox', { name: 'Link da TV' }).inputValue()
  await page.keyboard.press('Escape')

  const tv = await context.newPage()
  await tv.setViewportSize({ width: 1280, height: 720 })
  await tv.emulateMedia({ reducedMotion: 'reduce' })
  await tv.goto(link)
  await expect(tv.getByRole('list', { name: 'Grupo' })).toContainText('Taren')
  await expect(tv.getByText('Reconectando…')).toHaveCount(0)
  await expect(page.locator('.sm-bar').getByRole('button', { name: 'Convidar jogadores' })).toBeVisible()

  const taren = await context.newPage()
  await taren.setViewportSize({ width: 390, height: 844 })
  await taren.goto(link.replace(/&tv=1/, ''))
  await taren.getByRole('region', { name: 'Qual é o seu personagem?' }).getByRole('button', { name: 'Taren' }).click()
  await taren.getByRole('navigation', { name: 'Partes da mesa' }).getByRole('button', { name: 'Palco' }).click()
  await taren.getByRole('button', { name: 'Rolar como Taren' }).click()
  const dado = tv.locator('.pj-caiu')
  await taren.getByRole('dialog').getByRole('button').filter({ hasText: /Percepção|Atletismo|Furtividade|FOR|Força/ }).first().click()
  await taren.getByRole('button', { name: /Rolar por mim|Rolar no app|^Rolar$/ }).first().click({ timeout: 3000 }).catch(() => undefined)
  await expect(dado).toContainText('Taren')

  // O fim da noite fica na tela.
  page.on('dialog', (d) => void d.accept())
  await page.locator('.sm-bar').getByRole('button', { name: 'Encerrar sessão' }).click()
  await page.getByRole('button', { name: 'Encerrar', exact: true }).click()
  await expect(tv.getByRole('heading', { name: 'Até a próxima.' })).toBeVisible({ timeout: 25_000 })

  // O mestre desligou o link: a TV deixa de mostrar a mesa.
  await context.route(`${SERVER}/rest/v1/rpc/codex_get*`, (route) => route.fulfill({ contentType: 'application/json', body: '[]', headers: { 'access-control-allow-origin': '*' } }))
  await tv.evaluate(() => dispatchEvent(new Event('online')))
  await expect(tv.getByRole('heading', { name: 'Este link não funciona mais.' })).toBeVisible()
  await expect(tv.getByRole('list', { name: 'Grupo' })).toHaveCount(0)
})

test('o mundo aberto em outra aba: a TV passa a ouvir a que está em uso', async ({ page, context }) => {
  test.setTimeout(75_000)
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Duas abas')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await page.getByRole('button', { name: 'Jogar neste mundo' }).click()
  await page.getByRole('textbox', { name: 'Nome do grupo' }).fill('Mesa de domingo')
  await page.getByRole('button', { name: 'Criar grupo' }).click()
  await page.getByRole('button', { name: /Planejar sessão 1/ }).click()
  await page.getByRole('button', { name: 'Começar', exact: true }).click()
  await page.getByRole('button', { name: 'Começar a jogar' }).click()
  const janela = await mostrarNaTv(page)
  const [tv] = await Promise.all([page.waitForEvent('popup'), janela.getByRole('button', { name: 'Abrir a janela da TV' }).click()])
  await expect(tv.locator('.tv-mesa')).toContainText('Mesa de domingo')
  await expect(page.getByText('Salvo').first()).toBeAttached()

  const b = await context.newPage()
  await b.goto('/app/')
  await b.getByRole('button', { name: /Ver as campanhas/ }).click()
  await b.getByRole('button', { name: /Duas abas/ }).first().click()
  await expect(page.getByRole('alert').filter({ hasText: 'aberto em outra aba' })).toBeVisible()
  await b.getByRole('textbox', { name: 'Nova cena' }).fill('Só na aba nova')
  await b.getByRole('button', { name: 'Cena', exact: true }).click()
  await b.getByRole('button', { name: 'Começar a cena: Só na aba nova' }).click()
  await expect(tv.getByRole('heading', { name: 'Só na aba nova' })).toBeVisible({ timeout: 30_000 })
  await expect(tv.locator('.tv-perdeu')).toHaveCount(0)
})
