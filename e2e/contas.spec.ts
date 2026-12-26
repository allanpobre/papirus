import { readFile } from 'node:fs/promises'
import { expect, test, type BrowserContext } from './fixtures.ts'
import { abrirMenu, irPara } from './areas.ts'

const SERVER = 'https://papirus-teste.supabase.co'
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url')
const jwt = (sub: string) => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub, role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 })}.assinatura`

/** Imita o Supabase Auth e a tabela papirus_universes (com o RLS de "só o dono"). */
async function fakeAccounts(context: BrowserContext, rows = new Map<string, Record<string, unknown>>(), net = { down: false }) {
  const user = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@exemplo.com', aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() }
  const cors = { 'access-control-allow-origin': '*' }
  // As outras tabelas (estante, links, mundos abertos) existem e estão vazias.
  await context.route(`${SERVER}/rest/v1/**`, (route) => route.fulfill({ headers: { ...cors, 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }, json: [] }))
  await context.route(`${SERVER}/auth/v1/**`, async (route) => {
    const url = route.request().url()
    if (url.includes('/token')) {
      const body = route.request().postDataJSON() as { password?: string }
      if (body.password !== 'segredo123') return route.fulfill({ status: 400, headers: cors, json: { error: 'invalid_grant', error_description: 'Invalid login credentials', msg: 'Invalid login credentials' } })
      return route.fulfill({ headers: cors, json: { access_token: jwt(user.id), token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'r', user } })
    }
    if (url.includes('/logout')) return route.fulfill({ status: 204, headers: cors, body: '' })
    if (url.includes('/user')) return route.fulfill({ headers: cors, json: user })
    return route.fulfill({ status: 404, headers: cors, json: {} })
  })
  await context.route(`${SERVER}/rest/v1/papirus_universes**`, async (route) => {
    // Sem conexão com o servidor da conta (o app continua funcionando no aparelho).
    if (net.down) return route.abort('failed')
    const req = route.request()
    const url = new URL(req.url())
    const idFilter = url.searchParams.get('id')?.replace('eq.', '')
    if (req.method() === 'GET') {
      const select = (url.searchParams.get('select') ?? '*').split(',')
      const list = [...rows.values()].filter((r) => !idFilter || r.id === idFilter).map((r) => (select[0] === '*' ? r : Object.fromEntries(select.map((c) => [c, r[c]]))))
      const single = (req.headers()['accept'] ?? '').includes('vnd.pgrst.object')
      return route.fulfill({ headers: cors, json: single ? (list[0] ?? null) : list })
    }
    if (req.method() === 'POST') {
      const body = req.postDataJSON() as Record<string, unknown> | Record<string, unknown>[]
      for (const r of Array.isArray(body) ? body : [body]) rows.set(r.id as string, r)
      return route.fulfill({ status: 201, headers: cors, body: '' })
    }
    if (req.method() === 'PATCH') {
      const r = idFilter && rows.get(idFilter)
      if (r) rows.set(idFilter!, { ...r, ...(req.postDataJSON() as object) })
      return route.fulfill({ status: 204, headers: cors, body: '' })
    }
    return route.fulfill({ status: 405, headers: cors, body: '' })
  })
  return rows
}

test('conta opcional: entrar, levar os universos para a nuvem e sair sem perder nada', async ({ page, context }) => {
  const rows = await fakeAccounts(context)
  await page.goto('/app/')
  // Primeira visita: a tela inicial explica e não exige conta.
  await expect(page.getByRole('heading', { name: 'Comece seu primeiro universo' })).toBeVisible()
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Ostria')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await page.getByRole('button', { name: 'Começar a escrever' }).click()
  await expect(page.getByRole('textbox', { name: 'Texto da cena' })).toBeFocused()
  await page.keyboard.type('Era noite em Ostria.')
  await expect(page.getByRole('status').first()).toHaveText('Salvo')

  await page.getByRole('button', { name: 'Entrar' }).click()
  const dialog = page.getByRole('dialog', { name: 'Entrar no Papirus' })
  await dialog.getByRole('textbox', { name: 'Endereço do projeto' }).fill(SERVER)
  await dialog.getByRole('textbox', { name: 'Chave pública (anon key)' }).fill('eyJ.chave-de-teste')
  await dialog.getByRole('button', { name: 'Pronto' }).click()
  await dialog.getByRole('textbox', { name: 'E-mail' }).fill('ana@exemplo.com')
  await dialog.getByLabel('Senha').fill('errada1')
  await dialog.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(dialog.getByRole('alert')).toHaveText('E-mail ou senha não conferem.')
  await dialog.getByLabel('Senha').fill('segredo123')
  await dialog.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Sua conta' })).toContainText('ana@exemplo.com')
  await page.getByRole('dialog', { name: 'Sua conta' }).getByRole('button', { name: 'Fechar' }).click()

  // O universo aberto sobe sozinho depois de salvo.
  await page.keyboard.press('End')
  await page.getByRole('textbox', { name: 'Texto da cena' }).click()
  await page.keyboard.type(' Kael esperava.')
  await expect.poll(() => rows.size, { timeout: 15_000 }).toBe(1)
  await expect.poll(() => JSON.stringify([...rows.values()][0].data), { timeout: 15_000 }).toContain('Kael esperava')

  // Na biblioteca, o lado da nuvem está igual ao deste aparelho.
  await page.getByTitle('Trocar de universo').first().click()
  await expect(page.getByText(/na nuvem: igual/)).toBeVisible()

  // Sair não apaga nada deste navegador.
  await page.getByRole('button', { name: 'Conta: ana@exemplo.com' }).click()
  // Sem ter entrado na Comunidade, a parte da conta já aparece direto, sem abas.
  await page.getByRole('button', { name: 'Sair da conta' }).click()
  // Volta para a apresentação; o app abre de novo sem conta.
  await expect(page).not.toHaveURL(/\/app\/$/)
  await page.goto('/app/')
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Continuar escrevendo Ostria/ })).toBeVisible()
})

test('entrar na conta de dentro de um universo leva também os outros, sem passar pela Casa', async ({ page, context }) => {
  const rows = await fakeAccounts(context)
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Ostria')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await page.getByRole('button', { name: 'Ostria: trocar de universo' }).click()
  await page.getByRole('button', { name: 'Novo universo' }).click()
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Varn')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await page.getByRole('button', { name: 'Entrar' }).click()
  const dialog = page.getByRole('dialog', { name: 'Entrar no Papirus' })
  await dialog.getByRole('textbox', { name: 'Endereço do projeto' }).fill(SERVER)
  await dialog.getByRole('textbox', { name: 'Chave pública (anon key)' }).fill('eyJ.chave-de-teste')
  await dialog.getByRole('button', { name: 'Pronto' }).click()
  await dialog.getByRole('textbox', { name: 'E-mail' }).fill('ana@exemplo.com')
  await dialog.getByLabel('Senha').fill('segredo123')
  await dialog.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect.poll(() => [...rows.values()].map((r) => r.name).sort()).toEqual(['Ostria', 'Varn'])
})

test('duplas: a cópia antiga vira versão guardada dentro do universo, e na nuvem fica um só', async ({ page, context }) => {
  const rows = await fakeAccounts(context)
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Ostria')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await page.getByRole('button', { name: 'Começar a escrever' }).click()
  await expect(page.getByRole('textbox', { name: 'Texto da cena' })).toBeFocused()
  await page.keyboard.type('Era noite em Ostria.')
  await expect(page.getByRole('status').first()).toHaveText('Salvo')

  // Como as versões antigas faziam: a cada conflito, a cópia da nuvem virava outro universo, "Nome (versão da nuvem)".
  await irPara(page, /Ajustes e dados/)
  await page.getByRole('navigation', { name: 'Categorias dos ajustes' }).getByRole('button', { name: 'Dados e backup' }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: /Baixar backup/ }).first().click()
  const file = JSON.parse(await readFile(await (await download).path(), 'utf8')) as { universe: { id: string; name: string } }
  file.universe = { ...file.universe, id: '99999999-9999-4999-8999-999999999999', name: 'Ostria (versão da nuvem)' }
  await page.getByTitle('Trocar de universo').first().click()
  await page.locator('input[type=file][accept*="json"]').first().setInputFiles({ name: 'copia.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) })
  await expect(page.getByRole('navigation', { name: 'Áreas' })).toBeVisible()

  // Na lista: um item só, com a cópia dentro dele como versão guardada.
  await page.getByTitle('Trocar de universo').first().click()
  const list = page.getByRole('list', { name: 'Universos', exact: true })
  await expect(list.locator('> li')).toHaveCount(1)
  await expect(list.locator('> li .library-name')).toHaveText('Ostria')
  await list.getByText('1 versão guardada').click()
  const versions = page.getByRole('list', { name: 'Versões guardadas de Ostria' })
  await expect(versions.getByRole('listitem')).toHaveCount(1)
  await expect(versions).toContainText('versão da nuvem')

  // Com a conta, só o universo sobe: na nuvem, um registro. A dupla mostra os dois lados iguais.
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Entrar no Papirus' })
  await dialog.getByRole('textbox', { name: 'Endereço do projeto' }).fill(SERVER)
  await dialog.getByRole('textbox', { name: 'Chave pública (anon key)' }).fill('eyJ.chave-de-teste')
  await dialog.getByRole('button', { name: 'Pronto' }).click()
  await dialog.getByRole('textbox', { name: 'E-mail' }).fill('ana@exemplo.com')
  await dialog.getByLabel('Senha').fill('segredo123')
  await dialog.getByRole('button', { name: 'Entrar', exact: true }).click()
  await page.getByRole('dialog', { name: 'Sua conta' }).getByRole('button', { name: 'Fechar' }).click()
  const pair = page.getByRole('group', { name: 'Onde está Ostria' })
  await expect(pair).toContainText('igual', { timeout: 15_000 })
  expect([...rows.values()].map((r) => r.name)).toEqual(['Ostria'])

  // A versão aberta e mexida continua só neste aparelho.
  await page.getByRole('list', { name: 'Versões guardadas de Ostria' }).getByRole('button', { name: 'Abrir' }).click()
  await irPara(page, /^Escrever/)
  await page.getByRole('textbox', { name: 'Texto da cena' }).click()
  await page.keyboard.type(' Só na versão.')
  await expect(page.getByRole('status').first()).toHaveText('Salvo')
  await page.waitForTimeout(1500)
  expect(rows.size).toBe(1)
  expect(JSON.stringify([...rows.values()][0].data)).not.toContain('Só na versão')

  // Apagar a versão não mexe no universo.
  await page.getByTitle('Trocar de universo').first().click()
  await page.getByRole('list', { name: 'Universos', exact: true }).getByText('1 versão guardada').click()
  await page.getByRole('list', { name: 'Versões guardadas de Ostria' }).getByRole('button', { name: 'Apagar esta versão' }).click()
  await page.getByRole('button', { name: 'Apagar versão' }).click()
  await expect(page.getByRole('button', { name: /^Continuar escrevendo Ostria/ })).toBeVisible()
  await expect(page.getByText('versão guardada')).toHaveCount(0)
  expect([...rows.values()].filter((r) => !r.deleted).map((r) => r.name)).toEqual(['Ostria'])
})

test('duplas: arrumar os repetidos deixa um universo e um só na nuvem; importar o mesmo livro pergunta', async ({ page, context }) => {
  const rows = new Map<string, Record<string, unknown>>()
  await fakeAccounts(context, rows)
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Ostria')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await page.getByRole('button', { name: 'Começar a escrever' }).click()
  await expect(page.getByRole('textbox', { name: 'Texto da cena' })).toBeFocused()
  await page.keyboard.type('Era noite em Ostria.')
  await expect(page.getByRole('status').first()).toHaveText('Salvo')
  await irPara(page, /Ajustes e dados/)
  await page.getByRole('navigation', { name: 'Categorias dos ajustes' }).getByRole('button', { name: 'Dados e backup' }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: /Baixar backup/ }).first().click()
  const file = JSON.parse(await readFile(await (await download).path(), 'utf8')) as { schemaVersion: number; universe: { id: string; name: string; description: string; updatedAt: string } }
  const u = file.universe

  // Na conta, como as versões antigas deixaram: o universo e uma "versão da nuvem" que subiu como outro universo.
  const row = (universe: typeof u) => ({ user_id: '11111111-1111-4111-8111-111111111111', id: universe.id, name: universe.name, words: 4, data: { schemaVersion: file.schemaVersion, revision: 0, universe }, updated_at: universe.updatedAt, deleted: false })
  const copy = { ...u, id: '99999999-9999-4999-8999-999999999999', name: 'Ostria (versão da nuvem)', description: 'a que estava na nuvem', updatedAt: new Date(Date.parse(u.updatedAt) - 3 * 86400000).toISOString() }
  rows.set(u.id, row(u))
  rows.set(copy.id, row(copy))

  await page.getByTitle('Trocar de universo').first().click()
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Entrar no Papirus' })
  await dialog.getByRole('textbox', { name: 'Endereço do projeto' }).fill(SERVER)
  await dialog.getByRole('textbox', { name: 'Chave pública (anon key)' }).fill('eyJ.chave-de-teste')
  await dialog.getByRole('button', { name: 'Pronto' }).click()
  await dialog.getByRole('textbox', { name: 'E-mail' }).fill('ana@exemplo.com')
  await dialog.getByLabel('Senha').fill('segredo123')
  await dialog.getByRole('button', { name: 'Entrar', exact: true }).click()
  await page.getByRole('dialog', { name: 'Sua conta' }).getByRole('button', { name: 'Fechar' }).click()

  // A cópia desce e já aparece dentro do universo; como ela ainda está na nuvem, há o que arrumar.
  const card = page.getByRole('region', { name: 'Livros repetidos' })
  await expect(card).toContainText('Um livro aparece mais de uma vez.', { timeout: 15_000 })
  await expect(page.getByRole('list', { name: 'Universos', exact: true }).locator('> li')).toHaveCount(1)
  await card.getByRole('button', { name: 'Arrumar' }).click()
  const tidy = page.getByRole('dialog', { name: 'Arrumar repetidos' })
  await expect(tidy.getByRole('heading', { name: 'Ostria: 2 versões encontradas' })).toBeVisible()
  const options = tidy.getByRole('radiogroup', { name: 'Qual é o universo de Ostria' }).getByRole('radio')
  await expect(options).toHaveCount(2)
  // A mais recente vem marcada; aqui, a boa é a outra (a que estava na nuvem).
  await expect(options.first()).toBeChecked()
  await options.nth(1).check()
  await tidy.getByRole('button', { name: 'Guardar as outras como versões' }).click()
  await expect(tidy.getByRole('status')).toHaveText('Tudo arrumado: um universo por livro.')
  await tidy.getByRole('button', { name: 'Fechar' }).click()

  // Na nuvem, um só: o universo (com o mesmo id de sempre) agora com o conteúdo escolhido; a cópia saiu.
  await expect.poll(() => (rows.get(copy.id) as { deleted: boolean }).deleted, { timeout: 15_000 }).toBe(true)
  await expect.poll(() => JSON.stringify(rows.get(u.id)!.data), { timeout: 15_000 }).toContain('a que estava na nuvem')
  expect([...rows.values()].filter((r) => !r.deleted).map((r) => r.id)).toEqual([u.id])
  await expect(page.getByRole('region', { name: 'Livros repetidos' })).toHaveCount(0)
  await expect(page.getByRole('group', { name: 'Onde está Ostria' })).toContainText('igual', { timeout: 15_000 })
  const list = page.getByRole('list', { name: 'Universos', exact: true })
  await list.getByText('1 versão guardada').click()
  const versions = page.getByRole('list', { name: 'Versões guardadas de Ostria' })
  await expect(versions.getByRole('listitem')).toHaveCount(1)
  await expect(versions).toContainText('versão anterior')

  // Importar o backup do mesmo livro pergunta, em vez de criar "Ostria (importado)".
  await page.locator('input[type=file][accept*="json"]').first().setInputFiles({ name: 'ostria.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) })
  const ask = page.getByRole('dialog', { name: 'Este universo já está aqui' })
  await expect(ask).toContainText('O backup é de “Ostria”')
  await ask.getByRole('button', { name: 'Guardar como versão' }).click()
  await expect(page.getByText('O backup ficou guardado como versão de “Ostria”.')).toBeVisible()
  await expect(list.locator('> li')).toHaveCount(1)
  await expect(list.getByText('2 versões guardadas')).toBeVisible()
  await expect(versions).toContainText('backup importado')
  expect([...rows.values()].filter((r) => !r.deleted).map((r) => r.id)).toEqual([u.id])

  // Aberta, a versão diz o que é; "Ficar com esta versão" troca e abre o universo já com ela.
  await versions.getByRole('listitem').filter({ hasText: 'backup importado' }).getByRole('button', { name: 'Abrir' }).click()
  const banner = page.getByRole('status').filter({ hasText: 'Versão guardada' })
  await expect(banner).toContainText('backup importado')
  await banner.getByRole('button', { name: 'Ficar com esta versão' }).click()
  await page.getByRole('button', { name: 'Ficar com esta', exact: true }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Versão guardada' })).toHaveCount(0)
  await expect(page.getByRole('navigation', { name: 'Áreas' })).toBeVisible()
  // O universo voltou a ser o do backup (sem a descrição da cópia), e sobe para a mesma dupla.
  await expect.poll(() => JSON.stringify(rows.get(u.id)!.data), { timeout: 20_000 }).not.toContain('a que estava na nuvem')
  expect([...rows.values()].filter((r) => !r.deleted).map((r) => r.id)).toEqual([u.id])
})

/** O texto de uma cena como o outro aparelho o grava na nuvem (o documento e a versão em texto puro). */
const cenaComTexto = (titulo: string, texto: string) => ({ title: titulo, text: texto, doc: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: texto }] }] } })

