import { createFakeSupabase, PASSWORD, PEOPLE, SERVER } from './fakeSupabase.ts'
import { expect, test, type BrowserContext, type Page } from './fixtures.ts'

// A nuvem decide o que enviar pela data do universo. Mudanças que não mexiam nela (o nome, a descrição, os ajustes,
// as coleções…) ficavam só no aparelho, e a conta dizia "Sincronizado": no outro aparelho, nada chegava.

type Fake = ReturnType<typeof createFakeSupabase>

async function aparelho(context: BrowserContext, fake: Fake) {
  await context.addInitScript((server) => {
    const prefs = JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}')
    if (!prefs.server?.url) localStorage.setItem('papirus:prefs', JSON.stringify({ ...prefs, tourDone: true, server: { url: server, anonKey: 'eyJ.chave-de-teste' } }))
  }, SERVER)
  await fake.attach(context)
}

async function entrar(page: Page) {
  await page.getByRole('button', { name: 'Entrar' }).first().click()
  const dialog = page.getByRole('dialog', { name: 'Entrar no Papirus' })
  await dialog.getByRole('textbox', { name: 'E-mail' }).fill(PEOPLE.ana.email)
  await dialog.getByLabel('Senha', { exact: true }).fill(PASSWORD)
  await dialog.getByRole('button', { name: 'Entrar', exact: true }).click()
  const conta = page.getByRole('dialog', { name: 'Sua conta' })
  await expect(conta).toContainText(PEOPLE.ana.email)
  await conta.getByRole('button', { name: 'Fechar' }).click()
}

test('mudar só o nome e a descrição do universo também vai para a nuvem e chega ao outro aparelho', async ({ page, browser }) => {
  test.setTimeout(90_000)
  const fake = createFakeSupabase()
  await aparelho(page.context(), fake)

  // No primeiro aparelho: um universo com texto, e entra na conta (ele sobe).
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Ostria')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await page.getByRole('button', { name: 'Começar a escrever' }).click()
  await page.getByRole('textbox', { name: 'Texto da cena' }).click()
  await page.keyboard.type('Era noite em Ostria.')
  await expect(page.getByRole('status').first()).toHaveText('Salvo')
  await entrar(page)
  const linha = () => fake.tables.papirus_universes.find((r) => r.name === 'Ostria' || r.name === 'Ostria do Sal')
  await expect.poll(() => linha()?.name, { timeout: 20_000 }).toBe('Ostria')

  // Só o nome e a descrição (nada de cena ou ficha): antes, isso não mexia na data e não subia.
  await page.getByRole('button', { name: 'Ajustes e dados' }).click()
  await page.getByRole('textbox', { name: 'Nome', exact: true }).fill('Ostria do Sal')
  await page.getByRole('textbox', { name: 'Descrição' }).fill('Um porto de contrabandistas.')
  await expect(page.getByRole('status').first()).toHaveText('Salvo')
  await expect.poll(() => linha()?.name, { timeout: 20_000 }).toBe('Ostria do Sal')
  await expect.poll(() => (linha()?.data as { universe?: { description?: string } } | undefined)?.universe?.description, { timeout: 20_000 }).toBe('Um porto de contrabandistas.')

  // No outro aparelho (o computador), ao entrar: chega com o nome e a descrição novos.
  const pc = await browser.newContext()
  await aparelho(pc, fake)
  const outra = await pc.newPage()
  await outra.goto('/app/')
  await entrar(outra)
  await expect(outra.getByRole('button', { name: /Ostria do Sal/ }).first()).toBeVisible({ timeout: 20_000 })
  await outra.getByRole('button', { name: /Ostria do Sal/ }).first().click()
  await outra.getByRole('button', { name: 'Ajustes e dados' }).click()
  await expect(outra.getByRole('textbox', { name: 'Descrição' })).toHaveValue('Um porto de contrabandistas.')
  await pc.close()
})
