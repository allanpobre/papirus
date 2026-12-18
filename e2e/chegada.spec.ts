import AxeBuilder from '@axe-core/playwright'
import { sairDoUniverso } from './areas.ts'
import { expect, test, type Page } from './fixtures.ts'

// Plano 11, fase 5a: a Chegada aparece na primeira abertura do dia (ou depois de 4 horas fora), não depois de criar o universo.
async function ligarChegada(page: Page) {
  await page.evaluate(() => {
    const prefs = JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}')
    localStorage.setItem('papirus:prefs', JSON.stringify({ ...prefs, chegada: true }))
  })
}

/**
 * Faz de conta que a pessoa esteve aqui há dois dias: antes de cada abertura, o registro "visto" de todo universo
 * volta no tempo (o app grava "agora" ao sair da página, por isso não dá para mexer nele só uma vez).
 */
async function estiveAquiHaDoisDias(page: Page) {
  await page.addInitScript(() => {
    try {
      const dois = new Date(Date.now() - 2 * 86_400_000).toISOString()
      for (const k of Object.keys(localStorage)) if (k.startsWith('papirus:visto:')) localStorage.setItem(k, dois)
    } catch {
      // Sem armazenamento: o teste falha por falta da Chegada, com a causa à vista.
    }
  })
}

test('a Chegada: não aparece logo depois de criar, aparece no outro dia, uma vez por sessão, e o bilhete vem junto', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 780 })
  await page.goto('/app/')
  await ligarChegada(page)
  await page.reload()
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Chegada')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect(page.getByRole('navigation', { name: 'Áreas' })).toBeVisible()
  const chegada = page.getByRole('dialog', { name: 'Boas-vindas' })
  await expect(chegada).toHaveCount(0)

  // Um bilhete e uma cena com texto para a Chegada ter o que mostrar.
  await page.getByRole('button', { name: 'Começar a escrever' }).first().click()
  await page.getByRole('textbox', { name: 'Texto da cena' }).click()
  await page.keyboard.type('O vento virou de repente e a casa começou a girar sobre o campo vazio.')
  await expect(page.getByRole('status').first()).toBeVisible()

  // Outro dia: a Chegada aparece ao abrir de novo.
  await estiveAquiHaDoisDias(page)
  await page.reload()
  await expect(chegada).toBeVisible()
  await expect(chegada).toContainText('Bom te ver.')
  await expect(chegada).toContainText('Hoje é dia de…')
  await expect(chegada.getByRole('button', { name: /^Escrever/ })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])

  // "Só quero olhar" fecha, e recarregar na mesma sessão não traz a Chegada de novo.
  await chegada.getByRole('button', { name: 'Só quero olhar' }).click()
  await expect(chegada).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('navigation', { name: 'Áreas' })).toBeVisible()
  await expect(chegada).toHaveCount(0)
})

test('a Chegada leva para onde a pessoa escolhe, e desligada em Ajustes não aparece', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 })
  await page.goto('/app/')
  await ligarChegada(page)
  await page.reload()
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Escolha')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect(page.getByRole('navigation', { name: 'Áreas' })).toBeVisible()
  await estiveAquiHaDoisDias(page)
  await page.reload()
  const chegada = page.getByRole('dialog', { name: 'Boas-vindas' })
  await chegada.getByRole('button', { name: /^Cuidar do mundo/ }).click()
  await expect(chegada).toHaveCount(0)
  await expect(page.getByRole('heading', { name: /Fichas/ }).first()).toBeVisible()

  // Desligar a Chegada: no outro dia, o universo abre direto.
  await page.evaluate(() => {
    const prefs = JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}')
    localStorage.setItem('papirus:prefs', JSON.stringify({ ...prefs, chegada: false }))
  })
  await page.evaluate(() => sessionStorage.clear())
  await page.reload()
  await expect(page.getByRole('navigation', { name: 'Áreas' })).toBeVisible()
  await expect(chegada).toHaveCount(0)
})

test('o convite único: aparece na primeira vez, "Não mostrar mais" desliga, e na segunda não volta', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 })
  await page.goto('/app/')
  await ligarChegada(page)
  await page.reload()
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Convite')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect(page.getByRole('navigation', { name: 'Áreas' })).toBeVisible()
  await estiveAquiHaDoisDias(page)
  await page.reload()
  const chegada = page.getByRole('dialog', { name: 'Boas-vindas' })
  await expect(chegada.getByRole('note')).toContainText('Esta tela aparece na primeira abertura do dia')

  // Fecha sem desligar; no outro dia as boas-vindas voltam, mas sem o convite.
  await chegada.getByRole('button', { name: 'Só quero olhar' }).click()
  await page.evaluate(() => sessionStorage.clear())
  await page.reload()
  await expect(chegada).toBeVisible()
  await expect(chegada.getByRole('note')).toHaveCount(0)

  // O convite aparece uma vez só por aparelho: apagar a marca o traz de novo, e "Não mostrar mais" desliga.
  await page.evaluate(() => {
    sessionStorage.clear()
    localStorage.removeItem('papirus:boas-vindas:convite')
  })
  await page.reload()
  await chegada.getByRole('button', { name: 'Não mostrar mais' }).click()
  await expect(chegada).toHaveCount(0)
  const desligada = await page.evaluate(() => JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}').chegada)
  expect(desligada).toBe(false)
})

test('a Biblioteca diz onde a pessoa parou, no cartão de continuar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 })
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Parada')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect(page.getByRole('navigation', { name: 'Áreas' })).toBeVisible()
  await page.getByRole('button', { name: 'Começar a escrever' }).first().click()
  await page.getByRole('textbox', { name: 'Título da cena' }).fill('A ponte quebrada')
  const editor = page.getByRole('textbox', { name: 'Texto da cena' })
  await editor.click()
  await page.keyboard.type('Os lobos chegaram antes do amanhecer.')
  await expect(page.getByRole('status').first()).toBeVisible()
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await sairDoUniverso(page)
  await expect(page.locator('.hub-continue')).toContainText('Você parou em “A ponte quebrada”')
})

test('a Chegada de noite (luz quente) e de tarde: sem violações de acessibilidade', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 780 })
  await page.goto('/app/')
  await ligarChegada(page)
  await page.reload()
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Noite')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect(page.getByRole('navigation', { name: 'Áreas' })).toBeVisible()
  await estiveAquiHaDoisDias(page)
  for (const [hora, luz] of [[22, 'noite'], [15, 'tarde']] as const) {
    await page.evaluate(() => sessionStorage.clear())
    await page.clock.setFixedTime(new Date(2026, 11, 18, hora, 0, 0))
    await page.reload()
    const chegada = page.getByRole('dialog', { name: 'Boas-vindas' })
    await expect(chegada).toBeVisible()
    await expect(chegada).toHaveAttribute('data-light', luz)
    const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    expect(violations.map((v) => `${luz} ${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
  }
})
