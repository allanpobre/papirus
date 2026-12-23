import { expect, test, type Page } from './fixtures.ts'
import { verModos, verMundo } from './areas.ts'
import AxeBuilder from '@axe-core/playwright'

/*
 * Organizar › Nomes: o que as cenas citam e não tem ficha (criar a ficha, "É outro nome de…", Ignorar, tudo com
 * Desfazer) e as fichas com nomes quase iguais ("São diferentes" e "Mostrar de novo"). Palavras comuns que abrem
 * frase ("Então") ficam de fora, mas dá para mostrar.
 */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

const texto =
  'Naquela noite, Kael subiu ao farol com Mira. Então Kael acendeu a lâmpada. Então Kael riu. Depois Kael cantou. Depois Kael desceu. ' +
  'Mais tarde, Velha Ana chamou Kael. Kael ajudou Velha Ana com o pão. Ele disse então que sim, e depois voltou; então foi embora e depois dormiu, então acordou.'

const mundo = {
  formato: 'papirus-mundo',
  versao: 1,
  fichas: [
    { nome: 'Mira', tipo: 'personagem', resumo: 'Faroleira.' },
    { nome: 'Waterloom', tipo: 'lugar', resumo: 'Cidade do porto.' },
    { nome: 'Waterbloom', tipo: 'lugar', resumo: 'Vila do farol.' },
  ],
  ligacoes: [
    { de: 'Mira', para: 'Waterbloom', tipo: 'mora em' },
    { de: 'Mira', para: 'Waterloom', tipo: 'visita' },
  ],
  historias: [{ titulo: 'Maré', cenas: [{ titulo: 'Farol', texto }] }],
}

async function semViolacoes(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}

/** A linha de um nome da lista (pelo nome, não pelo trecho de texto ao lado). */
const linha = (page: Page, nome: string) => page.locator('li.candidate').filter({ has: page.locator('.candidate-name', { hasText: new RegExp(`^${nome}$`) }) })

