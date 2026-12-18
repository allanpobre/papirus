import { expect, test, type Page } from './fixtures.ts'
import { fecharModos, irPara, verModos } from './areas.ts'

/*
 * O modo Organizar: "Para arrumar" (os avisos em grupos) e "Completar" (as fichas em rascunho, uma por vez).
 * A fila começa pelas fichas só com o nome e pelas mais citadas, lembra de onde parou e deixa desfazer.
 */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

// Duas fichas só com o nome (Zeca tem mais ligações: vem primeiro) e a ligação de Zeca com a Mira, que já existe na Ostria.
const soNome = {
  formato: 'papirus-mundo',
  versao: 1,
  fichas: [
    { nome: 'Casa Torta', tipo: 'lugar' },
    { nome: 'Zeca', tipo: 'personagem' },
  ],
  ligacoes: [
    { de: 'Zeca', para: 'Casa Torta', tipo: 'mora em' },
    { de: 'Zeca', para: 'Mira', tipo: 'amigo de' },
  ],
}

async function trazerSoNome(page: Page) {
  await page.getByRole('region', { name: /mundo/ }).getByRole('button', { name: 'Trazer de outro app' }).click()
  const janela = page.getByRole('region', { name: 'Trazer de outro app' })
  await janela.locator('input[type=file]').setInputFiles({ name: 'mundo.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(soNome)) })
  await janela.getByRole('button', { name: 'Trazer o mundo' }).click()
  // No Completo, trazer leva ao Para arrumar, com o resumo do que chegou num cartão.
  await expect(page.getByRole('heading', { name: 'Para arrumar' })).toBeVisible()
  await expect(page.getByRole('status', { name: 'Chegou do arquivo' })).toContainText('2 fichas novas')
}


test('Para arrumar mostra o que falta e o Completar leva as fichas uma por vez: Pronta, Desfazer, Pular, Está bom assim e retomar', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await page.getByRole('navigation', { name: 'Áreas' }).first().waitFor()
  await trazerSoNome(page)

  await irPara(page, 'Organizar')
  await expect(page.getByRole('heading', { name: 'Para arrumar' })).toBeVisible()
  await expect(page.getByText('2 fichas nasceram só com o nome')).toBeVisible()
  // A Ostria já tem 4 fichas em rascunho, todas com alguma coisa escrita.
  await expect(page.getByText('4 fichas em rascunho')).toBeVisible()

  // "Revisar" nas só com o nome leva ao Completar: a mais citada (Zeca) primeiro.
  await page.locator('[data-group="nome"]').getByRole('button', { name: /Revisar|Começar/ }).click()
  // O contador é por etapa (as 2 só com o nome vêm primeiro) e diz também onde está na fila toda.
  await expect(page.locator('.complete-count')).toHaveText('Só com o nome: 1 de 2')
  await expect(page.locator('.complete-total')).toHaveText('fila: 1 de 6')
  await expect(page.getByRole('heading', { name: 'Zeca' })).toBeVisible()
  await expect(page.locator('.complete-tier')).toHaveText('Só com o nome')
  await expect(page.getByRole('region', { name: 'O que já se sabe' })).toContainText('amigo de')

  // Uma frase e "Pronta": a ficha guarda o texto e a fila passa para a próxima.
  const frase = page.getByRole('textbox', { name: 'Uma frase sobre esta ficha' })
  await frase.fill('Um moleque do porto.')
  await page.getByRole('button', { name: 'Pronta', exact: true }).click()
  await expect(page.locator('.complete-count')).toHaveText('Só com o nome: 2 de 2')
  await expect(page.getByRole('heading', { name: 'Casa Torta' })).toBeVisible()

  // Desfazer volta para o Zeca, com a frase que foi escrita.
  // (O aviso de "Mundo trazido" também tem um Desfazer: este é o da fila.)
  await page.locator('.complete-bar').getByRole('button', { name: 'Desfazer' }).click()
  await expect(page.locator('.complete-count')).toHaveText('Só com o nome: 1 de 2')
  await expect(page.getByRole('heading', { name: 'Zeca' })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Uma frase sobre esta ficha' })).toHaveValue('Um moleque do porto.')

  // Pular deixa para depois; "Está bom assim" tira da fila sem marcar como pronta.
  await page.getByRole('button', { name: 'Pular' }).click()
  await expect(page.getByRole('heading', { name: 'Casa Torta' })).toBeVisible()
  // ("Quase pronta" e "Está bom assim" ficam no "Mais", para a barra de baixo ter só o essencial.)
  await page.getByRole('button', { name: 'Mais', exact: true }).click()
  await page.getByRole('button', { name: 'Está bom assim' }).click()
  await expect(page.locator('.complete-count')).toHaveText('Em rascunho: 1 de 4')

  // Sair e voltar retoma: a Casa Torta saiu, o Zeca (pulado) foi para o fim; sobram as 4 do exemplo e o Zeca.
  await page.getByRole('navigation', { name: 'Áreas' }).getByRole('button', { name: 'Para arrumar' }).click()
  await expect(page.getByText('5 fichas em rascunho')).toBeVisible()
  await expect(page.getByText(/nasceram só com o nome|nasceu só com o nome/)).toHaveCount(0)
  await page.locator('[data-group="rascunho"]').getByRole('button', { name: /Revisar|Começar/ }).click()
  // As 4 do exemplo primeiro; o Zeca, que foi pulado, fica para o fim ("Puladas antes").
  await expect(page.locator('.complete-count')).toHaveText('Em rascunho: 1 de 4')
  await expect(page.locator('.complete-total')).toHaveText('fila: 1 de 5')
  await expect(page.getByRole('heading', { name: 'Zeca' })).toHaveCount(0)
})

test('filtrar por tipo: ao zerar o tipo, o seletor continua nele e há um caminho de volta para todos', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await page.getByRole('navigation', { name: 'Áreas' }).first().waitFor()
  await irPara(page, 'Organizar')
  await page.locator('[data-group="rascunho"]').getByRole('button', { name: /Revisar|Começar/ }).click()
  await expect(page.locator('.complete-count')).toHaveText('Em rascunho: 1 de 4')
  // Os filtros ficam fechados (para a frase subir): abre o "Filtrar".
  await page.locator('.complete-filters > summary').click()
  const filtro = page.getByRole('combobox', { name: 'Só fichas de um tipo' })
  await filtro.selectOption({ label: 'Lugar (1)' })
  await expect(page.locator('.complete-count')).toHaveText('Em rascunho: 1 de 1')
  await page.getByRole('button', { name: 'Pronta', exact: true }).click()
  // Fim da fila deste tipo: o seletor não mente (Lugar, 0) e "Ver todos os tipos" leva de volta ao resto.
  await expect(page.getByRole('heading', { name: 'Fim da fila' })).toBeVisible()
  await expect(filtro.locator('option:checked')).toHaveText('Lugar (0)')
  await page.getByRole('button', { name: 'Ver todos os tipos' }).click()
  await expect(page.locator('.complete-count')).toHaveText('Em rascunho: 1 de 3')
})

test('um aviso do Para arrumar se esconde e volta', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await page.getByRole('navigation', { name: 'Áreas' }).first().waitFor()
  await irPara(page, 'Organizar')
  const grupo = page.locator('[data-group="rascunho"]')
  await expect(grupo).toBeVisible()
  await grupo.getByRole('button', { name: /Esconder o aviso/ }).click()
  await expect(grupo).toHaveCount(0)
  const escondidos = page.getByText(/Avisos escondidos \(1\)/)
  await escondidos.click()
  await page.getByRole('button', { name: 'Mostrar de novo' }).click()
  await expect(page.locator('[data-group="rascunho"]')).toBeVisible()
})

