import AxeBuilder from '@axe-core/playwright'
import { gaveta, irPara } from './areas.ts'
import { expect, test, type Page } from './fixtures.ts'

/* O som de ambiente da sessão: o teste escuta o que sairia do aparelho. */

const escutar = () => {
  const w = window as unknown as { ouvido?: AnalyserNode }
  const ligar = AudioNode.prototype.connect
  AudioNode.prototype.connect = function (this: AudioNode, ...a: unknown[]) {
    if (a[0] instanceof AudioDestinationNode && !w.ouvido) {
      w.ouvido = this.context.createAnalyser()
      w.ouvido.fftSize = 32768
      ;(ligar as (n: AudioNode) => AudioNode).call(this, w.ouvido)
    }
    return (ligar as (...x: unknown[]) => AudioNode).apply(this, a)
  } as typeof ligar
}

/** A força do que está tocando agora (0 = silêncio). */
const forca = (page: Page) =>
  page.evaluate(() => {
    const o = (window as unknown as { ouvido?: AnalyserNode }).ouvido
    if (!o || o.context.state !== 'running') return 0
    const v = new Float32Array(o.fftSize)
    o.getFloatTimeDomainData(v)
    return Math.sqrt(v.reduce((s, x) => s + x * x, 0) / v.length)
  })

const entrar = async (page: Page) => {
  await page.goto('/app/?exemplo')
  await irPara(page, /^Mesa/)
  await page.getByRole('button', { name: 'Começar agora' }).click()
  await page.getByRole('button', { name: 'Começar a jogar' }).click()
}

test.beforeEach(({ page }) => page.addInitScript(escutar))

test('no computador: começa calado, acompanha a cena e a luta, e o volume vale na hora', async ({ page }) => {
  await entrar(page)
  const som = await gaveta(page, 'Som')
  await expect(som.getByRole('button', { name: 'Desligado' })).toHaveAttribute('aria-pressed', 'true')
  expect(await forca(page)).toBe(0)

  await som.getByRole('button', { name: /^Acompanhar a cena/ }).click()
  await expect.poll(() => forca(page)).toBeGreaterThan(0.002)
  await page.getByRole('button', { name: 'Começar a cena', exact: true }).first().click()
  await expect(som.getByRole('button', { name: /^Acompanhar a cena/ })).toContainText('agora: Pássaros')
  await page.getByRole('button', { name: 'Luta!' }).click()
  await expect(som.getByRole('button', { name: /^Acompanhar a cena/ })).toContainText('agora: Tambores de luta')

  // Um som escolhido fica, seja qual for a cena; volume no zero é silêncio.
  await som.getByRole('button', { name: 'Chuva' }).click()
  await expect.poll(() => forca(page)).toBeGreaterThan(0.01)
  await som.getByRole('slider', { name: 'Volume' }).fill('0')
  await expect.poll(() => forca(page)).toBeLessThan(0.0005)
  await som.getByRole('slider', { name: 'Volume' }).fill('0.6')
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([])

  // Recarregou: a escolha ficou, e o som volta no primeiro toque.
  await expect(page.getByText('Salvo').first()).toBeAttached()
  await page.reload()
  await page.getByRole('navigation', { name: 'À mão' }).getByRole('button', { name: 'Grupo' }).click()
  await expect.poll(() => forca(page)).toBeGreaterThan(0.01)

  // Sair da sessão cala.
  await page.getByRole('button', { name: 'Mais da sessão' }).click()
  await page.getByRole('button', { name: 'Sair do modo sessão' }).click()
  await expect.poll(() => forca(page)).toBe(0)
})

test.describe('no celular', () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true })

  test('o som mora no ⋯ e continua com a janela fechada', async ({ page }) => {
    await entrar(page)
    await page.getByRole('button', { name: 'Mais da sessão' }).click()
    await page.getByRole('button', { name: 'Som', exact: true }).click()
    const som = page.getByRole('dialog', { name: 'Som' })
    await som.getByRole('button', { name: 'Fogueira' }).click()
    await page.keyboard.press('Escape')
    await expect(som).toHaveCount(0)
    await expect.poll(() => forca(page)).toBeGreaterThan(0.004)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
})
