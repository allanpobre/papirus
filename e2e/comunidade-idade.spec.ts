import type { Page } from '@playwright/test'
import { irPara } from './areas.ts'
import { createFakeSupabase, PASSWORD, PEOPLE, SERVER } from './fakeSupabase.ts'
import { expect, test } from './fixtures.ts'

const prefs = { tourDone: true, perfil: 'nenhum', chegada: false, server: { url: SERVER, anonKey: 'eyJ.chave-de-teste' } }
const abrir = async (page: Page, semIdade = true) => {
  const fake = createFakeSupabase({ semIdade })
  await page.addInitScript((p) => localStorage.setItem('papirus:prefs', JSON.stringify(p)), prefs)
  await fake.attach(page.context())
  return fake
}
const entrar = async (page: Page, email: string) => {
  await page.getByRole('button', { name: 'Entrar', exact: true }).first().click()
  const d = page.getByRole('dialog', { name: 'Entrar no Papirus' })
  await d.getByRole('textbox', { name: 'E-mail' }).fill(email)
  await d.getByLabel('Senha').fill(PASSWORD)
  await d.getByRole('button', { name: 'Entrar', exact: true }).click()
  return page.getByRole('dialog', { name: 'Sua conta' })
}
const nasci = async (onde: ReturnType<Page['locator']>, dia: string, mes: string, ano: string) => {
  await onde.getByLabel('Dia').fill(dia)
  await onde.getByLabel('Mês').selectOption({ label: mes })
  await onde.getByLabel('Ano').fill(ano)
  await onde.getByRole('button', { name: 'Continuar' }).click()
}

test('com 16 ou mais: responde uma vez, o perfil nasce depois da resposta, e a data não é guardada', async ({ page }) => {
  const fake = await abrir(page)
  fake.accounts[0].meta = { handle: 'ana', name: 'Ana', bio: '' }
  await page.goto('/app/')
  const conta = await entrar(page, PEOPLE.ana.email)
  // A conta é de todo mundo: sair e a nuvem estão ali, sem pergunta nenhuma no caminho.
  await expect(conta.getByRole('button', { name: 'Sincronizar agora' })).toBeVisible()
  await expect(conta.getByText('Quando você nasceu?')).toHaveCount(0)
  expect(fake.tables.papirus_profiles).toHaveLength(0)

  await conta.getByRole('button', { name: 'Entrar na Comunidade' }).click()
  await nasci(conta, '31', 'fevereiro', '1990')
  await expect(conta.getByRole('alert')).toContainText('Confira a data')
  await nasci(conta, '3', 'março', '1990')
  await expect(conta.getByRole('tab', { name: 'Perfil' })).toBeVisible()
  await expect.poll(() => fake.tables.papirus_profiles.map((p) => p.handle)).toEqual(['ana'])
  expect(fake.accounts[0].meta.comunidade).toBe('pode')
  expect(JSON.stringify(fake.accounts[0].meta)).not.toContain('1990')

  // Vale nas próximas visitas.
  await page.reload()
  await page.getByRole('button', { name: `Conta: ${PEOPLE.ana.email}` }).click()
  await expect(conta.getByRole('tab', { name: 'Perfil' })).toBeVisible()
})

test('com menos de 16: confere antes, fecha a Comunidade e deixa a conta', async ({ page }) => {
  const fake = await abrir(page)
  const ano = String(new Date().getFullYear() - 12)
  await page.goto('/app/')
  const conta = await entrar(page, PEOPLE.bia.email)
  await conta.getByRole('button', { name: 'Entrar na Comunidade' }).click()
  await nasci(conta, '1', 'janeiro', ano)
  await expect(conta).toContainText('você tem 12 anos')
  // Errou a data: dá para corrigir, e nada foi guardado.
  await conta.getByRole('button', { name: 'Corrigir a data' }).click()
  expect(fake.accounts[1].meta.comunidade).toBeUndefined()
  await conta.getByRole('button', { name: 'Continuar' }).click()
  await conta.getByRole('button', { name: 'Está certo' }).click()
  await expect(conta).toContainText('A Comunidade é para quem tem 16 anos ou mais')
  await expect(conta.getByRole('button', { name: 'Sincronizar agora' })).toBeVisible()
  expect(fake.accounts[1].meta.comunidade).toMatch(/^nao:\d{4}-\d\d-\d\d$/)
  await conta.getByRole('button', { name: 'Fechar' }).click()

  await page.getByRole('button', { name: 'Comunidade' }).first().click()
  const comunidade = page.getByRole('region', { name: 'Comunidade' }).first()
  await expect(comunidade).toContainText('16 anos ou mais')
  await expect(comunidade.getByRole('tab')).toHaveCount(0)
  expect(fake.tables.papirus_profiles).toHaveLength(0)
})