test('duplas: mudou dos dois lados; junta sozinho quando não se cruzam e pergunta quando é a mesma cena', async ({ page, context }) => {
  test.setTimeout(90_000)
  const rows = new Map<string, Record<string, unknown>>()
  const net = { down: false }
  await fakeAccounts(context, rows, net)
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Ostria')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await page.getByRole('button', { name: 'Começar a escrever' }).click()
  await expect(page.getByRole('textbox', { name: 'Texto da cena' })).toBeFocused()
  await page.keyboard.type('Era noite em Ostria.')
  await expect(page.getByRole('status').first()).toHaveText('Salvo')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Entrar no Papirus' })
  await dialog.getByRole('textbox', { name: 'Endereço do projeto' }).fill(SERVER)
  await dialog.getByRole('textbox', { name: 'Chave pública (anon key)' }).fill('eyJ.chave-de-teste')
  await dialog.getByRole('button', { name: 'Pronto' }).click()
  await dialog.getByRole('textbox', { name: 'E-mail' }).fill('ana@exemplo.com')
  await dialog.getByLabel('Senha').fill('segredo123')
  await dialog.getByRole('button', { name: 'Entrar', exact: true }).click()
  await page.getByRole('dialog', { name: 'Sua conta' }).getByRole('button', { name: 'Fechar' }).click()
  await expect.poll(() => rows.size, { timeout: 15_000 }).toBe(1)
  const id = [...rows.keys()][0]
  type Cloud = { scenes: Record<string, unknown>[]; updatedAt: string }
  const inCloud = () => (rows.get(id)!.data as { universe: Cloud }).universe
  /** O outro aparelho grava na nuvem. */
  const otherDevice = (change: (u: Cloud) => Cloud) => {
    const row = rows.get(id)!
    const universe = { ...change(inCloud()), updatedAt: new Date(Date.now() + 60_000).toISOString() }
    rows.set(id, { ...row, data: { ...(row.data as object), universe }, updated_at: universe.updatedAt })
  }
  /** Este aparelho escreve na cena, sem conexão com a conta, e volta para a lista. */
  const writeOffline = async (text: string) => {
    net.down = true
    await page.getByRole('button', { name: /^Continuar escrevendo Ostria/ }).click()
    await irPara(page, /^Escrever/)
    await page.getByRole('textbox', { name: 'Texto da cena' }).click()
    await page.keyboard.press('Control+End')
    await page.keyboard.type(text)
    await expect(page.getByRole('status').first()).toHaveText('Salvo')
    await page.getByTitle('Trocar de universo').first().click()
    await expect(page.getByRole('button', { name: /^Continuar escrevendo Ostria/ })).toBeVisible()
  }
  /**
   * Fecha o app ainda sem conexão e só abre de novo com ela. Com a conexão de volta antes de fechar, o envio que o
   * universo recém-fechado ainda tentava passava às vezes, e juntava os dois lados antes da pergunta.
   */
  const reopenOnline = async () => {
    const url = page.url()
    await page.goto('about:blank')
    net.down = false
    await page.goto(url)
  }
  await page.getByTitle('Trocar de universo').first().click()
  await expect(page.getByText(/na nuvem: igual/)).toBeVisible({ timeout: 15_000 })

  // 1. Aqui, a cena; no outro aparelho, uma cena nova. Não se cruzam: o app junta sozinho.
  await writeOffline(' Kael esperava.')
  otherDevice((u) => ({ ...u, scenes: [...u.scenes, { ...u.scenes[0], id: '77777777-7777-4777-8777-777777777777', title: 'Cena do outro aparelho', order: 1 }] }))
  await reopenOnline()
  await expect(page.getByText('Juntei o que mudou aqui e em outro aparelho em 1 universo.')).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText(/na nuvem: igual/)).toBeVisible()
  expect(JSON.stringify(inCloud())).toContain('Kael esperava')
  expect(inCloud().scenes.map((s) => s.title)).toContain('Cena do outro aparelho')
  await expect(page.getByText(/vers(ão|ões) guardada/)).toHaveCount(0)

  // 1b. A mesma cena, mas campos diferentes (aqui o texto, lá o nome): junta sozinho, sem perguntar nem criar cópia.
  await writeOffline(' A lua subiu.')
  otherDevice((u) => ({ ...u, scenes: u.scenes.map((s, i) => (i === 0 ? { ...s, title: 'A chegada (nome novo)' } : s)) }))
  await reopenOnline()
  await expect(page.getByText('Juntei o que mudou aqui e em outro aparelho em 1 universo.')).toBeVisible({ timeout: 15_000 })
  await expect(page.getByRole('group', { name: 'Duas versões de Ostria' })).toHaveCount(0)
  expect(JSON.stringify(inCloud())).toContain('A lua subiu')
  expect(inCloud().scenes.map((s) => s.title)).toContain('A chegada (nome novo)')
  expect(inCloud().scenes.map((s) => s.title).some((t) => String(t).includes('(versão de'))).toBe(false)

  // 2. O mesmo texto mudou dos dois lados: nada é enviado nem recebido, e a dupla pergunta.
  await writeOffline(' Mira também.')
  otherDevice((u) => ({ ...u, scenes: u.scenes.map((s, i) => (i === 0 ? { ...s, ...cenaComTexto('A chegada, pelo outro aparelho', 'Era noite em Ostria. Ela.') } : s)) }))
  await reopenOnline()
  const ask = page.getByRole('group', { name: 'Duas versões de Ostria' })
  await expect(ask).toContainText('Este universo mudou aqui e em outro aparelho', { timeout: 15_000 })
  await expect(ask).toContainText('Mudou dos dois lados: “A chegada, pelo outro aparelho”.')
  await expect(page.getByRole('group', { name: 'Onde está Ostria' })).toContainText('diferente')
  expect(JSON.stringify(inCloud())).not.toContain('Mira também')
  await expect(ask.getByRole('button', { name: 'Juntar as duas' })).toBeVisible()

  // "Ficar com a da nuvem": a deste aparelho fica guardada como versão; a nuvem não muda.
  await ask.getByRole('button', { name: 'Ficar com a da nuvem' }).click()
  await expect(page.getByText('“Ostria” ficou com a versão da nuvem. A deste aparelho está guardada como versão.')).toBeVisible()
  await expect(page.getByRole('group', { name: 'Duas versões de Ostria' })).toHaveCount(0)
  await expect(page.getByRole('group', { name: 'Onde está Ostria' })).toContainText('igual', { timeout: 15_000 })
  await page.getByRole('list', { name: 'Universos', exact: true }).getByText('1 versão guardada').click()
  await expect(page.getByRole('list', { name: 'Versões guardadas de Ostria' })).toContainText('versão anterior')
  expect(JSON.stringify(inCloud())).not.toContain('Mira também')
  expect(rows.size).toBe(1)

  // 3. De novo o mesmo texto dos dois lados, e agora "Juntar as duas": fica o daqui, e o da nuvem vira uma versão da cena
  // (em Versões), não uma cena nova ao lado.
  await writeOffline(' Soou um sino.')
  otherDevice((u) => ({ ...u, scenes: u.scenes.map((s, i) => (i === 0 ? { ...s, ...cenaComTexto(String(s.title), 'Era noite em Ostria. Tocou o sino.') } : s)) }))
  await reopenOnline()
  const ask3 = page.getByRole('group', { name: 'Duas versões de Ostria' })
  await expect(ask3).toBeVisible({ timeout: 15_000 })
  await ask3.getByRole('button', { name: /^Juntar as duas/ }).click()
  await expect(page.getByText(/Juntei as duas versões de “Ostria”\..*ficou guardado nas Versões da cena/)).toBeVisible()
  await expect.poll(() => JSON.stringify(inCloud()), { timeout: 15_000 }).toContain('Soou um sino')
  const cenas = inCloud().scenes as { title: string; versions: { name: string; doc: unknown }[] }[]
  expect(cenas.some((c) => c.title.includes('(versão de'))).toBe(false)
  expect(cenas[0].versions.some((v) => v.name.startsWith('Versão de outro aparelho') && JSON.stringify(v.doc).includes('Tocou o sino'))).toBe(true)
})

