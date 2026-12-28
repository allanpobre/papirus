import type { Browser } from '@playwright/test'
import { abrirMenu, irPara } from './areas.ts'
import { createFakeSupabase, PASSWORD, SERVER } from './fakeSupabase.ts'
import { runPageTour } from './pageTour.ts'
import { expect, test, type Page } from './fixtures.ts'

/** Enquanto não migra para a Nova cara (veja playwright.config.ts). */

type Fake = ReturnType<typeof createFakeSupabase>

async function newPerson(browser: Browser, fake: Fake): Promise<Page> {
  const context = await browser.newContext()
  await context.addInitScript(() => localStorage.setItem('papirus:prefs', JSON.stringify({ tourDone: true, perfil: 'nenhum' })))
  await fake.attach(context)
  return context.newPage()
}

async function signIn(page: Page, email: string) {
  await page.getByRole('button', { name: 'Entrar' }).first().click()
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

test('compartilhar: convidar para editar, as mudanças chegam, o link só lê e o acesso pode ser tirado', async ({ page, browser }) => {
  test.setTimeout(120_000)
  const fake = createFakeSupabase()
  await fake.attach(page.context())

  // Ana escreve e entra na conta.
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Ostria')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await page.getByRole('button', { name: 'Começar a escrever' }).click()
  await page.getByRole('textbox', { name: 'Texto da cena' }).click()
  await page.keyboard.type('Era noite em Ostria.')
  await expect(page.getByRole('status').first()).toHaveText('Salvo')
  await signIn(page, 'ana@exemplo.com')

  // Compartilha: Bia pode editar, e um link de leitura.
  await page.getByRole('button', { name: 'Compartilhar', exact: true }).first().click()
  const share = page.getByRole('dialog', { name: 'Compartilhar' })
  await share.getByRole('tab', { name: /^Convidar pessoas/ }).click()
  await share.getByRole('textbox', { name: 'E-mail de quem convidar' }).fill('Bia@Exemplo.com')
  await share.getByRole('combobox', { name: 'O que pode fazer' }).selectOption('editar')
  await share.getByRole('button', { name: 'Convidar' }).click()
  await expect(share.getByRole('status')).toContainText('Avise bia@exemplo.com')
  await expect(share.getByRole('combobox', { name: 'O que bia@exemplo.com pode fazer' })).toHaveValue('editar')
  await share.getByRole('tab', { name: 'Mandar um link' }).click()
  await share.getByRole('button', { name: 'Criar link de leitura' }).click()
  const bookLink = await share.getByRole('textbox', { name: 'Link de leitura' }).inputValue()
  expect(bookLink).toContain('/ler/?ler=')
  expect(bookLink).toContain('modo=livro')
  // O nome da obra vai no recado, junto com o link.
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await share.getByRole('region', { name: 'Opções do link' }).locator('summary').click()
  await share.getByRole('button', { name: 'Copiar com o título' }).click()
  await expect(share.getByRole('button', { name: 'Copiado' })).toHaveCount(1)
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`Leia “Ostria”:\n${bookLink}`)
  await share.getByRole('radio', { name: 'Universo inteiro' }).click()
  const link = await share.getByRole('textbox', { name: 'Link de leitura' }).inputValue()
  expect(link).toContain('/mundo/?ler=')
  expect(link).not.toContain('modo=livro')
  // O (?) da janela explica cada parte.
  const ajuda = await runPageTour(page, 'Compartilhar')
  expect(ajuda.filter((s) => s.spot).map((s) => s.title)).toEqual(['Dois jeitos', 'O que o link abre', 'Mandar', 'Opções do link', 'Segredos'])
  await share.getByRole('button', { name: 'Fechar' }).click()
  expect(fake.tables.papirus_members).toHaveLength(1)
  // Ao lado da cópia de leitura vai o que a prévia do link mostra no chat.
  await expect.poll(() => (fake.tables.papirus_shares[0].data as { previa?: { livro: string } })?.previa?.livro).toBe('Ostria')

  // Bia entra e acha o universo em "Compartilhados com você".
  const bia = await newPerson(browser, fake)
  await bia.goto('/app/')
  await signIn(bia, 'bia@exemplo.com')
  const shared = bia.getByRole('list', { name: 'Compartilhados com você' })
  await expect(shared).toContainText('compartilhado por ana · pode editar')
  await shared.getByRole('button', { name: /^Ostria compartilhado/ }).click()
  await expect(bia.getByRole('status').filter({ hasText: 'Universo de ana' })).toBeVisible()
  await bia.getByRole('button', { name: 'Escrever' }).click()
  const biaText = bia.getByRole('textbox', { name: 'Texto da cena' })
  await expect(biaText).toContainText('Era noite em Ostria.')
  await biaText.click()
  await bia.keyboard.press('Control+End')
  await bia.keyboard.type(' Bia chegou.')

  // O texto da Bia aparece na tela da Ana, sem recarregar.
  await expect(page.getByRole('textbox', { name: 'Texto da cena' })).toContainText('Bia chegou.', { timeout: 40_000 })

  // Um aviso diz quem mudou, e "Ver o que mudou" abre a lista já nessa mudança, com as palavras que entraram.
  await expect(page.getByText(/^bia mudou a cena/)).toBeVisible({ timeout: 20_000 })
  await page.getByRole('button', { name: 'Ver o que mudou' }).click()
  const mudou = page.getByRole('dialog', { name: 'O que mudou' })
  await expect(mudou).toContainText('bia editou a cena')
  await expect(mudou.locator('ins')).toContainText('Bia chegou.')
  await mudou.getByRole('button', { name: 'Fechar' }).click()
  await expect(mudou).toHaveCount(0)

  // Pelo link, sem conta: lê, mas não escreve.
  const reader = await newPerson(browser, fake)
  const local = new URL(link)
  const resposta = reader.waitForResponse((res) => res.url().includes('rpc/papirus_link_get'))
  await reader.goto(`/app/${local.search}`)
  // Quem lê pelo link não recebe o e-mail do dono: nem na tela, nem nos dados.
  expect(await (await resposta).text()).not.toContain('@exemplo.com')
  await expect(reader.getByRole('status').filter({ hasText: 'pelo link' })).toBeVisible()
  await reader.getByRole('button', { name: 'Escrever' }).click()
  const readerText = reader.getByRole('textbox', { name: 'Texto da cena' })
  await expect(readerText).toContainText('Bia chegou.')
  await expect(readerText).toHaveAttribute('contenteditable', 'false')
  // Quem chega pelo link abre na Página: a lista de cenas fica atrás do botão do canto.
  await reader.getByRole('button', { name: 'Mostrar manuscrito' }).click()
  await reader.getByRole('button', { name: 'Nova cena' }).first().click()
  await expect(reader.getByText('Você está lendo pelo link: aqui nada pode ser mudado.')).toBeVisible()

  // Como livro: o modo leitor, sem a área de trabalho.
  const bookReader = await newPerson(browser, fake)
  // Passa pela página de entrada (a da prévia no chat) e cai no app, com o mesmo código.
  await bookReader.goto(`/ler/${new URL(bookLink).search}`)
  await expect(bookReader).toHaveURL(/\/app\/\?ler=.+modo=livro/)
  // Cena sem título: o leitor vê o número, e não o nome de fábrica.
  await expect(bookReader.getByRole('heading', { name: 'Cena 1' })).toBeVisible()
  await expect(bookReader.getByText('Bia chegou.')).toBeVisible()
  await expect(bookReader.getByRole('navigation', { name: 'Áreas' })).toHaveCount(0)

  // Ana tira o acesso de edição: a Bia fica sabendo.
  await page.getByRole('button', { name: 'Compartilhar', exact: true }).first().click()
  await share.getByRole('tab', { name: /^Convidar pessoas/ }).click()
  await share.getByRole('button', { name: 'Tirar o acesso de bia@exemplo.com' }).click()
  await expect(share.getByText('Ninguém convidado ainda.')).toBeVisible()
  await expect(bia.getByText('Seu acesso a este universo foi tirado.')).toBeVisible({ timeout: 20_000 })

  // Desligar o link: quem abrir depois não lê mais.
  await share.getByRole('tab', { name: 'Mandar um link' }).click()
  await share.getByRole('region', { name: 'Opções do link' }).locator('summary').click()
  await share.getByRole('button', { name: 'Desligar o link' }).click()
  await expect(share.getByRole('button', { name: 'Criar link de leitura' })).toBeVisible()
  const late = await newPerson(browser, fake)
  await late.goto(`/app/${local.search}`)
  await expect(late.getByRole('alert')).toContainText('Este link de leitura foi desligado ou trocado.')
})