test('responder em Publicar também cria o perfil, e o livro vai para a estante', async ({ page }) => {
  const fake = await abrir(page)
  fake.accounts[0].meta = { handle: 'ana', name: 'Ana', bio: '' }
  await page.goto('/app/?exemplo=ostria')
  await expect(page.getByRole('button', { name: 'Continuar escrevendo' })).toBeVisible()
  const conta = await entrar(page, PEOPLE.ana.email)
  await conta.getByRole('button', { name: 'Fechar' }).click()
  await irPara(page, 'Publicar', { exact: true })
  await page.getByRole('button', { name: 'Novo livro' }).click()
  await page.getByRole('textbox', { name: 'Título' }).fill('A Maré')
  await page.getByRole('button', { name: 'Criar livro' }).click()
  const estante = page.getByRole('region', { name: 'Na estante do seu perfil' })
  await estante.getByRole('button', { name: 'Pôr na estante' }).click()
  await nasci(estante, '3', 'março', '1990')
  await expect.poll(() => fake.tables.papirus_profiles.map((p) => p.handle)).toEqual(['ana'])
  await estante.getByRole('radio', { name: 'Todo mundo' }).click()
  await expect.poll(() => fake.tables.papirus_shelf.map((r) => r.visibility)).toEqual(['publico'])
})

test('sem conta: a Comunidade e o link de um perfil perguntam uma vez neste aparelho', async ({ page }) => {
  const fake = await abrir(page)
  fake.tables.papirus_profiles.push({ user_id: PEOPLE.ana.id, handle: 'ana', name: 'Ana Ribeiro', bio: '', avatar: null })
  // Sem conta, só se vê o perfil de quem tem livro para todo mundo.
  fake.tables.papirus_shelf.push({ owner: PEOPLE.ana.id, universe_id: 'u1', book_id: 'l1', title: 'A Maré', subtitle: '', blurb: '', visibility: 'publico', cover: null, words: 10, chapters: 1, updated_at: new Date().toISOString() })
  await page.goto('/app/?perfil=ana')
  await expect(page.getByText('Quando você nasceu?')).toBeVisible()
  await expect(page.getByText('Ana Ribeiro')).toHaveCount(0)
  await nasci(page.locator('main'), '3', 'março', '1990')
  await expect(page.getByRole('heading', { name: 'Ana Ribeiro' })).toBeVisible()
  await page.goto('/app/')
  await page.getByRole('button', { name: 'Comunidade' }).first().click()
  await expect(page.getByRole('button', { name: 'Entrar ou criar conta' })).toBeVisible()
  await expect(page.getByText('Quando você nasceu?')).toHaveCount(0)
})

test('quem já tinha perfil e livro e responde menos de 16 some para os outros, e volta quando pode', async ({ page, browser }) => {
  const fake = await abrir(page)
  fake.tables.papirus_profiles.push({ user_id: PEOPLE.bia.id, handle: 'bia', name: 'Bia Lima', bio: '', avatar: null })
  fake.tables.papirus_shelf.push({ owner: PEOPLE.bia.id, id: 'u1:l1', title: 'O Farol', author: 'Bia', blurb: '', visibility: 'publico', cover: null, words: 10, chapters: 1, universe_name: '', read_link: null, updated_at: new Date().toISOString() })
  const antes = JSON.stringify([fake.tables.papirus_profiles, fake.tables.papirus_shelf])

  const outra = await browser.newContext()
  await outra.addInitScript((p) => {
    localStorage.setItem('papirus:prefs', JSON.stringify(p))
    localStorage.setItem('papirus:comunidade-idade', 'pode')
  }, prefs)
  await fake.attach(outra)
  const visita = await outra.newPage()
  await visita.goto('/app/?perfil=bia')
  await expect(visita.getByRole('heading', { name: 'Bia Lima' })).toBeVisible()
  await expect(visita.locator('.social-book-title')).toHaveText('O Farol')

  await page.goto('/app/')
  const conta = await entrar(page, PEOPLE.bia.email)
  await conta.getByRole('button', { name: 'Entrar na Comunidade' }).click()
  await nasci(conta, '1', 'janeiro', String(new Date().getFullYear() - 12))
  await conta.getByRole('button', { name: 'Está certo' }).click()
  await expect(conta).toContainText('estão guardados e só você vê')
  await visita.reload()
  await expect(visita.getByText('Não achamos esse perfil')).toBeVisible()
  await expect(visita.getByText('O Farol')).toHaveCount(0)
  expect(JSON.stringify([fake.tables.papirus_profiles, fake.tables.papirus_shelf])).toBe(antes)

  // Seis meses depois a pergunta volta; só a resposta nova faz tudo reaparecer.
  fake.accounts[1].meta.comunidade = 'nao:2020-01-01'
  await visita.reload()
  await expect(visita.getByText('Não achamos esse perfil')).toBeVisible()
  await page.evaluate(() => localStorage.clear())
  await page.goto('/app/')
  await entrar(page, PEOPLE.bia.email)
  await conta.getByRole('button', { name: 'Entrar na Comunidade' }).click()
  await nasci(conta, '3', 'março', '1990')
  await expect(conta.getByRole('tab', { name: 'Perfil' })).toBeVisible()
  await visita.reload()
  await expect(visita.getByRole('heading', { name: 'Bia Lima' })).toBeVisible()
  await expect(visita.locator('.social-book-title')).toHaveText('O Farol')
  await outra.close()
})
