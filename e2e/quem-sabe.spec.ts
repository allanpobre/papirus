import AxeBuilder from '@axe-core/playwright'
import { escolherLivro, irPara, openPart } from './areas.ts'
import { expect, test, type Page } from './fixtures.ts'

const ponto = (page: Page) => page.getByRole('combobox', { name: 'Até onde da história' })
const cartao = (page: Page, texto: string) => page.locator('.secret-card').filter({ hasText: texto })
const frase = (page: Page, texto: string) => page.locator('.knowledge-view .end-open').filter({ hasText: texto })
/** Escolhe o livro na faixa do alto (espera a tela chegar) e volta ao Quem sabe. */
async function noLivro(page: Page, nome: RegExp) {
  await expect(page.getByRole('region', { name: 'Livro atual' })).toBeVisible()
  await escolherLivro(page, nome)
  await openPart(page, 'Quem sabe o quê')
}
const semBarreira = async (page: Page) => {
  // O aviso com “Desfazer” entra clareando: medir só depois que ele assenta.
  await page.waitForFunction(() => document.getAnimations().every((x) => x.playState !== 'running' || x.effect?.getTiming().iterations === Infinity))
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([])
}

test('o ponto da história diz quem já sabe; a busca acha um segredo ou uma pessoa, e o leitor é mais um', async ({ page }) => {
  await page.goto('/app/?exemplo')
  await noLivro(page, /^O Mágico de Oz/)
  const farsante = cartao(page, 'farsante')
  await ponto(page).selectOption({ index: 10 })
  await expect(farsante).toContainText('e mais 2 ficam sabendo na cena 15.')
  await expect(farsante).toContainText('O leitor só descobre na cena 15.')
  await ponto(page).selectOption({ index: 14 })
  await expect(farsante).toContainText('e mais 2 sabem desde a cena 15.')
  await expect(farsante).toContainText('O leitor soube na mesma cena.')

  const busca = page.getByRole('searchbox', { name: 'Procurar um segredo ou uma pessoa' })
  await busca.fill('agua')
  await expect(frase(page, 'nunca toca em água')).toBeVisible()
  await expect(farsante).toHaveCount(0)
  // Uma pessoa: o que ela sabe até ali; antes da hora, está no que não sabe.
  await busca.fill('dorothy')
  await page.getByRole('list', { name: 'Ver o que alguém sabe' }).getByRole('button', { name: 'Dorothy' }).click()
  const dela = page.getByRole('region', { name: 'O que Dorothy sabe' })
  await expect(dela).toContainText('Sabe de 1 até aqui')
  await semBarreira(page)
  await ponto(page).selectOption({ index: 10 })
  await expect(dela).toContainText('Nada marcado até aqui')
  await expect(dela.getByRole('button', { name: /farsante/ })).toContainText('Dorothy fica sabendo na cena 15.')
  await page.getByRole('button', { name: 'Voltar a todos os segredos' }).click()
  await page.getByRole('list', { name: 'Ver o que alguém sabe' }).getByRole('button', { name: 'O leitor' }).click()
  await expect(page.getByRole('region', { name: 'O que o leitor sabe' }).getByText(/^Ainda não descobriu, \d+$/)).toBeVisible()
})

test('com um livro escolhido, os segredos dos outros ficam dobrados, com o nome do livro', async ({ page }) => {
  await page.goto('/app/?exemplo')
  await noLivro(page, /^Ozma de Oz/)
  await expect(page.getByText(/^Nada anotado em “Ozma de Oz/)).toBeVisible()
  await expect(cartao(page, 'farsante')).toBeHidden()
  await page.getByText(/^De outros livros, \d+$/).click()
  await expect(cartao(page, 'farsante')).toContainText('sabem desde a cena 15 de “O Mágico de Oz”.')
})

test('segredos, quem diz e as versões que divergem', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await openPart(page, 'Quem sabe o quê')
  await expect(cartao(page, 'Vaelor sobreviveu à Queda')).toContainText('É segredo.')
  await expect(cartao(page, 'Vaelor sobreviveu à Queda')).toContainText('Ilsa sabe desde sempre.')
  await expect(cartao(page, 'Vaelor sobreviveu à Queda')).toContainText('O leitor ainda não descobre em cena nenhuma.')
  await expect(frase(page, 'Vaelor tem olhos cinzentos').first()).toContainText('Quem diz é Mira.')
  await expect(page.getByRole('heading', { name: 'Versões que divergem' })).toBeVisible()
  await page.getByRole('combobox', { name: 'É verdade?' }).selectOption({ label: 'Segredo' })
  await expect(frase(page, 'Vaelor tem olhos cinzentos')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Versões que divergem' })).toHaveCount(0)
})