/*
 * Compartilhar no celular (390 px): a janela era longa e misturava tudo. São duas abas (o link e as pessoas),
 * o que se usa pouco vem fechado, e um pedido de AU esperando resposta abre a aba das pessoas.
 */
test.describe('Compartilhar no celular', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('duas abas: o link sem passo antes, convidar na outra; pedidos de AU abrem sozinhos', async ({ browser }) => {
    test.setTimeout(150_000)
    const fake = createFakeSupabase()
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
    await context.addInitScript(() => localStorage.setItem('papirus:prefs', JSON.stringify({ tourDone: true, perfil: 'nenhum' })))
    await fake.attach(context)
    const page = await context.newPage()
    await page.goto('/app/')
    await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Ostria')
    await page.getByRole('button', { name: 'Criar universo' }).click()
    await page.getByRole('button', { name: 'Começar a escrever' }).click()
    await page.getByRole('textbox', { name: 'Texto da cena' }).click()
    await page.keyboard.type('Era noite em Ostria.')
    await page.waitForTimeout(900)
    // Com o cursor no texto, o celular troca a barra de baixo pela de formatação: tira o cursor e vai à lista para entrar.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
    await abrirMenu(page)
    await page.getByRole('button', { name: /^Seus universos \(sair de/ }).click()
    await signIn(page, 'ana@exemplo.com')
    await page.getByRole('button', { name: /^Continuar escrevendo Ostria/ }).click()
    /** No celular, Compartilhar fica no pé do "Mais". */
    const abrirCompartilhar = async () => {
      await abrirMenu(page)
      await page.getByRole('button', { name: 'Compartilhar', exact: true }).click()
    }
    await abrirCompartilhar()
    const share = page.getByRole('dialog', { name: 'Compartilhar' })
    const parte = (nome: string) => share.getByRole('region', { name: nome })
    const aberta = (nome: string) => parte(nome).locator('details').evaluate((d) => (d as HTMLDetailsElement).open)

    // Abre em "Mandar um link", sem um passo antes: o que o link abre, e o botão de criar. O resto fica na outra aba.
    await expect(share.getByRole('tab', { name: 'Mandar um link' })).toHaveAttribute('aria-selected', 'true')
    await expect(share.getByRole('radio', { name: 'Livro' })).toBeChecked()
    await expect(share.getByRole('button', { name: 'Criar link de leitura' })).toBeVisible()
    await expect(share.getByRole('textbox', { name: 'E-mail de quem convidar' })).toBeHidden()
    // Só olhar não manda nada para a nuvem.
    expect(fake.tables.papirus_shares).toHaveLength(0)
    await expect(share.getByRole('button', { name: 'Parar de compartilhar' })).toHaveCount(0)

    // Criar o link: Copiar à vista, e o que se usa de vez em quando fechado.
    await share.getByRole('radio', { name: 'Wiki do mundo' }).click()
    await share.getByRole('button', { name: 'Criar link de leitura' }).click()
    await expect(share.getByRole('textbox', { name: 'Link de leitura' })).toHaveValue(/modo=wiki/)
    await expect(share.getByRole('button', { name: 'Copiar', exact: true })).toBeVisible()
    expect(await aberta('Opções do link')).toBe(false)
    expect(await aberta('Segredos')).toBe(false)
    await expect(parte('Segredos')).toContainText('Escondidos de quem só lê')
    // Cada alvo de toque tem altura de dedo, e nada passa da tela.
    for (const alvo of [share.getByRole('tab').first(), parte('Opções do link').locator('summary'), parte('Segredos').locator('summary'), share.locator('.share-mode').first()]) {
      expect((await alvo.boundingBox())!.height).toBeGreaterThanOrEqual(43)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

    // Convidar fica na outra aba, com a explicação do que a pessoa pode fazer.
    await share.getByRole('tab', { name: /^Convidar pessoas/ }).click()
    await expect(share.getByRole('textbox', { name: 'Link de leitura' })).toBeHidden()
    await share.getByRole('combobox', { name: 'O que pode fazer' }).selectOption('editar')
    await expect(share.getByText(/^Escreve junto com você/)).toBeVisible()
    await share.getByRole('textbox', { name: 'E-mail de quem convidar' }).fill('bia@exemplo.com')
    await share.getByRole('button', { name: 'Convidar', exact: true }).click()
    await expect(share.getByRole('list').filter({ hasText: 'bia@exemplo.com' })).toBeVisible()

    // Segredos: vale para as duas abas. Abrir e trocar.
    await parte('Segredos').locator('summary').click()
    await share.getByRole('checkbox', { name: /também vê o que é secreto/ }).click()
    await expect(parte('Segredos')).toContainText('Quem lê também vê')
    await parte('Segredos').locator('summary').click()
    expect(await aberta('Segredos')).toBe(false)
    expect(fake.tables.papirus_shares.map((x) => x.show_secrets)).toEqual([true])

    // Um pedido de AU esperando resposta: a janela já abre na aba das pessoas, com o número.
    const share0 = fake.tables.papirus_shares[0]
    fake.tables.papirus_open_worlds.push({ owner: share0.owner_id, universe_id: share0.universe_id, name: 'Ostria', blurb: '', created_at: new Date().toISOString() })
    fake.tables.papirus_au_requests.push({ owner: share0.owner_id, universe_id: share0.universe_id, requester: '99999999-9999-4999-8999-999999999999', requester_email: 'caio@exemplo.com', message: 'Posso?', status: 'pendente', created_at: new Date().toISOString() })
    await share.getByRole('button', { name: 'Fechar' }).click()
    await abrirCompartilhar()
    await expect(parte('Pedidos de AU pelo perfil')).toContainText('1 pedido esperando')
    expect(await aberta('Pedidos de AU pelo perfil')).toBe(true)
    await expect(share.getByRole('list', { name: 'Pedidos esperando resposta' })).toContainText('caio@exemplo.com')
    await expect(share.getByRole('tab', { name: /^Convidar pessoas/ })).toContainText('1')
    await expect(share.getByRole('tab', { name: /^Convidar pessoas/ })).toHaveAttribute('aria-selected', 'true')

    // O passeio explica as abas, e o balão cabe na tela.
    const ajuda = await runPageTour(page, 'Compartilhar')
    expect(ajuda.map((a) => a.title)).toContain('Dois jeitos')
    await context.close()
  })
})

test('a prévia do link: Compartilhar diz o que falta no livro e leva até lá', async ({ page }) => {
  const fake = createFakeSupabase()
  await fake.attach(page.context())
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Ostria')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await page.getByRole('button', { name: 'Começar a escrever' }).click()
  await page.getByRole('textbox', { name: 'Texto da cena' }).click()
  await page.keyboard.type('Era noite em Ostria.')
  await page.waitForTimeout(900)
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await irPara(page, 'Publicar')
  await page.getByRole('button', { name: 'Criar o livro' }).click()
  const livro = page.getByRole('dialog', { name: /Diagramar/ })
  await livro.getByRole('button', { name: /^Fechar|^Voltar/ }).first().click()
  await abrirMenu(page)
  await page.getByRole('button', { name: /^Seus universos \(sair de/ }).click()
  await signIn(page, 'ana@exemplo.com')
  await page.getByRole('button', { name: /^Continuar escrevendo Ostria/ }).click()
  await abrirMenu(page)
  await page.getByRole('button', { name: 'Compartilhar', exact: true }).click()
  const share = page.getByRole('dialog', { name: 'Compartilhar' })
  await share.getByRole('button', { name: 'Criar link de leitura' }).click()
  await expect(share.getByText('Na prévia do link, falta a capa, a autoria e a sinopse.')).toBeVisible()
  await share.getByRole('button', { name: 'Completar no livro' }).click()
  // A sinopse se escreve ali, sem precisar pôr o livro no perfil, e vai para a prévia.
  await livro.getByText('Folha de rosto', { exact: true }).click()
  await livro.getByRole('textbox', { name: 'Autoria' }).fill('Ana')
  // Mais que isso o arquivo recusa ao abrir.
  await expect(livro.getByRole('textbox', { name: 'Sinopse' })).toHaveAttribute('maxlength', '2000')
  await livro.getByRole('textbox', { name: 'Sinopse' }).fill('Uma luz que não apaga.')
  await expect
    .poll(() => (fake.tables.papirus_shares[0].data as { previa?: { autor: string; sinopse: string } })?.previa, { timeout: 20_000 })
    .toMatchObject({ autor: 'Ana', sinopse: 'Uma luz que não apaga.' })
})

test('com vários livros, o link abre só o escolhido, com o nome e a capa dele na prévia', async ({ page, browser }) => {
  test.setTimeout(90_000)
  const fake = createFakeSupabase()
  await fake.attach(page.context())
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/app/?exemplo=ostria')
  await abrirMenu(page)
  await page.getByRole('button', { name: /^Seus universos \(sair de/ }).click()
  await signIn(page, 'ana@exemplo.com')
  await page.goto('/app/?exemplo=ostria')
  await irPara(page, 'Publicar')
  for (const titulo of ['A Maré', 'O Farol']) {
    await page.getByRole('button', { name: 'Novo livro' }).click()
    await page.getByRole('textbox', { name: 'Título' }).fill(titulo)
    await page.getByRole('button', { name: 'Criar livro' }).click()
  }
  // O Farol acabou de nascer e está aberto: ganha a capa.
  await page.getByRole('list', { name: 'Antes de publicar' }).getByRole('button', { name: 'Diagramar', exact: true }).click()
  const livro = page.getByRole('dialog', { name: /Diagramar/ })
  await livro.getByLabel('Imagem da capa').setInputFiles({
    name: 'capa.png',
    mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAIAAAA2iEnWAAAAEklEQVR4nGNgYGD4z8DAwMAAAA8AAf8k0R0AAAAASUVORK5CYII=', 'base64'),
  })
  await expect(livro.getByRole('img', { name: 'Capa escolhida' })).toBeVisible()
  await livro.getByRole('button', { name: 'Fechar' }).click()

  await abrirMenu(page)
  await page.getByRole('button', { name: 'Compartilhar', exact: true }).click()
  const share = page.getByRole('dialog', { name: 'Compartilhar' })
  await share.getByRole('button', { name: 'Criar link de leitura' }).click()
  const qual = share.getByRole('combobox', { name: /^Qual livro/ })
  await expect(qual.locator('option')).toContainText(['A Maré', 'O Farol', 'Todos os livros'])
  await qual.selectOption({ label: 'O Farol' })
  const campo = share.getByRole('textbox', { name: 'Link de leitura' })
  const link = await campo.inputValue()
  const id = new URL(link).searchParams.get('livro')!
  type Previa = { livros: Record<string, { titulo: string; capa: string | null }> }
  const cartao = () => (fake.tables.papirus_shares[0].data as { previa?: Previa })?.previa?.livros[`l${id.replace(/-/g, '')}`]
  await expect.poll(() => cartao()?.titulo, { timeout: 20_000 }).toBe('O Farol')
  expect(cartao()!.capa).toMatch(/^data:image\/jpeg;base64,/)
  await qual.selectOption({ label: 'Todos os livros' })
  await expect(campo).not.toHaveValue(/livro=(?!&)[0-9a-f]{8}/)

  // Quem recebe vê o livro escolhido, sem conta.
  const leitor = await newPerson(browser, fake)
  await leitor.goto(`/ler/${new URL(link).search}`)
  await expect(leitor.locator('.leitor-app')).toContainText('O Farol')
})
