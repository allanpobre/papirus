import { createFakeSupabase, PASSWORD, PEOPLE, SERVER } from './fakeSupabase.ts'
import { expect, test, type Page } from './fixtures.ts'

// A cara nova de entrar: o "Entrar" com texto no celular, o convite da tela inicial, ?entrar e ?criar, e
// "Esqueci a senha" que diz o que fazer quando falta o e-mail.
test.use({ viewport: { width: 375, height: 760 } })

async function comServidor(page: Page) {
  const fake = createFakeSupabase()
  await page.context().addInitScript(
    // As preferências podem já existir (o fixture grava antes): o servidor entra junto, uma vez só.
    (server) => {
      const prefs = JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}')
      if (!prefs.server?.url) localStorage.setItem('papirus:prefs', JSON.stringify({ ...prefs, tourDone: true, server: { url: server, anonKey: 'eyJ.chave-de-teste' } }))
    },
    SERVER,
  )
  await fake.attach(page.context())
  return fake
}

test('sem conta, o “Entrar” tem texto no celular; o convite abre “Criar conta” e fecha de vez', async ({ page }) => {
  await comServidor(page)
  await page.goto('/app/')
  await expect(page.getByRole('button', { name: 'Entrar' }).first()).toHaveText('Entrar')
  const convite = page.getByRole('complementary', { name: 'Seus universos em todos os aparelhos' })
  // Sem universo seu neste aparelho, nada de convite.
  await expect(convite).toHaveCount(0)

  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Ostria')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await page.getByRole('button', { name: /Sair deste universo/ }).click()
  await expect(convite).toBeVisible()
  await convite.getByRole('button', { name: 'Criar conta' }).click()

  const dialog = page.getByRole('dialog', { name: 'Entrar no Papirus' })
  await expect(dialog.getByRole('heading', { name: 'Crie sua conta' })).toBeVisible()
  await expect(dialog).toContainText('O universo deste aparelho vai junto para a sua conta. Nada é apagado daqui.')
  // No celular, entrar é uma tela inteira.
  await expect.poll(async () => (await dialog.boundingBox())!.width).toBeGreaterThanOrEqual(374)
  await dialog.getByRole('button', { name: 'Continuar sem conta' }).click()
  await expect(dialog).toHaveCount(0)

  await convite.getByRole('button', { name: 'Fechar o convite da conta' }).click()
  await expect(convite).toHaveCount(0)
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}').contaConvite)).toBe('fechado')
})

test('?entrar abre a janela e sai do endereço; “Esqueci a senha” sem e-mail diz o que fazer; e entra', async ({ page }) => {
  await comServidor(page)
  await page.goto('/app/?entrar')
  const dialog = page.getByRole('dialog', { name: 'Entrar no Papirus' })
  await expect(dialog.getByRole('heading', { name: 'Que bom te ver' })).toBeVisible()
  await expect(page).toHaveURL(/\/app\/$/)

  await dialog.getByRole('button', { name: 'Esqueci a senha' }).click()
  await expect(dialog.getByRole('alert')).toContainText('Escreva seu e-mail acima')
  await expect(dialog.getByRole('textbox', { name: 'E-mail' })).toBeFocused()

  await dialog.getByRole('textbox', { name: 'E-mail' }).fill(PEOPLE.ana.email)
  await dialog.getByLabel('Senha', { exact: true }).fill(PASSWORD)
  await dialog.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Sua conta' })).toContainText(PEOPLE.ana.email)
})

test('?criar abre já em “Criar conta”; a apresentação tem “Entrar”', async ({ page }) => {
  await comServidor(page)
  await page.goto('/app/?criar')
  await expect(page.getByRole('dialog', { name: 'Entrar no Papirus' }).getByRole('heading', { name: 'Crie sua conta' })).toBeVisible()
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Entrar', exact: true })).toHaveAttribute('href', 'app/?entrar')
})
