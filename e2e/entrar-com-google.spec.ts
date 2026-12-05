import { createFakeSupabase, PEOPLE, SERVER } from './fakeSupabase.ts'
import { expect, test, type Page } from './fixtures.ts'

// “Continuar com o Google”: o botão só existe se o Google estiver ligado no servidor; entra, o perfil já nasce com
// o nome do Google e o @ do e-mail; e o que dá errado no retorno é explicado como Google (não como link de e-mail).
test.use({ viewport: { width: 390, height: 844 } })

async function comServidor(page: Page) {
  const fake = createFakeSupabase()
  await page.context().addInitScript(
    (server) => {
      const prefs = JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}')
      if (!prefs.server?.url) localStorage.setItem('papirus:prefs', JSON.stringify({ ...prefs, tourDone: true, server: { url: server, anonKey: 'eyJ.chave-de-teste' } }))
    },
    SERVER,
  )
  await fake.attach(page.context())
  return fake
}

async function abrirEntrar(page: Page) {
  await page.goto('/app/?entrar')
  const dialog = page.getByRole('dialog', { name: 'Entrar no Papirus' })
  await expect(dialog.getByRole('heading', { name: 'Que bom te ver' })).toBeVisible()
  return dialog
}

test('sem o Google ligado no servidor, não há botão do Google', async ({ page }) => {
  await comServidor(page)
  const dialog = await abrirEntrar(page)
  await expect(dialog.getByRole('textbox', { name: 'E-mail' })).toBeVisible()
  await expect(dialog.getByRole('button', { name: /Google/ })).toHaveCount(0)
})

test('com o Google ligado: o botão está em Entrar e em Criar conta, e não em “Entrar sem senha”', async ({ page }) => {
  const fake = await comServidor(page)
  fake.setGoogle({ email: 'ana.google@gmail.com', name: 'Ana Google' })
  const dialog = await abrirEntrar(page)
  const botao = dialog.getByRole('button', { name: 'Continuar com o Google' })
  await expect(botao).toBeVisible()
  await dialog.getByRole('button', { name: 'Criar conta', exact: true }).click()
  await expect(dialog.getByRole('heading', { name: 'Crie sua conta' })).toBeVisible()
  await expect(botao).toBeVisible()
  await dialog.getByRole('button', { name: 'Entrar', exact: true }).click()
  await dialog.getByRole('button', { name: 'Entrar sem senha (link por e-mail)' }).click()
  await expect(dialog.getByRole('heading', { name: 'Entrar sem senha' })).toBeVisible()
  await expect(botao).toHaveCount(0)
})

test('entrar com o Google: entra, o endereço fica limpo e o perfil nasce com o nome do Google e o @ do e-mail', async ({ page }) => {
  const fake = await comServidor(page)
  fake.setGoogle({ email: 'ana.google@gmail.com', name: 'Ana Google' })
  const dialog = await abrirEntrar(page)
  await dialog.getByRole('button', { name: 'Continuar com o Google' }).click()

  // Voltou do Google: a conta está aberta e as chaves saíram do endereço.
  await expect(page.getByRole('button', { name: 'Conta: ana.google@gmail.com' }).first()).toBeVisible()
  expect(page.url()).not.toContain('access_token')
  expect(page.url()).not.toContain('provider_token')

  await page.getByRole('button', { name: 'Conta: ana.google@gmail.com' }).first().click()
  const conta = page.getByRole('dialog', { name: 'Sua conta' })
  await expect(conta).toContainText('Ana Google')
  await expect(conta).toContainText('@ana.google')
  expect(fake.tables.papirus_profiles.map((p) => `${p.handle}|${p.name}`)).toEqual(['ana.google|Ana Google'])
})

test('quem já tem conta com e-mail e senha entra pelo Google com o mesmo e-mail', async ({ page }) => {
  const fake = await comServidor(page)
  // A conta da Ana já existe (e-mail e senha); o Google devolve o mesmo e-mail.
  fake.setGoogle({ email: PEOPLE.ana.email, name: 'Ana Ribeiro' })
  const dialog = await abrirEntrar(page)
  await dialog.getByRole('button', { name: 'Continuar com o Google' }).click()
  await expect(page.getByRole('button', { name: `Conta: ${PEOPLE.ana.email}` }).first()).toBeVisible()
})

test('o Google cancelado ou com erro: o aviso fala do Google, sem “pedir outro link”', async ({ page }) => {
  await comServidor(page)
  await page.goto('/app/#error=access_denied&error_code=access_denied&error_description=The+resource+owner+or+authorization+server+denied+the+request')
  const aviso = page.getByRole('dialog', { name: 'O login com o Google não funcionou' })
  await expect(aviso).toContainText('Você cancelou o login com o Google')
  await expect(aviso).not.toContainText('Esqueci a senha')
  await aviso.getByRole('button', { name: 'Entendi' }).click()
  await expect(aviso).toHaveCount(0)
})
