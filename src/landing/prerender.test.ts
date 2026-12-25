// @vitest-environment node
import { existsSync } from 'node:fs'
import { expect, it } from 'vitest'
import { headTags, publicUrl, renderLanding } from '../../vite.apresentacao.ts'

const conteudo = (tags: ReturnType<typeof headTags>, nome: string) => tags.find((t) => t.attrs?.property === nome || t.attrs?.name === nome)?.attrs?.content

it('a apresentação se escreve em HTML, sem navegador: é o que os buscadores leem', async () => {
  const html = await renderLanding()
  for (const texto of ['Seu mundo, ', 'escrito, jogado, mapeado e lido', 'Do manuscrito ao livro na mão.', 'O mesmo mundo, agora na mesa.', 'O Alienista', 'Funciona sem internet']) expect(html).toContain(texto)
  expect(html).toContain('href="app/?exemplo=alienista"')
  expect(html).toContain('href="privacidade/"')
}, 30_000)

it('o link mandado numa conversa tem imagem, com endereço inteiro; o app e os links de leitura não vão para buscadores', () => {
  for (const pagina of ['apresentacao', 'app', 'privacidade'] as const) expect(conteudo(headTags(pagina), 'og:image')).toBe(`${publicUrl()}imagem-do-link.jpg`)
  expect(conteudo(headTags('mesa'), 'og:image')).toBe(`${publicUrl()}imagem-da-mesa.jpg`)
  expect(conteudo(headTags('ler'), 'og:image')).toBe(`${publicUrl()}imagem-de-leitura.jpg`)
  expect(conteudo(headTags('mundo'), 'og:image')).toBe(`${publicUrl()}imagem-do-mundo.jpg`)
  expect(publicUrl()).toMatch(/^https:\/\/.+\/$/)
  for (const imagem of ['do-link', 'da-mesa', 'de-leitura', 'do-mundo']) expect(existsSync(`public/imagem-${imagem}.jpg`)).toBe(true)
  const oficial = (p: Parameters<typeof headTags>[0]) => headTags(p).find((t) => t.attrs?.rel === 'canonical')?.attrs?.href
  expect(oficial('privacidade')).toBe(`${publicUrl()}privacidade/`)
  expect(oficial('app')).toBeUndefined()
  for (const entrada of ['mesa', 'ler', 'mundo'] as const) expect(oficial(entrada)).toBeUndefined()
})