test('com quatro modos, o celular cabe em 360 px (os modos na folha do universo)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await page.goto('/app/?exemplo=ostria')
  await page.getByRole('navigation', { name: 'Áreas' }).first().waitFor()
  // Nada passa da largura da tela (o alto tem só a capa; os modos moram na folha do universo).
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(sobra).toBeLessThanOrEqual(0)
  const barra = await verModos(page)
  for (const nome of ['Escrita', 'Mundo', 'Mesa', 'Organizar']) await expect(barra.getByRole('button', { name: nome, exact: true })).toBeVisible()
  // Na folha, nenhum nome de modo fica cortado.
  const cortados = await page.locator('.universe-sheet .app-mode-label').evaluateAll((els) => els.filter((el) => el.scrollWidth > el.clientWidth).map((el) => el.textContent))
  expect(cortados).toEqual([])
})

test('no nível Simples o modo Organizar fica escondido (e a lista de ferramentas diz por quê)', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await page.getByRole('navigation', { name: 'Áreas' }).first().waitFor()
  await expect((await verModos(page)).getByRole('button', { name: 'Organizar' })).toBeVisible()
  await fecharModos(page)
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await page.getByRole('group', { name: 'Todas as áreas' }).getByRole('button', { name: /Ajustes e dados/ }).click()
  await page.getByRole('button', { name: /^Universo/ }).click()
  await page.getByRole('radio', { name: 'Simples' }).click()
  await expect((await verModos(page)).getByRole('button', { name: 'Organizar' })).toHaveCount(0)
  await fecharModos(page)
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await page.getByRole('group', { name: 'Todas as áreas' }).getByRole('button', { name: /Todas as ferramentas/ }).click()
  await expect(page.getByRole('region', { name: 'Todas as ferramentas' }).getByRole('button', { name: /^Para arrumar/ })).toContainText('modo Simples')
})

