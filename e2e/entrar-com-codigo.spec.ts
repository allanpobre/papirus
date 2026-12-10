import { createFakeSupabase, PEOPLE, SERVER } from './fakeSupabase.ts'
import { expect, test, type Page } from './fixtures.ts'

// Entrar com o código de números do e-mail, no lugar do link (no iPhone o link cai no Safari, não no app).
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

test('entrar sem senha: o código do e-mail entra no app; errado avisa; vale uma vez só', async ({ page }) => {
  const fake = await comServidor(page)
  const dialog = await abrirEntrar(page)
  // Antes de pedir o e-mail, não há campo de código.
  await expect(dialog.getByRole('textbox', { name: 'Código do e-mail' })).toHaveCount(0)
  await dialog.getByRole('textbox', { name: 'E-mail' }).fill(PEOPLE.ana.email)
  await dialog.getByRole('button', { name: 'Entrar sem senha (link por e-mail)' }).click()
  await dialog.getByRole('button', { name: 'Mandar o link' }).click()
  await expect(dialog.getByRole('status')).toContainText('Abra-o no aparelho em que quer entrar')

  const campo = dialog.getByRole('textbox', { name: 'Código do e-mail' })
  await expect(campo).toBeVisible()
  await expect(campo).toHaveAttribute('autocomplete', 'one-time-code')
  const { code } = fake.mail[0]

  // Letras: nem vai ao servidor.
  await campo.fill('abc')
  await dialog.getByRole('button', { name: 'Entrar com o código' }).click()
  await expect(dialog.getByRole('alert')).toContainText('só números')
  // Errado: o servidor recusa e o app explica.
  await campo.fill(code === '123456' ? '654321' : '123456')
  await dialog.getByRole('button', { name: 'Entrar com o código' }).click()
  await expect(dialog.getByRole('alert')).toContainText('Código errado ou vencido')
  // Certo (com espaços no meio, como se copia do e-mail): entra.
  await campo.fill(`${code.slice(0, 3)} ${code.slice(3)}`)
  await dialog.getByRole('button', { name: 'Entrar com o código' }).click()
  await expect(page.getByRole('dialog', { name: 'Sua conta' })).toContainText(PEOPLE.ana.email)
  expect(fake.mail[0].used).toBe(true)

  // O mesmo código, outra vez (outro aparelho), não vale mais.
  const outro = await page.context().browser()!.newContext({ viewport: { width: 390, height: 844 } })
  await outro.addInitScript(() => localStorage.setItem('papirus:prefs', JSON.stringify({ tourDone: true, perfil: 'nenhum', server: { url: 'https://papirus-teste.supabase.co', anonKey: 'eyJ.chave-de-teste' } })))
  await fake.attach(outro)
  const page2 = await outro.newPage()
  const d2 = await abrirEntrar(page2)
  await d2.getByRole('textbox', { name: 'E-mail' }).fill(PEOPLE.ana.email)
  await d2.getByRole('button', { name: 'Entrar sem senha (link por e-mail)' }).click()
  await d2.getByRole('button', { name: 'Mandar o link' }).click()
  await d2.getByRole('textbox', { name: 'Código do e-mail' }).fill(code)
  await d2.getByRole('button', { name: 'Entrar com o código' }).click()
  await expect(d2.getByRole('alert')).toContainText('Código errado ou vencido')
  await outro.close()
})

test('esqueci a senha: o código leva a escolher a senha nova, e ela vale', async ({ page }) => {
  const fake = await comServidor(page)
  const dialog = await abrirEntrar(page)
  await dialog.getByRole('textbox', { name: 'E-mail' }).fill(PEOPLE.bia.email)
  await dialog.getByRole('button', { name: 'Esqueci a senha' }).click()
  await expect(dialog.getByRole('status')).toContainText('o Papirus pede a senha nova')
  await dialog.getByRole('textbox', { name: 'Código do e-mail' }).fill(fake.mail[0].code)
  await dialog.getByRole('button', { name: 'Continuar com o código' }).click()

  const nova = page.getByRole('dialog', { name: 'Escolha a senha nova' })
  await expect(nova).toBeVisible()
  // Só a janela da senha nova fica: a de entrar fechou (não vira “Sua conta” por baixo).
  await expect(page.getByRole('dialog')).toHaveCount(1)
  await nova.getByLabel('Senha nova', { exact: true }).fill('outra456')
  await nova.getByLabel('Repita a senha nova').fill('outra456')
  await nova.getByRole('button', { name: /Salvar a senha nova/ }).click()
  await expect(nova).toBeHidden()
  await expect(page.getByRole('button', { name: `Conta: ${PEOPLE.bia.email}` }).first()).toBeVisible()
})

test('criar conta com confirmação por e-mail: o código confirma e entra, sem abrir o link', async ({ page }) => {
  const fake = await comServidor(page)
  fake.setConfirmarEmail(true)
  const dialog = await abrirEntrar(page)
  await dialog.getByRole('button', { name: 'Criar conta' }).click()
  await dialog.getByRole('textbox', { name: 'E-mail' }).fill('dani@exemplo.com')
  await dialog.getByLabel('Senha', { exact: true }).fill('segredo1')
  await dialog.getByRole('button', { name: 'Criar conta', exact: true }).click()
  await expect(dialog.getByRole('heading', { name: 'Confira seu e-mail' })).toBeVisible()

  await dialog.getByRole('textbox', { name: 'Código do e-mail' }).fill(fake.mail[0].code)
  await dialog.getByRole('button', { name: 'Confirmar a conta' }).click()
  await expect(page.getByRole('dialog', { name: 'Sua conta' })).toContainText('dani@exemplo.com')
  await expect(page.getByRole('heading', { name: 'Confira seu e-mail' })).toHaveCount(0)
})
