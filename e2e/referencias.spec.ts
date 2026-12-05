import { expect, test } from './fixtures.ts'
import { fichaModo, openPart, abaFicha, abrirRegua } from './areas.ts'

/*
 * Referências da ficha (o mural do que a inspirou), no celular: imagem, link e trecho, com o que se pegou
 * de cada um. Só o autor vê: "como o leitor", o mural some.
 */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
// Um PNG de 2x2 pixels.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVR4nGP8z8DwnwEJMDEgARQOAEsFAgHC5n9hAAAAAElFTkSuQmCC', 'base64')

test('o mural de referências: imagem, link e trecho, com o que se pegou; o leitor não vê', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await openPart(page, 'Fichas')
  await page.getByRole('region', { name: 'Lista de fichas' }).getByRole('button', { name: /^Kael/ }).first().click()
  await fichaModo(page, 'Editar')
  await page.locator('summary', { hasText: 'Referências' }).click()
  const novo = page.getByRole('group', { name: 'Nova referência' })

  // Um trecho, com o que se pegou dele e o que ele não é.
  await novo.getByRole('button', { name: 'Trecho' }).click()
  const cartas = page.locator('.refs-edit .ref-card')
  await cartas.last().getByRole('textbox', { name: 'Título da referência' }).fill('Arya Stark')
  await cartas.last().getByRole('textbox', { name: 'O trecho' }).fill('Um homem não tem nome.')
  await cartas.last().getByRole('group', { name: 'O que peguei daqui' }).getByRole('button', { name: 'personalidade' }).click()
  await cartas.last().getByRole('textbox', { name: 'O que não é' }).fill('Não é nobre')
  // Um link.
  await novo.getByRole('button', { name: 'Link' }).click()
  await cartas.last().getByRole('textbox', { name: 'Endereço' }).fill('https://example.com/porto')
  await cartas.last().getByRole('textbox', { name: 'Título da referência' }).fill('Porto de inverno')
  // Uma imagem.
  await page.locator('.refs-add input[type=file]').setInputFiles({ name: 'ref.png', mimeType: 'image/png', buffer: PNG })
  await expect(cartas).toHaveCount(3)
  await expect(cartas.last().locator('img.ref-image')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

  // Lendo: o mural, marcado como só do autor.
  await fichaModo(page, 'Ler')
  await abaFicha(page, 'Referências')
  const mural = page.getByRole('region', { name: 'Referências', exact: true })
  await expect(mural).toContainText('só você vê')
  await expect(mural.locator('blockquote')).toHaveText('Um homem não tem nome.')
  await expect(mural).toContainText('personalidade')
  await expect(mural).toContainText('Não é: Não é nobre')
  await expect(mural.getByRole('link', { name: /example\.com\/porto/ })).toHaveAttribute('href', 'https://example.com/porto')
  await expect(mural.locator('img.ref-image')).toBeVisible()

  // Como o leitor: o mural some.
  await abrirRegua(page)
  await page.getByRole('group', { name: 'Ponto da história' }).getByText('Ver como o leitor').click()
  await expect(page.getByRole('region', { name: 'Referências', exact: true })).toHaveCount(0)
})

