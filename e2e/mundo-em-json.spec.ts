import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from './fixtures.ts'
import { irPara } from './areas.ts'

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
  await page.getByRole('region', { name: /mundo/ }).getByRole('button', { name: 'Trazer de outro app' }).click()
  return page.getByRole('dialog', { name: 'Trazer de outro app' })
}

test('trazer um mundo em JSON cria fichas, ligações, datas, a cena e o mistério; de novo não repete; baixar devolve o mesmo formato', async ({ page }) => {
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Maré')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect(page.getByRole('heading', { name: 'Comece o mundo' })).toBeVisible()

  let janela = await abrirTrazer(page)
  await janela.locator('input[type=file]').setInputFiles(arquivo)
  await expect(janela.getByText('Mundo em JSON: 3 fichas novas, 1 ligação, 1 data na linha do tempo, 1 história, 1 cena, 1 pista ou mistério.')).toBeVisible()
  // "Kael" não existe neste universo: a ligação com ele fica de fora, e a tela diz.
  await expect(janela.getByText(/Não achei esta ficha.*Kael/)).toBeVisible()
  await janela.getByRole('button', { name: 'Trazer o mundo' }).click()
  await expect(page.getByText('Mundo trazido: 3 fichas novas, 1 ligação, 1 data, 1 história, 1 cena, 1 pista ou mistério.')).toBeVisible()
  // Com ligação nova, vai para as Ligações.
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
  expect(dados.ligacoes).toEqual([{ de: 'Mira', para: 'Ordem da Maré', tipo: 'membro de' }])
  expect(dados.linhaDoTempo[0]).toMatchObject({ titulo: 'A Grande Maré', ano: 1199, fichas: ['Mira'], lugar: 'Porto Sal' })
  const historia = dados.historias.find((h: { titulo: string }) => h.titulo === 'O Farol Apagado')
  expect(historia.cenas).toEqual([{ titulo: 'A noite da maré', sinopse: 'O farol se apaga.', texto: 'O farol _apagou_.', pontoDeVista: 'Mira' }])
  expect(dados.pistasEMisterios).toEqual([{ titulo: 'Quem apagou o farol?', tipo: 'misterio', pistas: [{ texto: 'O selo da Ordem', cena: 'A noite da maré' }] }])
})

test('o botão "Mundo em JSON" do cartão do mundo abre a janela já na parte do JSON, à vista no celular', async ({ page }) => {
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Maré')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect(page.getByRole('heading', { name: 'Comece o mundo' })).toBeVisible()

  await page.getByRole('region', { name: /mundo/ }).getByRole('button', { name: 'Mundo em JSON' }).click()
  const janela = page.getByRole('dialog', { name: 'Trazer de outro app' })
  await expect(janela.getByRole('heading', { name: 'Mundo em JSON' })).toBeInViewport()
  await expect(janela.getByRole('button', { name: 'Baixar um modelo para preencher' })).toBeInViewport()
  await expect(janela.getByRole('button', { name: 'Copiar pedido para uma IA' })).toBeInViewport()
})