async function abrirNomes(page: Page) {
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Maré')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await (await verMundo(page)).getByRole('button', { name: 'Trazer de outro app' }).click()
  const pagina = page.getByRole('region', { name: 'Trazer de outro app' })
  await pagina.locator('input[type=file]').setInputFiles({ name: 'mundo.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(mundo)) })
  await pagina.getByRole('button', { name: 'Trazer o mundo' }).click()
  await expect(page.getByText(/Mundo trazido/)).toBeVisible()
  // Um mundo com ligações abre as Ligações: o modo Organizar se escolhe no alto (e abre no Para arrumar).
  await (await verModos(page)).getByRole('button', { name: 'Organizar' }).click()
  await expect(page.getByRole('heading', { name: 'Para arrumar' })).toBeVisible()
}

test('Para arrumar avisa dos nomes do texto e dos parecidos; em Nomes: criar ficha, outro nome de…, ignorar e desfazer', async ({ page }) => {
  await abrirNomes(page)
  // Kael e Velha Ana (as palavras comuns "Então" e "Depois" não contam) e um par de lugares parecidos.
  await expect(page.locator('[data-group="nomes"]')).toContainText('2 nomes aparecem no texto e não têm ficha')
  await expect(page.locator('[data-group="parecidos"]')).toContainText('1 par de fichas com nome parecido')
  await page.locator('[data-group="nomes"]').getByRole('button', { name: /Revisar/ }).click()

  await page.getByRole('button', { name: 'Ver em lista' }).click()
  await expect(page.getByRole('heading', { name: 'Nomes sem ficha' })).toContainText('(2)')
  const kael = linha(page, 'Kael')
  const ana = linha(page, 'Velha Ana')
  await expect(kael).toContainText('pelo texto: personagem')
  await expect(linha(page, 'Então')).toHaveCount(0)

  // Criar a ficha: o nome sai da lista, e Desfazer devolve.
  await kael.getByRole('button', { name: 'Criar ficha' }).click()
  await expect(page.getByText('Ficha “Kael” criada')).toBeVisible()
  await expect(kael).toHaveCount(0)
  // (O aviso de "Mundo trazido" também tem um Desfazer: este é o da ficha criada.)
  await page.locator('.toast', { hasText: 'Ficha “Kael” criada' }).getByRole('button', { name: 'Desfazer' }).click()
  await expect(kael).toBeVisible()

  // "É outro nome de…": Velha Ana vira apelido da Mira e some da lista.
  await ana.getByRole('button', { name: 'É outro nome de…' }).click()
  await page.getByRole('combobox', { name: /Velha Ana.*outro nome de/ }).fill('Mira')
  await page.getByRole('option', { name: /Mira/ }).click()
  await expect(page.getByText('“Velha Ana” agora é um nome de Mira')).toBeVisible()
  await expect(ana).toHaveCount(0)

  // Ignorar: o último nome sai; sobram só as palavras comuns (escondidas) e os pares.
  await kael.getByRole('button', { name: 'Ignorar' }).click()
  await expect(kael).toHaveCount(0)
  await expect(page.getByText(/“Kael” ignorado/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Nomes sem ficha' })).toContainText('(0)')
  await expect(page.getByTestId('nomes-comuns')).toContainText('Deixei de fora 2 palavras')
})

test('um nome por vez: onde aparece, quem é, criar, outro nome, não é nome, depois e desfazer', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await abrirNomes(page)
  await page.locator('[data-group="nomes"]').getByRole('button', { name: /Revisar/ }).click()
  const titulo = page.getByRole('heading', { name: 'Nomes sem ficha' })
  await expect(titulo).toContainText('1 de 2')
  const kael = page.getByRole('article', { name: 'Kael' })
  await expect(kael).toContainText(/aparece \d+ vezes/)
  await expect(kael.locator('mark')).toHaveText('Kael')
  await expect(kael.getByRole('button', { name: 'Farol · abrir a cena' })).toBeVisible()
  await semViolacoes(page)

  // Quem é: o tipo escolhido vale para a ficha criada; o Desfazer traz o nome de volta.
  await kael.getByRole('button', { name: 'Lugar' }).click()
  await expect(kael.getByRole('button', { name: 'Lugar' })).toHaveAttribute('aria-pressed', 'true')
  await kael.getByRole('button', { name: 'Criar a ficha de Kael' }).click()
  await expect(titulo).toContainText('2 de 2')
  await page.locator('.toast', { hasText: 'Ficha “Kael” criada' }).getByRole('button', { name: 'Desfazer' }).click()
  await expect(titulo).toContainText('1 de 2')

  // Depois: sai da frente sem ser resolvido.
  await kael.getByRole('button', { name: 'Depois' }).click()
  const ana = page.getByRole('article', { name: 'Velha Ana' })
  await ana.getByRole('button', { name: 'É outro nome…' }).click()
  // No celular a busca ocupa a largura toda, e a lista abre para cima, à vista.
  const busca = page.getByRole('combobox', { name: /Velha Ana.*outro nome de/ })
  expect((await busca.boundingBox())!.width).toBeGreaterThan(300)
  await busca.fill('Mira')
  await expect(page.getByRole('option', { name: /Mira/ })).toBeInViewport()
  await page.getByRole('combobox', { name: /Velha Ana.*outro nome de/ }).fill('Mira')
  await page.getByRole('option', { name: /Mira/ }).click()
  await expect(page.getByText('“Velha Ana” agora é um nome de Mira')).toBeVisible()
  await expect(page.getByText('Por hoje, acabou. 1 nome ficou para depois.')).toBeVisible()
  await page.getByRole('button', { name: 'Ver agora' }).click()
  await kael.getByRole('button', { name: 'Não é nome' }).click()
  await expect(titulo).toContainText('(0)')
})

test('as palavras comuns ficam de fora e dá para mostrá-las', async ({ page }) => {
  await abrirNomes(page)
  await page.locator('[data-group="nomes"]').getByRole('button', { name: /Revisar/ }).click()
  await page.getByRole('button', { name: 'Ver em lista' }).click()
  const aviso = page.getByTestId('nomes-comuns')
  await expect(aviso).toContainText('Deixei de fora 2 palavras')
  await aviso.getByRole('button', { name: 'Mostrar mesmo assim' }).click()
  await expect(linha(page, 'Então')).toBeVisible()
  await expect(linha(page, 'Depois')).toBeVisible()
  // Marcou "Então" e escondeu de novo: o lote não pode levar o que não se vê.
  await linha(page, 'Então').getByRole('checkbox').check()
  await expect(page.getByText('1 marcados')).toBeVisible()
  await aviso.getByRole('button', { name: 'Esconder de novo' }).click()
  await expect(linha(page, 'Então')).toHaveCount(0)
  await expect(page.getByText(/\d+ marcados/)).toHaveCount(0)
})

test('nomes parecidos: "São diferentes" dispensa o par e "Mostrar de novo" traz de volta', async ({ page }) => {
  await abrirNomes(page)
  await page.locator('[data-group="parecidos"]').getByRole('button', { name: /Revisar/ }).click()
  const par = page.locator('[data-pair]')
  await expect(par).toHaveCount(1)
  await expect(par).toContainText('Waterbloom')
  await expect(par).toContainText('Waterloom')

  await par.getByRole('button', { name: 'São diferentes' }).click()
  await expect(page.getByRole('heading', { name: 'Nomes parecidos' })).toHaveCount(0)
  await page.getByText(/Pares que são diferentes \(1\)/).click()
  await page.getByRole('button', { name: 'Mostrar de novo' }).click()
  await expect(page.getByRole('heading', { name: 'Nomes parecidos' })).toContainText('(1)')

  // O celular não estoura a largura.
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(sobra).toBeLessThanOrEqual(0)
})

test('em 360 px a página Nomes cabe sem rolar de lado', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await abrirNomes(page)
  await page.locator('[data-group="nomes"]').getByRole('button', { name: /Revisar/ }).click()
  await expect(page.getByRole('heading', { name: 'Nomes sem ficha' })).toBeVisible()
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(sobra).toBeLessThanOrEqual(0)
  // Com cinco itens na barra de baixo (Arrumar, Completar, Nomes, Trazer, Menu), nenhum rótulo fica cortado.
  const cortados = await page.locator('.rail-mode-items .rail-label').evaluateAll((els) => els.filter((el) => el.scrollWidth > el.clientWidth).map((el) => el.textContent))
  expect(cortados).toEqual([])
})

test('Juntar: escolhe quem fica, mostra o que passa, junta com aviso e Desfazer', async ({ page }) => {
  await abrirNomes(page)
  await page.locator('[data-group="parecidos"]').getByRole('button', { name: /Revisar/ }).click()
  await page.locator('[data-pair]').getByRole('button', { name: 'Juntar…' }).click()
  const janela = page.getByRole('dialog', { name: 'Juntar fichas' })
  await expect(janela).toBeVisible()

  // Escolhe quem fica: o plano diz o que passa, e o nome da outra vira apelido.
  await janela.getByRole('radio', { name: /^Waterloom/ }).click()
  await expect(janela.getByRole('radio', { name: /^Waterloom/ })).toHaveAttribute('aria-checked', 'true')
  await expect(janela.getByLabel('O que vai acontecer')).toContainText('Fica Waterloom, com “Waterbloom” como apelido.')
  await expect(janela.getByLabel('O que vai acontecer')).toContainText('Passam para ela: 1 ligação.')

  // O celular não estoura a largura e os botões aparecem.
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(sobra).toBeLessThanOrEqual(0)
  await expect(janela.getByRole('button', { name: 'Juntar', exact: true })).toBeVisible()

  await janela.getByRole('button', { name: 'Juntar', exact: true }).click()
  await expect(page.getByText('“Waterbloom” foi juntada em “Waterloom”')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Nomes parecidos' })).toHaveCount(0)

  // Desfazer: as duas voltam, o par também.
  await page.locator('.toast', { hasText: 'foi juntada em' }).getByRole('button', { name: 'Desfazer' }).click()
  await expect(page.getByRole('heading', { name: 'Nomes parecidos' })).toContainText('(1)')
})

test('Juntar em 360 px: a janela cabe e as duas fichas aparecem uma embaixo da outra', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await abrirNomes(page)
  await page.locator('[data-group="parecidos"]').getByRole('button', { name: /Revisar/ }).click()
  await page.locator('[data-pair]').getByRole('button', { name: 'Juntar…' }).click()
  const janela = page.getByRole('dialog', { name: 'Juntar fichas' })
  await expect(janela.getByRole('radio')).toHaveCount(2)
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(sobra).toBeLessThanOrEqual(0)
  await janela.getByRole('button', { name: 'Cancelar' }).click()
  await expect(janela).toHaveCount(0)
})

test('numa tela baixa, as respostas presas embaixo não cobrem o "Quem é?"', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/app/?exemplo')
  await (await verModos(page)).getByRole('button', { name: 'Organizar' }).click()
  await page.locator('.rail-phone').getByRole('button', { name: 'Nomes' }).click()
  const quem = page.getByRole('group', { name: /^Quem é / })
  await expect(quem).toBeVisible()
  // Cada opção recebe mesmo o toque: nada por cima do meio dela.
  const cobertas = () =>
    quem.locator('button, select').evaluateAll((els) =>
      els
        .filter((e) => {
          const r = e.getBoundingClientRect()
          const alvo = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
          return !alvo || !(e === alvo || e.contains(alvo) || alvo.contains(e))
        })
        .map((e) => e.textContent),
    )
  await expect.poll(cobertas).toEqual([])
  await quem.getByRole('button', { name: 'Lugar' }).tap()
  await expect(quem.getByRole('button', { name: 'Lugar' })).toHaveAttribute('aria-pressed', 'true')
  // E nem o trecho: "abrir a cena", a última linha dele, também recebe o toque.
  const trecho = page.locator('.name-quote')
  const presas = page.locator('.name-focus-answer')
  const sobra = async () => (await presas.boundingBox())!.y - ((await trecho.boundingBox())!.y + (await trecho.boundingBox())!.height)
  await expect.poll(sobra).toBeGreaterThanOrEqual(0)
  // Deitada, as respostas rolam com a página, em vez de tapar o que se lê.
  await page.setViewportSize({ width: 667, height: 375 })
  await expect.poll(sobra).toBeGreaterThanOrEqual(0)
})
