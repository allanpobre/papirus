import { createFakeSupabase, PASSWORD, PEOPLE, SERVER } from './fakeSupabase.ts'
import { abrirMenu, sairDoUniverso } from './areas.ts'
import { expect, test, type Page } from './fixtures.ts'

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

async function entrar(page: Page) {
  await page.getByRole('button', { name: 'Entrar' }).first().click()
  const dialog = page.getByRole('dialog', { name: 'Entrar no Papirus' })
  await dialog.getByRole('textbox', { name: 'Endereço do projeto' }).fill(SERVER)
  await dialog.getByRole('textbox', { name: 'Chave pública (anon key)' }).fill('eyJ.chave-de-teste')
  await dialog.getByRole('button', { name: 'Pronto' }).click()
  await dialog.getByRole('textbox', { name: 'E-mail' }).fill(PEOPLE.ana.email)
  await dialog.getByLabel('Senha').fill(PASSWORD)
  await dialog.getByRole('button', { name: 'Entrar', exact: true }).click()
  const conta = page.getByRole('dialog', { name: 'Sua conta' })
  await conta.getByRole('tab', { name: 'Conta' }).click()
  return conta
}

async function preparar(page: Page) {
  const fake = createFakeSupabase()
  fake.tables.papirus_profiles.push({ user_id: PEOPLE.ana.id, handle: 'ana', name: 'Ana', bio: '', avatar: null }, { user_id: PEOPLE.bia.id, handle: 'bia', name: 'Bia', bio: '', avatar: null })
  fake.images.set('a'.repeat(32), { owner: PEOPLE.ana.id, body: Buffer.from('x'), type: 'image/webp', at: new Date().toISOString() })
  fake.images.set('b'.repeat(32), { owner: PEOPLE.bia.id, body: Buffer.from('x'), type: 'image/webp', at: new Date().toISOString() })
  await page.context().addInitScript(() => localStorage.getItem('papirus:prefs') || localStorage.setItem('papirus:prefs', JSON.stringify({ tourDone: true, perfil: 'nenhum' })))
  await fake.attach(page.context())
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Ilha Velha')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await sairDoUniverso(page)
  return fake
}

test('apagar a conta: pede o e-mail, tira tudo do servidor e o universo fica no aparelho', async ({ page }) => {
  const fake = await preparar(page)
  const conta = await entrar(page)
  await expect.poll(() => fake.tables.papirus_universes.length).toBe(1)
  await conta.getByRole('button', { name: 'Apagar a conta…' }).click()
  const form = conta.getByRole('form', { name: 'Apagar a conta' })
  const apagar = form.getByRole('button', { name: 'Apagar a conta de vez' })
  await expect(form.getByRole('checkbox', { name: /trazer para este aparelho/ })).toBeChecked()
  await form.getByRole('textbox').fill('outra@exemplo.com')
  await expect(apagar).toBeDisabled()
  await form.getByRole('textbox').fill('Ana@exemplo.com')
  await apagar.click()

  await expect(page.getByRole('status').filter({ hasText: 'Conta apagada' })).toBeVisible()
  expect(fake.tables.papirus_universes).toEqual([])
  expect(fake.tables.papirus_profiles.map((p) => p.handle)).toEqual(['bia'])
  expect([...fake.images.keys()]).toEqual(['b'.repeat(32)])
  // Sem conta, e com o universo aqui, também depois de abrir de novo.
  await page.reload()
  await expect(page.getByText('Ilha Velha').first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Entrar' }).first()).toBeVisible()
})

test('servidor sem o script: no lugar do botão, a quem pedir', async ({ page }) => {
  const fake = await preparar(page)
  fake.setSemApagarConta(true)
  const conta = await entrar(page)
  await expect(conta.getByRole('link', { name: 'Peça por aqui' })).toHaveAttribute('href', '../privacidade/#contato')
  await expect(conta.getByRole('button', { name: 'Apagar a conta…' })).toHaveCount(0)
})

test('de dentro de um universo, a tela diz aonde ir; fechar enquanto as coisas vêm é desistir', async ({ page }) => {
  const fake = await preparar(page)
  const conta = await entrar(page)
  await expect.poll(() => fake.tables.papirus_universes.length).toBe(1)
  await conta.getByRole('button', { name: 'Apagar a conta…' }).click()
  const form = conta.getByRole('form', { name: 'Apagar a conta' })
  await form.getByRole('textbox').fill(PEOPLE.ana.email)
  // A lista de universos da conta demora: dá tempo de fechar.
  let soltar = () => {}
  const espera = new Promise<void>((r) => (soltar = r))
  await page.route(`${SERVER}/rest/v1/papirus_universes**`, async (route) => {
    await espera
    await route.fallback()
  })
  await form.getByRole('button', { name: 'Apagar a conta de vez' }).click()
  await expect(form.getByRole('status')).toContainText('Feche para desistir')
  await conta.getByRole('button', { name: 'Fechar' }).click()
  soltar()
  await page.waitForTimeout(1500)
  expect(fake.tables.papirus_universes.length).toBe(1)
  expect(fake.tables.papirus_profiles.length).toBe(2)

  await page.getByText('Ilha Velha').first().click()
  await expect(page.getByRole('navigation', { name: 'Áreas' })).toBeVisible()
  await abrirMenu(page)
  await page.getByRole('button', { name: /^Conta|ana@exemplo\.com/ }).first().click()
  const dentro = page.getByRole('dialog', { name: 'Sua conta' })
  await dentro.getByRole('tab', { name: 'Conta' }).click()
  await expect(dentro).toContainText('volte para Seus universos')
  await expect(dentro.getByRole('button', { name: 'Apagar a conta…' })).toHaveCount(0)
})