test('cara de mural: endereço de imagem e vídeo do YouTube viram figura, e o vídeo abre no YouTube', async ({ page }) => {
  // As figuras vêm direto do site; no teste, o site responde com uma imagem feita aqui.
  const figura = (cor: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="420"><rect width="100%" height="100%" fill="${cor}"/></svg>`
  await page.route('https://imagens.exemplo.com/**', (r) => r.fulfill({ contentType: 'image/svg+xml', body: figura('#5b7c8a') }))
  await page.route('https://i.ytimg.com/**', (r) => r.fulfill({ contentType: 'image/svg+xml', body: figura('#333') }))
  await page.goto('/app/?exemplo=ostria')
  await openPart(page, 'Fichas')
  await page.getByRole('region', { name: 'Lista de fichas' }).getByRole('button', { name: /^Kael/ }).first().click()
  await fichaModo(page, 'Ler')

  // Colados na faixa do alto: viram figura ali mesmo.
  const faixa = page.getByRole('region', { name: 'Referências desta ficha' })
  await faixa.getByRole('button', { name: 'Nova referência' }).click()
  const campo = faixa.getByRole('textbox', { name: 'Colar uma referência' })
  for (const t of ['https://imagens.exemplo.com/porto.jpg', 'https://youtu.be/dQw4w9WgXcQ', 'https://example.com/pagina']) {
    await campo.fill(t)
    await campo.press('Enter')
  }
  await expect(faixa.locator('img.ref-tile-img')).toHaveCount(2)
  await expect(faixa.getByRole('button', { name: 'Abrir referência: example.com' })).toBeVisible()

  // No mural: a figura inteira, o site embaixo; o vídeo abre em grande com o caminho para o YouTube.
  await abaFicha(page, 'Referências')
  const mural = page.getByRole('region', { name: 'Referências', exact: true })
  await expect(mural.locator('img.ref-image')).toHaveCount(2)
  await expect(mural.getByRole('link', { name: 'YouTube' })).toHaveAttribute('href', 'https://youtu.be/dQw4w9WgXcQ')
  await mural.getByRole('button', { name: 'Abrir referência: Vídeo do YouTube' }).click()
  const janela = page.getByRole('dialog', { name: 'Vídeo do YouTube' })
  await expect(janela.getByRole('link', { name: 'Ver no YouTube' })).toHaveAttribute('href', 'https://youtu.be/dQw4w9WgXcQ')
  await expect(janela.getByRole('link', { name: 'Ver o vídeo no YouTube' })).toHaveAttribute('target', '_blank')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('música do Spotify ganha capa e nome; na aba Referências fica só o mural, com o "+" dele', async ({ page }) => {
  // O app pergunta a capa ao Spotify; no teste, o "Spotify" responde daqui.
  const musica = 'https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT?si=abc'
  await page.route('https://open.spotify.com/oembed**', (r) =>
    r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ title: 'Canção do Porto', thumbnail_url: 'https://capas.spotifycdn.com/porto' }) }),
  )
  await page.route('https://capas.spotifycdn.com/**', (r) => r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="100%" height="100%" fill="#1db954"/></svg>' }))
  await page.goto('/app/?exemplo=ostria')
  await openPart(page, 'Fichas')
  await page.getByRole('region', { name: 'Lista de fichas' }).getByRole('button', { name: /^Kael/ }).first().click()
  await fichaModo(page, 'Ler')

  const faixa = page.getByRole('region', { name: 'Referências desta ficha' })
  await faixa.getByRole('button', { name: 'Nova referência' }).click()
  await faixa.getByRole('textbox', { name: 'Colar uma referência' }).fill(musica)
  await faixa.getByRole('textbox', { name: 'Colar uma referência' }).press('Enter')
  await expect(faixa.getByRole('button', { name: 'Abrir referência: Canção do Porto' }).locator('img.ref-tile-img')).toBeVisible()

  // Na aba Referências: a faixa do alto some (nada em dobro) e o mural mostra a capa, o nome e "Spotify".
  await abaFicha(page, 'Referências')
  await expect(page.getByRole('region', { name: 'Referências desta ficha' })).toHaveCount(0)
  const mural = page.getByRole('region', { name: 'Referências', exact: true })
  await expect(mural.locator('img.ref-image')).toHaveCount(1)
  await expect(mural.locator('.ref-title')).toHaveText('Canção do Porto')
  await expect(mural.getByRole('link', { name: 'Spotify' })).toHaveAttribute('href', musica)

  // O mural tem o "+" dele.
  await mural.getByRole('button', { name: 'Nova referência' }).click()
  await mural.getByRole('textbox', { name: 'Colar uma referência' }).fill('Arya Stark')
  await mural.getByRole('textbox', { name: 'Colar uma referência' }).press('Enter')
  await expect(mural.locator('.ref-card.is-obra')).toContainText('Arya Stark')

  // Aberta em grande: "Ouvir no Spotify".
  await mural.getByRole('button', { name: 'Abrir referência: Canção do Porto' }).click()
  const janela = page.getByRole('dialog', { name: 'Canção do Porto' })
  await expect(janela.getByRole('link', { name: 'Ouvir no Spotify' })).toHaveAttribute('href', musica)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})
