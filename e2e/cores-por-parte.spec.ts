import { expect, test, type Page } from './fixtures.ts'
import { fecharModos, verModos } from './areas.ts'

// Cada parte do Mundo e da Mesa (barra de baixo) e cada modo (no alto) com a sua cor, em todos os temas, e com contraste.
// Antes só a Escrita (e a Fichas) tinham cor; no Vinho e ouro a moldura apagava todas.
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

const TEMAS: [string, { theme: string; accent: string }][] = [
  ['Vinho e ouro, claro', { theme: 'claro', accent: 'vinho' }],
  ['Vinho e ouro, escuro', { theme: 'escuro', accent: 'vinho' }],
  ['Floresta, claro', { theme: 'claro', accent: 'floresta' }],
  ['Floresta, escuro', { theme: 'escuro', accent: 'floresta' }],
  ['Noite, claro', { theme: 'claro', accent: 'noite' }],
  ['Noite, escuro', { theme: 'escuro', accent: 'noite' }],
]

type Cor = { nome: string; cor: string; fundo: string; razao: number; aberto: boolean }

/** A cor do ícone (ou da letra) de cada botão, o fundo que realmente está atrás e a razão de contraste. */
function medir(page: Page, seletor: string, alvo: 'icone' | 'letra'): Promise<Cor[]> {
  return page.evaluate(
    ([sel, quem]) => {
      const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number)
      const lum = ([r, g, b]: number[]) => {
        const [x, y, z] = [r, g, b].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v! + 0.055) / 1.055) ** 2.4))
        return 0.2126 * x! + 0.7152 * y! + 0.0722 * z!
      }
      const fundoDe = (el: Element | null): string => {
        for (let e = el; e; e = e.parentElement) {
          const c = getComputedStyle(e).backgroundColor
          const a = rgb(c)[3]
          if (c !== 'transparent' && (a === undefined || a > 0.5)) return c
        }
        return 'rgb(255, 255, 255)'
      }
      return [...document.querySelectorAll<HTMLElement>(sel)]
        .filter((b) => b.getBoundingClientRect().width > 0)
        .map((b) => {
          const alvoEl = quem === 'icone' ? (b.querySelector('svg') as Element) : (b.querySelector('.app-mode-label') as Element)
          const cor = getComputedStyle(alvoEl).color
          const fundo = fundoDe(b)
          const [l1, l2] = [lum(rgb(cor)), lum(rgb(fundo))].sort((p, q) => q - p)
          return {
            nome: (b.getAttribute('title') ?? b.textContent ?? '').trim(),
            cor,
            fundo,
            razao: (l1! + 0.05) / (l2! + 0.05),
            aberto: b.getAttribute('aria-current') === 'page' || b.getAttribute('aria-current') === 'true' || b.getAttribute('aria-selected') === 'true',
          }
        })
    },
    [seletor, alvo] as const,
  )
}

for (const [nome, prefs] of TEMAS) {
  test(`cores por parte e por modo: ${nome}`, async ({ page }) => {
    await page.addInitScript((p) => {
      const atual = JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}')
      localStorage.setItem('papirus:prefs', JSON.stringify({ ...atual, ...p }))
    }, prefs)
    await page.goto('/app/?exemplo')
    const dosModos: Record<string, Cor> = {}
    for (const modo of ['Escrita', 'Mundo', 'Mesa', 'Organizar']) {
      // Os modos moram na folha do universo (o botão com a capa, no alto).
      await (await verModos(page)).getByRole('button', { name: modo, exact: true }).click()
      await page.waitForTimeout(500)

      // As partes (menos o Menu): cada uma com uma cor própria, que se vê sobre a barra. A aberta fica de fora (no vinho é amarelo cheio).
      const partes = (await medir(page, '.rail-phone .rail-item', 'icone')).filter((p) => !/^(Menu|Mais áreas)$/.test(p.nome))
      // (O Organizar tem só duas partes: Para arrumar e Completar.)
      expect(partes.length, `partes de ${modo}`).toBeGreaterThanOrEqual(modo === 'Organizar' ? 2 : 4)
      const fechadas = partes.filter((p) => !p.aberto)
      expect(new Set(fechadas.map((p) => p.cor)).size, `cores distintas em ${modo}: ${fechadas.map((p) => `${p.nome}=${p.cor}`).join(', ')}`).toBe(fechadas.length)
      for (const p of fechadas) expect(p.razao, `${modo} › ${p.nome} (${p.cor} sobre ${p.fundo})`).toBeGreaterThanOrEqual(3)

      // Os modos, na folha do universo: a letra de cada um se lê (4,5:1), inclusive o aberto.
      await expect((await verModos(page)).getByRole('button', { name: modo, exact: true })).toHaveAttribute('aria-current', 'true')
      await page.waitForTimeout(300)
      const letras = await medir(page, '.universe-sheet .app-mode', 'letra')
      await fecharModos(page)
      expect(letras).toHaveLength(4)
      for (const l of letras) expect(l.razao, `modo ${l.nome} com ${modo} aberto (${l.cor} sobre ${l.fundo})`).toBeGreaterThanOrEqual(4.5)
      const fechados = letras.filter((l) => !l.aberto)
      expect(new Set(fechados.map((l) => l.cor)).size, 'os modos fechados têm cores diferentes').toBe(fechados.length)
      const este = letras.find((l) => l.nome.startsWith(modo))
      if (este) dosModos[modo] = este
    }
    // Quando fechados, os quatro modos têm cada um a sua cor (o aberto no vinho é amarelo, de propósito).
    expect(Object.keys(dosModos)).toHaveLength(4)
  })
}
