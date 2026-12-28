import AxeBuilder from '@axe-core/playwright'
import { irPara } from './areas.ts'
import { expect, test, type Page } from './fixtures.ts'

test.use({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true })

const comPrefs = (page: Page, prefs: object) =>
  page.addInitScript((p) => localStorage.setItem('papirus:prefs', JSON.stringify({ perfil: 'nenhum', tourDone: true, ...p })), prefs)

/** Letras com menos de 12 px (fora o que é enfeite), botões com menos de 30 px de altura e nomes cortados na barra. */
const medir = (page: Page) =>
  page.evaluate(() => {
    const visivel = (e: Element) => {
      const r = e.getBoundingClientRect()
      return r.width > 1 && r.height > 1 && !e.closest('[aria-hidden="true"], svg')
    }
    const nome = (e: Element) => `${e.className || e.tagName}: ${(e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 30)}`
    const letras = [...document.querySelectorAll('body *')].filter(
      (e) => visivel(e) && !e.matches('code, .book-hero-placeholder-author') && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12,
    )
    const toques = [...document.querySelectorAll('.btn, .btn-icon, .input, .tab, .start-chip, .rail-item')].filter((e) => visivel(e) && e.getBoundingClientRect().height < 30)
    const cortados = [...document.querySelectorAll('.rail-phone .rail-label')].filter((e) => visivel(e) && e.scrollWidth > e.clientWidth)
    return { letras: letras.map(nome), toques: toques.map(nome), cortados: cortados.map(nome) }
  })

for (const appScale of ['normal', 'maior'])
  test(`celular de 360 px, letra ${appScale}: nada abaixo de 12 px, e os nomes da barra cabem`, async ({ page }) => {
    await comPrefs(page, { appScale })
    await page.goto('/app/?exemplo')
    for (const area of ['Mundo', 'Fichas', 'Ligações', 'Mapas', 'Mesa', 'Personagens', 'O grupo sabe', 'Organizar', 'História', 'Publicar']) {
      // As partes da Mesa são abas da barra, não áreas.
      if (area === 'Personagens' || area === 'O grupo sabe') await page.getByRole('navigation', { name: 'Áreas' }).getByRole('tab', { name: area }).click()
      else await irPara(page, area)
      await page.waitForTimeout(500)
      // Com a letra maior, a barra tem o limite dela (as outras letras só crescem).
      expect(await medir(page), area).toEqual({ letras: [], toques: [], cortados: [] })
    }
  })

for (const colorScheme of ['light', 'dark'] as const)
  test(`Oficina: as cores das trilhas se leem (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    await comPrefs(page, { sector: 'oficina' })
    const contraste = async () => (await new AxeBuilder({ page }).withRules(['color-contrast']).analyze()).violations.flatMap((v) => v.nodes.map((n) => `${n.target.join(' ')} ${n.any[0]?.message}`))
    for (const guia of ['Romance', 'Estrutura', 'Fundamentos']) {
      await page.goto('/app/')
      await page.getByRole('tab', { name: 'Biblioteca' }).click()
      await page.waitForTimeout(500)
      expect(await contraste(), 'Biblioteca').toEqual([])
      await page.locator('.oficina-genre').filter({ has: page.getByText(guia, { exact: true }) }).first().click()
      await page.waitForTimeout(500)
      expect(await contraste(), String(guia)).toEqual([])
    }
  })
