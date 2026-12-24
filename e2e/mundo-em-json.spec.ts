import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from './fixtures.ts'
import { irPara, openPart, verMundo } from './areas.ts'

/*
 * O mundo em JSON (no "Trazer de outro app" do cartão do mundo): um arquivo com fichas, ligações, linha do tempo, roteiro e mistério,
 * com os nomes no lugar dos ids (como uma IA escreveria). Trazer de novo não repete; baixar devolve o mesmo formato.
 */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

const mundoJson = {
  fichas: [
    { nome: 'Mira', tipo: 'personagem', papel: 'protagonista', resumo: 'Faroleira que ouve a maré.', campos: { Idade: '19' }, ficaEm: 'Porto Sal' },
    { nome: 'Porto Sal', tipo: 'lugar', resumo: 'Cidade de contrabandistas.' },
    { nome: 'Ordem da Maré', tipo: 'Facção', resumo: 'Guardiões dos faróis.', segredo: true },
  ],
  ligacoes: [
    { de: 'Mira', para: 'Ordem da Maré', tipo: 'membro de' },
    { de: 'Mira', para: 'Kael', tipo: 'irmã de' },
  ],
  linhaDoTempo: [{ titulo: 'A Grande Maré', ano: 1199, fichas: ['Mira'], lugar: 'Porto Sal' }],
  historias: [{ titulo: 'O Farol Apagado', cenas: [{ titulo: 'A noite da maré', sinopse: 'O farol se apaga.', pontoDeVista: 'Mira', texto: 'O farol _apagou_.' }] }],
  pistasEMisterios: [{ titulo: 'Quem apagou o farol?', tipo: 'misterio', pistas: [{ texto: 'O selo da Ordem', cena: 'A noite da maré' }] }],
}
const arquivo = { name: 'mundo.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(mundoJson)) }

async function abrirTrazer(page: Page) {
  // No celular, o cartão do mundo mora em "Ver tudo".
  if (!(await page.getByRole('dialog', { name: 'O seu mundo' }).count())) await verMundo(page)
  await page.getByRole('dialog', { name: 'O seu mundo' }).getByRole('button', { name: 'Trazer de outro app' }).click()
  return page.getByRole('region', { name: 'Trazer de outro app' })
}

test('trazer um mundo em JSON cria fichas, ligações, datas, a cena e o mistério; de novo não repete; baixar devolve o mesmo formato', async ({ page }) => {
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Maré')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect((await verMundo(page)).getByRole('heading', { name: 'Comece o mundo' })).toBeVisible()

  let janela = await abrirTrazer(page)
  await janela.locator('input[type=file]').setInputFiles(arquivo)
  await expect(janela.getByText('Mundo em JSON: 4 fichas novas (1 só com o nome), 2 ligações, 1 data na linha do tempo, 1 história, 1 cena, 1 pista ou mistério.')).toBeVisible()
  // "Kael" é citado e não tem ficha: o padrão é criar (só com o nome); desmarcando, a tela diz o que fica de fora.
  const criar = janela.getByRole('checkbox', { name: /Criar a ficha que o arquivo cita e não traz: Kael/ })
  await expect(criar).toBeChecked()
  await criar.uncheck()
  await expect(janela.getByText('Sem ela, fica de fora: 1 ligação e o que mais cita esses nomes.')).toBeVisible()
  await expect(janela.getByText(/^Mundo em JSON: 3 fichas novas, 1 ligação,/)).toBeVisible()
  await criar.check()
  await janela.getByRole('button', { name: 'Trazer o mundo' }).click()
  // Com o Organizar à mão, cai no Para arrumar: o aviso é curto e o resumo do que chegou fica num cartão.
  await expect(page.getByText('Mundo trazido. Veja o que arrumar.')).toBeVisible()
  await expect(page.getByRole('status', { name: 'Chegou do arquivo' })).toContainText('4 fichas novas, 2 ligações, 1 data, 1 história, 1 cena, 1 pista ou mistério.')
  // As ligações novas estão nas Ligações.
  await openPart(page, 'Ligações')
  await expect(page.getByText('membro de').first()).toBeVisible()

  // De novo, o mesmo arquivo: nada se repete.
  await irPara(page, /^Início/)
  janela = await abrirTrazer(page)
  await janela.locator('input[type=file]').setInputFiles(arquivo)
  await expect(janela.getByText(/Mundo em JSON: tudo já está aqui \(3 fichas iguais\)\./)).toBeVisible()
  await expect(janela.getByRole('button', { name: 'Nada novo para trazer' })).toBeDisabled()
  await janela.getByRole('button', { name: 'Cancelar' }).click()

  // O modelo para preencher: dá para baixar mesmo sem mundo, e o arquivo é o formato com um exemplo.
  const baixouModelo = page.waitForEvent('download')
  await janela.getByRole('button', { name: 'Baixar um modelo para preencher' }).click()
  const modelo = JSON.parse(await readFile((await (await baixouModelo).path())!, 'utf8'))
  expect(modelo.formato).toBe('papirus-mundo')
  expect(modelo['_leia-me']).toBeTruthy()
  expect(modelo.fichas.length).toBeGreaterThan(0)

  // Baixar: o mesmo formato, com o "fica em", o segredo marcado e a data.
  const baixou = page.waitForEvent('download')
  await janela.getByRole('button', { name: 'Baixar o mundo em JSON' }).click()
  const dados = JSON.parse(await readFile((await (await baixou).path())!, 'utf8'))
  expect(dados.formato).toBe('papirus-mundo')
  expect(dados.fichas.find((f: { nome: string }) => f.nome === 'Mira')).toMatchObject({ tipo: 'personagem', papel: 'protagonista', ficaEm: 'Porto Sal', campos: { Idade: '19' } })
  expect(dados.fichas.find((f: { nome: string }) => f.nome === 'Ordem da Maré')).toMatchObject({ tipo: 'faccao', segredo: true })
  expect(dados.ligacoes).toEqual([
    { de: 'Mira', para: 'Ordem da Maré', tipo: 'membro de' },
    { de: 'Mira', para: 'Kael', tipo: 'irmã de' },
  ])
  expect(dados.linhaDoTempo[0]).toMatchObject({ titulo: 'A Grande Maré', ano: 1199, fichas: ['Mira'], lugar: 'Porto Sal' })
  const historia = dados.historias.find((h: { titulo: string }) => h.titulo === 'O Farol Apagado')
  expect(historia.cenas).toEqual([{ titulo: 'A noite da maré', sinopse: 'O farol se apaga.', texto: 'O farol _apagou_.', pontoDeVista: 'Mira' }])
  expect(dados.pistasEMisterios).toEqual([{ titulo: 'Quem apagou o farol?', tipo: 'misterio', pistas: [{ texto: 'O selo da Ordem', cena: 'A noite da maré' }] }])
})

test('o botão "Mundo em JSON" do cartão do mundo abre a janela já na parte do JSON, à vista no celular', async ({ page }) => {
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Maré')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect((await verMundo(page)).getByRole('heading', { name: 'Comece o mundo' })).toBeVisible()

  await page.getByRole('dialog', { name: 'O seu mundo' }).getByRole('button', { name: 'Mundo em JSON' }).click()
  const janela = page.getByRole('region', { name: 'Trazer de outro app' })
  await expect(janela.getByRole('heading', { name: 'Mundo em JSON' })).toBeInViewport()
  await expect(janela.getByRole('button', { name: 'Baixar um modelo para preencher' })).toBeInViewport()
  await expect(janela.getByRole('button', { name: 'Copiar pedido para uma IA' })).toBeInViewport()
})

test('colar a resposta da IA (com a cerca e o texto em volta) mostra a prévia; um JSON cortado diz que acabou no meio', async ({ page }) => {
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Maré')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect((await verMundo(page)).getByRole('heading', { name: 'Comece o mundo' })).toBeVisible()

  await page.getByRole('dialog', { name: 'O seu mundo' }).getByRole('button', { name: 'Mundo em JSON' }).click()
  const janela = page.getByRole('region', { name: 'Trazer de outro app' })
  await janela.getByRole('button', { name: 'Colar o JSON' }).click()
  const caixa = janela.getByRole('textbox', { name: /Cole aqui a resposta da IA/ })
  // A resposta da IA parou no meio: o aviso diz isso (não "use notas .md").
  await caixa.fill('```json\n' + JSON.stringify(mundoJson).slice(0, 120))
  await janela.getByRole('button', { name: 'Ler o JSON' }).click()
  await expect(page.getByText(/O JSON acaba no meio/)).toBeVisible()
  // Inteira, com a cerca e a conversa em volta: a prévia aparece à vista.
  await caixa.fill('Aqui está o seu mundo:\n```json\n' + JSON.stringify(mundoJson, null, 2) + '\n```\nQuer que eu continue?')
  await janela.getByRole('button', { name: 'Ler o JSON' }).click()
  await expect(janela.getByText(/^Mundo em JSON: 4 fichas novas/)).toBeInViewport()
  await expect(caixa).toBeHidden()
})

test('num universo que nunca usa IA, o Trazer não oferece o pedido para uma IA', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/app/?exemplo=ostria')
  await irPara(page, /^Ajustes e dados/)
  await page.getByRole('navigation', { name: 'Categorias dos ajustes' }).getByRole('button', { name: /^Universo/ }).click()
  const trava = page.getByRole('checkbox', { name: 'Este universo nunca usa IA' })
  await trava.check()
  await irPara(page, 'Organizar')
  await irPara(page, /^Trazer/)
  const json = page.getByRole('group', { name: 'Mundo em JSON' })
  await expect(json.getByRole('button', { name: 'Baixar o mundo em JSON' })).toBeVisible()
  await expect(json.getByRole('button', { name: 'Copiar pedido para uma IA' })).toHaveCount(0)
  await expect(json).not.toContainText('IA')
})