test.describe('no celular', () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true })

  test('anotar um segredo, marcar quem sabe e desde quando, e desfazer ao apagar', async ({ page }) => {
    await page.goto('/app/?exemplo=ostria')
    await openPart(page, 'Quem sabe o quê')
    await page.getByRole('button', { name: 'Anotar um segredo' }).click()
    await page.getByRole('textbox', { name: 'O segredo, numa frase' }).fill('A ponte foi cortada por dentro')
    await page.keyboard.press('Enter')
    const janela = page.getByRole('dialog', { name: 'A ponte foi cortada por dentro' })
    await expect(janela).toContainText('É segredo.')
    await janela.getByRole('combobox', { name: 'O leitor descobre em' }).selectOption({ index: 2 })
    await janela.getByRole('combobox', { name: 'Mais alguém sabe?' }).fill('Kael')
    await janela.getByRole('option', { name: /^Kael/ }).first().click()
    // Quem descobre costuma descobrir na cena do segredo.
    await expect(janela.getByRole('combobox', { name: 'Desde quando Kael sabe' })).toHaveValue(await janela.getByRole('combobox', { name: 'O leitor descobre em' }).inputValue())
    await janela.getByRole('combobox', { name: 'Desde quando Kael sabe' }).selectOption({ label: 'Desde sempre' })
    await janela.getByRole('combobox', { name: 'Como Kael sabe' }).selectOption({ label: 'Suspeita' })
    // De novo a mesma pessoa: a marca nova vai para a cena seguinte, sem duas iguais.
    await janela.getByRole('combobox', { name: 'Mais alguém sabe?' }).fill('Kael')
    await janela.getByRole('option', { name: /^Kael/ }).first().click()
    const desde = janela.getByRole('combobox', { name: 'Desde quando Kael sabe' })
    await expect(desde).toHaveCount(2)
    expect(await desde.first().inputValue()).not.toBe(await desde.last().inputValue())
    await janela.getByRole('button', { name: 'Tirar Kael' }).last().click()
    await semBarreira(page)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await janela.getByRole('button', { name: 'Pronto' }).click()
    await expect(cartao(page, 'A ponte foi cortada')).toContainText('Kael suspeita desde sempre.')
    await semBarreira(page)
    // Suspeitar não é saber.
    await page.getByRole('list', { name: 'Ver o que alguém sabe' }).getByRole('button', { name: 'Kael' }).click()
    await expect(page.getByRole('region', { name: 'O que Kael sabe' })).toContainText(/Suspeita de \d até aqui/)
    await page.getByRole('button', { name: 'Voltar a todos os segredos' }).click()

    await frase(page, 'A ponte foi cortada').click()
    await janela.getByRole('button', { name: 'Apagar' }).click()
    await janela.getByRole('button', { name: 'Apagar' }).last().click()
    await expect(cartao(page, 'A ponte foi cortada')).toHaveCount(0)
    await page.getByRole('button', { name: 'Desfazer' }).first().click()
    await expect(cartao(page, 'A ponte foi cortada')).toContainText('Kael suspeita desde sempre.')

    // A busca geral abre o segredo com a tela já aberta, e de novo depois de fechar.
    for (let i = 0; i < 2; i++) {
      await page.keyboard.press('ControlOrMeta+k')
      await page.getByRole('combobox', { name: 'Buscar no universo' }).fill('ponte foi cortada')
      await page.getByRole('option', { name: /A ponte foi cortada/ }).first().click()
      await expect(janela).toBeVisible()
      await janela.getByRole('button', { name: 'Pronto' }).click()
    }
  })
})

test('sem nada anotado, a tela já pede a primeira frase', async ({ page }) => {
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Vazio')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await irPara(page, /^Ajustes e dados/)
  await page.getByRole('radio', { name: 'Completo' }).click()
  await irPara(page, 'História')
  await openPart(page, 'Quem sabe o quê')
  await expect(page.getByText('Nenhum segredo anotado.')).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'O segredo, numa frase' })).toBeVisible()
})