test.describe('dupla com dois lados diferentes, no celular', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('está claro qual é qual e o que cada escolha faz; sem sinal avisa e nada se perde', async ({ page, context }) => {
    test.setTimeout(120_000)
    const rows = new Map<string, Record<string, unknown>>()
    const net = { down: false }
    await fakeAccounts(context, rows, net)
    /** No celular, a lista de universos fica no "Mais". */
    const paraALista = async () => {
      // Com o cursor no texto, o celular troca a barra de baixo pela de formatação: tira o cursor.
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
      await abrirMenu(page)
      await page.getByRole('button', { name: /^Seus universos \(sair de/ }).click()
    }
    await page.goto('/app/')
    await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Ostria')
    await page.getByRole('button', { name: 'Criar universo' }).click()
    await page.getByRole('button', { name: 'Começar a escrever' }).click()
    await page.getByRole('textbox', { name: 'Texto da cena' }).click()
    await page.keyboard.type('Era noite em Ostria.')
    await page.waitForTimeout(900)
    await paraALista()
    await page.getByRole('button', { name: 'Entrar', exact: true }).first().click()
    const dialog = page.getByRole('dialog', { name: 'Entrar no Papirus' })
    await dialog.getByRole('textbox', { name: 'Endereço do projeto' }).fill(SERVER)
    await dialog.getByRole('textbox', { name: 'Chave pública (anon key)' }).fill('eyJ.chave-de-teste')
    await dialog.getByRole('button', { name: 'Pronto' }).click()
    await dialog.getByRole('textbox', { name: 'E-mail' }).fill('ana@exemplo.com')
    await dialog.getByLabel('Senha').fill('segredo123')
    await dialog.getByRole('button', { name: 'Entrar', exact: true }).click()
    await page.getByRole('dialog', { name: 'Sua conta' }).getByRole('button', { name: 'Fechar' }).click()
    await expect.poll(() => rows.size, { timeout: 15_000 }).toBe(1)
    const id = [...rows.keys()][0]
    type Cloud = { scenes: Record<string, unknown>[]; updatedAt: string }
    const inCloud = () => (rows.get(id)!.data as { universe: Cloud }).universe
    const otherDevice = (change: (u: Cloud) => Cloud) => {
      const row = rows.get(id)!
      const universe = { ...change(inCloud()), updatedAt: new Date(Date.now() + 60_000).toISOString() }
      rows.set(id, { ...row, data: { ...(row.data as object), universe }, updated_at: universe.updatedAt })
    }
    await expect(page.getByText(/na nuvem: igual/).first()).toBeVisible({ timeout: 15_000 })

    // Sem sinal, escreve aqui; e, no outro aparelho, a mesma cena muda de nome.
    net.down = true
    await page.getByRole('button', { name: /^Continuar escrevendo Ostria/ }).click()
    await irPara(page, /^Escrever/)
    await page.getByRole('textbox', { name: 'Texto da cena' }).click()
    await page.keyboard.press('Control+End')
    await page.keyboard.type(' Mira também.')
    await page.waitForTimeout(900)
    await paraALista()
    await expect(page.getByRole('button', { name: /^Continuar escrevendo Ostria/ })).toBeVisible()
    otherDevice((u) => ({ ...u, scenes: u.scenes.map((x, i) => (i === 0 ? { ...x, ...cenaComTexto('A chegada, pelo outro aparelho', 'Era noite em Ostria. Ela.') } : x)) }))
    net.down = false
    await page.reload()

    // Qual é qual: cada lado com o nome, a hora, as palavras e o que mudou.
    const ask = page.getByRole('group', { name: 'Duas versões de Ostria' })
    await expect(ask).toBeVisible({ timeout: 15_000 })
    await ask.scrollIntoViewIfNeeded()
    const aqui = ask.locator('.pair-conflict-side').nth(0)
    const nuvem = ask.locator('.pair-conflict-side').nth(1)
    await expect(aqui).toContainText('Neste aparelho')
    await expect(aqui).toContainText('6 palavras')
    await expect(aqui).toContainText('1 cena mudou')
    await expect(nuvem).toContainText('Na nuvem (outro aparelho)')
    await expect(nuvem).toContainText('5 palavras')
    await expect(ask).toContainText('Mudou dos dois lados: “A chegada, pelo outro aparelho”.')
    // O que cada escolha faz, escrito no próprio botão.
    await expect(ask).toContainText('Nada foi apagado nem enviado')
    await expect(ask.getByRole('button', { name: /^Juntar as duas/ })).toContainText('Fica o que mudou nos dois lados')
    await expect(ask.getByRole('button', { name: /^Ficar com a deste aparelho/ })).toContainText('A nuvem passa a ter esta. A que estava na nuvem fica guardada aqui, como versão.')
    await expect(ask.getByRole('button', { name: /^Ficar com a da nuvem/ })).toContainText('Este aparelho passa a ter a da nuvem. A que estava aqui fica guardada como versão.')
    // No celular: os dois lados um embaixo do outro, escolhas de largura inteira e com altura de dedo; nada passa da tela.
    const caixa = async (l: ReturnType<typeof ask.locator>) => (await l.boundingBox())!
    const [a, n, c] = [await caixa(aqui), await caixa(nuvem), await caixa(ask)]
    expect(n.y).toBeGreaterThan(a.y + a.height - 1)
    expect(Math.abs(a.width - n.width)).toBeLessThan(2)
    for (const b of await ask.getByRole('button').all()) {
      const r = (await b.boundingBox())!
      expect(r.height).toBeGreaterThanOrEqual(43)
      expect(r.width).toBeGreaterThan(c.width * 0.8)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

    // Sem sinal na hora de escolher: avisa, e as duas versões continuam lá.
    net.down = true
    await ask.getByRole('button', { name: /^Ficar com a deste aparelho/ }).click()
    await expect(page.getByRole('alert').filter({ hasText: 'Não deu para resolver “Ostria”' })).toBeVisible()
    await expect(ask).toBeVisible()
    expect(JSON.stringify(inCloud())).not.toContain('Mira também')

    // Com sinal: fica a deste aparelho, a nuvem passa a ter, e a da nuvem fica guardada.
    net.down = false
    await ask.getByRole('button', { name: /^Ficar com a deste aparelho/ }).click()
    await expect(page.getByText('“Ostria” ficou com a versão deste aparelho. A da nuvem está guardada como versão.')).toBeVisible()
    await expect(page.getByRole('group', { name: 'Duas versões de Ostria' })).toHaveCount(0)
    await expect.poll(() => JSON.stringify(inCloud()), { timeout: 15_000 }).toContain('Mira também')
    await page.getByRole('list', { name: 'Universos', exact: true }).getByText('1 versão guardada').click()
    const versoes = page.getByRole('list', { name: 'Versões guardadas de Ostria' })
    await expect(versoes).toContainText('5 palavras')
    // "Ficar com esta versão" diz o que vai acontecer antes de fazer.
    await versoes.getByRole('button', { name: 'Ficar com esta versão' }).click()
    await expect(page.getByText('Trocar o universo por esta versão? O que está no universo agora fica guardado como versão.')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  })
})