test('quem chega no Simples com muitas fichas só com o nome ganha o Organizar, e cai no Para arrumar com o resumo do que chegou', async ({ page }) => {
  // Perfil novo: o primeiro universo de escrita nasce no Simples, que esconde o Organizar.
  const muitas = {
    formato: 'papirus-mundo',
    versao: 1,
    fichas: ['Ana', 'Bia', 'Caio', 'Duda', 'Elis', 'Fabio'].map((nome) => ({ nome, tipo: 'personagem' })),
    ligacoes: [{ de: 'Ana', para: 'Bia', tipo: 'amiga de' }],
  }
  await page.addInitScript(() => localStorage.setItem('papirus:prefs', JSON.stringify({ tourDone: true, birthCards: false, perfil: 'nenhum' })))
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Chegada')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect(page.getByRole('heading', { name: 'Comece o mundo' })).toBeVisible()
  await expect((await verModos(page)).getByRole('button', { name: 'Organizar' })).toHaveCount(0)
  await fecharModos(page)

  await page.getByRole('region', { name: /mundo/ }).getByRole('button', { name: 'Trazer de outro app' }).click()
  const pagina = page.getByRole('region', { name: 'Trazer de outro app' })
  await pagina.locator('input[type=file]').setInputFiles({ name: 'mundo.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(muitas)) })
  await pagina.getByRole('button', { name: 'Trazer o mundo' }).click()

  // Cai no Para arrumar (6 só com o nome: o Organizar aparece), com o cartão e o próximo passo em destaque.
  await expect(page.getByRole('heading', { name: 'Para arrumar' })).toBeVisible()
  await expect((await verModos(page)).getByRole('button', { name: 'Organizar' })).toBeVisible()
  await fecharModos(page)
  await expect(page.getByRole('status', { name: 'Chegou do arquivo' })).toContainText('6 fichas novas, 1 ligação.')
  const proximo = page.locator('.tidy-next')
  await expect(proximo).toContainText('6 fichas nasceram só com o nome')
  await expect(proximo).toContainText('A primeira é')
  // "Entendi" tira o cartão e ele não volta ao recarregar.
  await page.getByRole('button', { name: 'Entendi' }).click()
  await expect(page.getByRole('status', { name: 'Chegou do arquivo' })).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Para arrumar' })).toBeVisible()
  await expect(page.getByRole('status', { name: 'Chegou do arquivo' })).toHaveCount(0)

  // O próximo passo leva ao Completar.
  await proximo.getByRole('button', { name: /Começar/ }).click()
  await expect(page.getByRole('heading', { name: 'Completar' })).toBeVisible()
})

test('no Simples, com poucas fichas só com o nome, o Organizar continua escondido', async ({ page }) => {
  const poucas = { formato: 'papirus-mundo', versao: 1, fichas: [{ nome: 'Ana', tipo: 'personagem' }, { nome: 'Bia', tipo: 'personagem' }] }
  await page.addInitScript(() => localStorage.setItem('papirus:prefs', JSON.stringify({ tourDone: true, birthCards: false, perfil: 'nenhum' })))
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Chegada')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect(page.getByRole('heading', { name: 'Comece o mundo' })).toBeVisible()
  await page.getByRole('region', { name: /mundo/ }).getByRole('button', { name: 'Trazer de outro app' }).click()
  const pagina = page.getByRole('region', { name: 'Trazer de outro app' })
  await pagina.locator('input[type=file]').setInputFiles({ name: 'mundo.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(poucas)) })
  await pagina.getByRole('button', { name: 'Trazer o mundo' }).click()
  await expect(page.getByText(/Mundo trazido: 2 fichas novas/)).toBeVisible()
  // Com poucas fichas só com o nome ele não leva ao Para arrumar: fica no Trazer (que é do modo Organizar, por isso o botão aparece ali).
  await expect(page.getByRole('heading', { name: 'Trazer' })).toBeVisible()
  // Ao sair para outro modo, o Organizar some do alto (continua escondido no Simples).
  await (await verModos(page)).getByRole('button', { name: 'Mundo' }).click()
  await expect((await verModos(page)).getByRole('button', { name: 'Organizar' })).toHaveCount(0)
  await fecharModos(page)
})

test('Desfazer o trazer tira o cartão "Chegou do arquivo": ele não conta o que não chegou', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await page.getByRole('navigation', { name: 'Áreas' }).first().waitFor()
  await trazerSoNome(page)
  await page.getByRole('button', { name: 'Desfazer', exact: true }).click()
  await expect(page.getByRole('status', { name: 'Chegou do arquivo' })).toHaveCount(0)
  // As duas fichas do arquivo saíram de verdade.
  await expect(page.getByText('2 fichas nasceram só com o nome')).toHaveCount(0)
})

test('no Simples, depois que o Organizar aparece ele fica, mesmo com menos de 5 fichas só com o nome', async ({ page }) => {
  const muitas = { formato: 'papirus-mundo', versao: 1, fichas: ['Ana', 'Bia', 'Caio', 'Duda', 'Elis', 'Fabio'].map((nome) => ({ nome, tipo: 'personagem' })) }
  await page.addInitScript(() => localStorage.setItem('papirus:prefs', JSON.stringify({ tourDone: true, birthCards: false, perfil: 'nenhum' })))
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Chegada')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect(page.getByRole('heading', { name: 'Comece o mundo' })).toBeVisible()
  await page.getByRole('region', { name: /mundo/ }).getByRole('button', { name: 'Trazer de outro app' }).click()
  const pagina = page.getByRole('region', { name: 'Trazer de outro app' })
  await pagina.locator('input[type=file]').setInputFiles({ name: 'mundo.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(muitas)) })
  await pagina.getByRole('button', { name: 'Trazer o mundo' }).click()
  await expect(page.getByRole('heading', { name: 'Para arrumar' })).toBeVisible()
  await page.locator('.tidy-next').getByRole('button', { name: /Começar/ }).click()
  await expect(page.getByRole('heading', { name: 'Completar' })).toBeVisible()
  // Completa duas: sobram 4 só com o nome (abaixo de 5).
  for (const frase of ['Uma amiga.', 'Outra amiga.']) {
    await page.getByRole('textbox', { name: 'Uma frase sobre esta ficha' }).fill(frase)
    await page.getByRole('button', { name: 'Pronta', exact: true }).click()
  }
  // Sair do modo não faz o Organizar sumir no meio do trabalho.
  await (await verModos(page)).getByRole('button', { name: 'Mundo' }).click()
  await expect((await verModos(page)).getByRole('button', { name: 'Organizar' })).toBeVisible()
  await fecharModos(page)
})

test('o Completar em modo foco: frase no alto, "Ver tudo", "Mais detalhes" fechado e a barra fixa à vista', async ({ page }) => {
  const mundo = {
    formato: 'papirus-mundo',
    versao: 1,
    fichas: ['Ana', 'Bia', 'Caio', 'Duda', 'Elis'].map((nome) => ({ nome, tipo: 'personagem' })),
    ligacoes: ['Bia', 'Caio', 'Duda', 'Elis'].map((para) => ({ de: 'Ana', para, tipo: 'amiga de' })),
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/app/?exemplo=ostria')
  await page.getByRole('navigation', { name: 'Áreas' }).first().waitFor()
  await page.getByRole('region', { name: /mundo/ }).getByRole('button', { name: 'Trazer de outro app' }).click()
  const pagina = page.getByRole('region', { name: 'Trazer de outro app' })
  await pagina.locator('input[type=file]').setInputFiles({ name: 'mundo.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(mundo)) })
  await pagina.getByRole('button', { name: 'Trazer o mundo' }).click()
  await expect(page.getByRole('heading', { name: 'Para arrumar' })).toBeVisible()
  await page.locator('.tidy-next').getByRole('button', { name: /Começar/ }).click()
  await expect(page.getByRole('heading', { name: 'Ana' })).toBeVisible()

  // A frase vem logo abaixo do nome, antes do "O que já se sabe".
  const frase = page.getByRole('textbox', { name: 'Uma frase sobre esta ficha' })
  const sabe = page.locator('.complete-known')
  const yFrase = (await frase.boundingBox())!.y
  expect(yFrase).toBeLessThan((await sabe.boundingBox())!.y)
  expect(yFrase).toBeLessThan(400) // no celular (844 de altura), a frase começa na primeira tela, acima da barra de baixo

  // Três linhas do que se sabe e "Ver tudo" para o resto.
  await expect(sabe.locator('li')).toHaveCount(3)
  await sabe.getByRole('button', { name: /^Ver tudo/ }).click()
  await expect(sabe.locator('li')).toHaveCount(5)
  await sabe.getByRole('button', { name: 'Ver menos' }).click()
  await expect(sabe.locator('li')).toHaveCount(3)

  // Tipo, onde fica e "Quem é" ficam em "Mais detalhes", fechado.
  const tipo = page.getByRole('combobox', { name: 'Tipo', exact: true })
  await expect(tipo).toBeHidden()
  await page.locator('.complete-more > summary').click()
  await expect(tipo).toBeVisible()

  // A barra de baixo está à vista sem rolar, com Pular e Pronta; "Quase pronta" e "Está bom assim" ficam no "Mais".
  const dock = page.locator('.complete-dock')
  await expect(dock).toBeInViewport()
  await expect(dock.getByRole('button', { name: 'Pular' })).toBeVisible()
  await expect(dock.getByRole('button', { name: 'Pronta', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Quase pronta' })).toHaveCount(0)
  await dock.getByRole('button', { name: 'Mais', exact: true }).click()
  await page.getByRole('button', { name: 'Quase pronta' }).click()
  // "Quase pronta" tira a Ana da fila (a próxima é outra ficha).
  await expect(page.getByRole('heading', { name: 'Ana' })).toHaveCount(0)

  // Em 360 px a tela não passa da largura e a barra de baixo continua à vista.
  await page.setViewportSize({ width: 360, height: 740 })
  await expect(page.locator('.complete-card')).toBeVisible()
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(sobra).toBeLessThanOrEqual(0)
  await expect(page.locator('.complete-dock')).toBeInViewport()
  await expect(page.locator('.complete-dock').getByRole('button', { name: 'Pronta', exact: true })).toBeVisible()
})

test('"Só as que aparecem nas cenas" deixa os figurantes de fora e dá para voltar', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await page.getByRole('navigation', { name: 'Áreas' }).first().waitFor()
  await irPara(page, 'Organizar')
  await page.locator('[data-group="rascunho"]').getByRole('button', { name: /Revisar|Começar/ }).click()
  const total = async () => Number(/de (\d+)$/.exec((await page.locator('.complete-total').textContent()) ?? '')?.[1])
  const todas = await total()
  await page.locator('.complete-filters > summary').click()
  await page.getByRole('checkbox', { name: 'Só as que aparecem nas cenas' }).check()
  await expect(page.locator('.complete-card, .complete-end').first()).toBeVisible()
  const nas = (await page.locator('.complete-total').count()) ? await total() : 0
  expect(nas).toBeLessThan(todas)
  await page.getByRole('checkbox', { name: 'Só as que aparecem nas cenas' }).uncheck()
  expect(await total()).toBe(todas)

  // Os dois filtros juntos podem não deixar nada (o artefato da Ostria não aparece em cena): a tela diz isso e dá o caminho de volta.
  await page.getByRole('checkbox', { name: 'Só as que aparecem nas cenas' }).check()
  await page.getByRole('combobox', { name: 'Só fichas de um tipo' }).selectOption({ label: 'Artefato (1)' })
  await expect(page.getByRole('heading', { name: 'Nenhuma ficha com este filtro' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Recomeçar a fila' })).toHaveCount(0)
  await page.getByRole('button', { name: /^Tirar .só as que aparecem nas cenas/ }).click()
  await expect(page.locator('.complete-card')).toBeVisible()
})
