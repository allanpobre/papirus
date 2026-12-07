import { createFakeSupabase, PASSWORD, PEOPLE, SERVER } from './fakeSupabase.ts'
import { expect, test, type BrowserContext, type Page } from './fixtures.ts'
import { irPara } from './areas.ts'

/*
 * "Seu texto não some": as falhas que mais derrubam os outros apps de escrita, imitadas aqui. Fechar a aba logo
 * depois de digitar, escrever sem internet, dois aparelhos ao mesmo tempo e o Oz inteiro aberto no celular.
 */
type Fake = ReturnType<typeof createFakeSupabase>
const texto = (p: Page) => p.getByRole('textbox', { name: 'Texto da cena' })

async function novoUniverso(page: Page, nome: string) {
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill(nome)
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await page.getByRole('button', { name: 'Começar a escrever' }).first().click()
  await texto(page).click()
}

async function abrirDeNovo(page: Page, nome: string) {
  await page.goto('/app/')
  await page.getByRole('button', { name: new RegExp(nome) }).first().click()
  await irPara(page, /^Escrever/)
  await expect(texto(page)).toBeVisible()
}

async function aparelho(context: BrowserContext, fake: Fake) {
  await context.addInitScript((server) => {
    localStorage.setItem('papirus:escrita-modo', 'pagina')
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

/** O texto de um documento de cena (a nuvem guarda só o documento; o texto puro sai dele ao abrir). */
function textoDoDoc(n: unknown): string {
  const node = n as { text?: unknown; content?: unknown[] } | null
  if (!node || typeof node !== 'object') return ''
  if (typeof node.text === 'string') return node.text
  return (node.content ?? []).map(textoDoDoc).join('')
}

/** O texto que a nuvem tem de um universo (todas as cenas juntas). */
function naNuvem(fake: Fake, nome: string): string {
  const row = fake.tables.papirus_universes.find((r) => r.name === nome)
  const u = (row?.data as { universe?: { scenes?: { doc: unknown }[] } } | undefined)?.universe
  return (u?.scenes ?? []).map((s) => textoDoDoc(s.doc)).join('\n')
}

test('fechar a aba logo depois de digitar (e recarregar na hora) não perde a última frase', async ({ context }) => {
  await context.addInitScript(() => localStorage.setItem('papirus:escrita-modo', 'pagina'))
  const page = await context.newPage()
  await novoUniverso(page, 'Aba fechada')
  await page.keyboard.type('A frase de antes de fechar.')
  // Sem esperar o "Salvo": fecha a aba na hora, como quem fecha o notebook.
  await page.close({ runBeforeUnload: true })

  const outra = await context.newPage()
  await abrirDeNovo(outra, 'Aba fechada')
  await expect(texto(outra)).toContainText('A frase de antes de fechar.')

  // Recarregar logo depois de digitar.
  await texto(outra).click()
  await outra.keyboard.press('End')
  await outra.keyboard.type(' E a de antes de recarregar.')
  await outra.reload()
  await irPara(outra, /^Escrever/)
  await expect(texto(outra)).toContainText('E a de antes de recarregar.')
})

test('sem internet, com conta: o texto fica no aparelho, sobrevive a recarregar e sobe quando a internet volta', async ({ page }) => {
  test.setTimeout(90_000)
  const fake = createFakeSupabase()
  await aparelho(page.context(), fake)
  await novoUniverso(page, 'No trem')
  await page.keyboard.type('Antes do túnel.')
  await expect(page.getByRole('status').first()).toHaveText('Salvo')
  await entrar(page)
  await expect.poll(() => naNuvem(fake, 'No trem'), { timeout: 20_000 }).toContain('Antes do túnel.')

  // O túnel: sem internet, escreve mais e recarrega a página.
  fake.setOffline(true)
  await irPara(page, /^Escrever/)
  await texto(page).click()
  await page.keyboard.press('End')
  await page.keyboard.type(' Dentro do túnel.')
  await expect(page.getByRole('status').first()).toHaveText('Salvo')
  await page.waitForTimeout(1500)
  expect(naNuvem(fake, 'No trem')).not.toContain('Dentro do túnel.')
  await page.reload()
  await irPara(page, /^Escrever/)
  await expect(texto(page)).toContainText('Dentro do túnel.')

  // A internet volta: o que foi escrito no túnel sobe sozinho.
  fake.setOffline(false)
  await expect.poll(() => naNuvem(fake, 'No trem'), { timeout: 30_000 }).toContain('Dentro do túnel.')
})

test('dois aparelhos ao mesmo tempo, cada um numa cena: nada se perde', async ({ page, browser }) => {
  test.setTimeout(120_000)
  const fake = createFakeSupabase()
  await aparelho(page.context(), fake)
  await novoUniverso(page, 'Dois lados')
  await page.keyboard.type('Cena um, do celular.')
  await expect(page.getByRole('status').first()).toHaveText('Salvo')
  await entrar(page)
  await expect.poll(() => naNuvem(fake, 'Dois lados'), { timeout: 20_000 }).toContain('Cena um, do celular.')

  // O computador entra e abre o mesmo universo.
  const pc = await browser.newContext()
  await aparelho(pc, fake)
  const outra = await pc.newPage()
  await outra.goto('/app/')
  await entrar(outra)
  await outra.getByRole('button', { name: /Dois lados/ }).first().click({ timeout: 20_000 })
  await irPara(outra, /^Escrever/)
  await expect(texto(outra)).toContainText('Cena um, do celular.')

  // Ao mesmo tempo: o celular continua a cena um; o computador cria a cena dois.
  await irPara(page, /^Escrever/)
  await texto(page).click()
  await page.keyboard.press('End')
  await page.keyboard.type(' Mais do celular.')
  await outra.getByRole('button', { name: /Nova cena/ }).first().click()
  await texto(outra).click()
  await outra.keyboard.type('Cena dois, do computador.')
  await expect(page.getByRole('status').first()).toHaveText('Salvo')
  await expect(outra.getByRole('status').first()).toHaveText('Salvo')

  // Na nuvem e nos dois aparelhos (ao reabrir): as duas frases.
  await expect.poll(() => naNuvem(fake, 'Dois lados'), { timeout: 40_000 }).toContain('Mais do celular.')
  await expect.poll(() => naNuvem(fake, 'Dois lados'), { timeout: 40_000 }).toContain('Cena dois, do computador.')
  for (const p of [page, outra]) {
    // Recarregar volta ao mesmo universo (como o Android ao reabrir o app).
    await p.reload()
    await irPara(p, /^Escrever/)
    // As duas cenas nos dois aparelhos (a Página mostra uma de cada vez).
    await expect(p.getByText(/cena [12] de 2/)).toBeVisible({ timeout: 20_000 })
    // Os dois vão para a cena dois, para escrever na mesma cena logo abaixo.
    const proxima = p.getByRole('navigation', { name: 'Depois desta cena' }).getByRole('button', { name: /^Próxima cena/ })
    if (await proxima.isVisible()) {
      await expect(texto(p)).toContainText('Mais do celular.')
      await proxima.click()
    }
    await expect(texto(p)).toContainText('Cena dois, do computador.')
  }

  // Os dois na mesma cena, ao mesmo tempo: nenhuma das duas frases some (uma pode virar versão da cena).
  await texto(page).click()
  await page.keyboard.press('Control+End')
  await page.keyboard.type(' Celular por último.')
  await texto(outra).click()
  await outra.keyboard.press('Control+End')
  await outra.keyboard.type(' Computador por último.')
  await expect(page.getByRole('status').first()).toHaveText('Salvo')
  await expect(outra.getByRole('status').first()).toHaveText('Salvo')
  await page.waitForTimeout(3000)
  const tudo = () => JSON.stringify(fake.tables.papirus_universes.filter((r) => String(r.name).startsWith('Dois lados')).map((r) => r.data))
  await expect.poll(tudo, { timeout: 40_000 }).toContain('Celular por último.')
  await expect.poll(tudo, { timeout: 40_000 }).toContain('Computador por último.')
  await pc.close()
})

test('o Oz inteiro no celular: escrever não trava e o texto fica', async ({ page }) => {
  test.setTimeout(120_000)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/app/?exemplo')
  await irPara(page, /^Escrever/)
  await expect(texto(page)).toBeVisible()
  await texto(page).click()
  await page.keyboard.press('Control+End')
  const frase = ' E Dorothy olhou para trás uma última vez.'
  const inicio = Date.now()
  await page.keyboard.type(frase)
  const porLetra = (Date.now() - inicio) / frase.length
  await expect(texto(page)).toContainText(frase.trim())
  await expect(page.getByRole('status').first()).toHaveText('Salvo', { timeout: 20_000 })
  await page.reload()
  await irPara(page, /^Escrever/)
  await expect(texto(page)).toContainText(frase.trim(), { timeout: 20_000 })
  // Bem folgado (aqui dá ~30 ms por letra, com o vaivém do teste): o que importa é não travar.
  expect(porLetra).toBeLessThan(300)
})
