import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from './fixtures.ts'
import { irPara } from './areas.ts'

/*
 * A pergunta da primeira vez (plano 08, fase 1): Escrever, Criar um mundo, Mestrar ou Só conhecer.
 * A resposta escolhe só onde se começa; nada fica trancado.
 */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
test.describe.configure({ timeout: 60_000 })

/** Gente nova de verdade: tira a resposta e o "já usava" que os outros testes ganham. */
async function genteNova(page: Page) {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('perfil-novo')) return
    sessionStorage.setItem('perfil-novo', '1')
    const prefs = JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}')
    delete prefs.perfil
    delete prefs.firstSteps
    localStorage.setItem('papirus:prefs', JSON.stringify(prefs))
  })
  await page.goto('/app/')
}

const pergunta = (page: Page) => page.getByRole('region', { name: 'O que você quer fazer no Papirus?' })

async function ajustes(page: Page) {
  const teclado = page.getByRole('button', { name: 'Fechar o teclado' })
  if (await teclado.isVisible()) await teclado.click()
  await irPara(page, 'Menu', { exact: true })
  await page.locator('#menu-mais').getByRole('button', { name: /^Ajustes e dados/ }).click()
}

async function nivel(page: Page) {
  await ajustes(page)
  await page.getByRole('navigation', { name: 'Categorias dos ajustes' }).getByRole('button', { name: /^Universo/ }).click()
  return page.getByRole('radio', { name: 'Simples' })
}

test('a pergunta aparece na primeira vez, sem erros de acessibilidade, e o Pular vale depois de recarregar', async ({ page }) => {
  await genteNova(page)
  await expect(pergunta(page)).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Nome do novo universo' })).toHaveCount(0)
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    const { violations } = await new AxeBuilder({ page }).include('.perfil-pergunta').analyze()
    expect(violations.map((v) => v.id), colorScheme).toEqual([])
  }

  await page.getByRole('button', { name: 'Pular esta pergunta' }).click()
  await expect(page.getByRole('textbox', { name: 'Nome do novo universo' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('textbox', { name: 'Nome do novo universo' })).toBeVisible()
  await expect(pergunta(page)).toHaveCount(0)
})

test('Escrever uma história: o primeiro universo nasce no Simples, como antes', async ({ page }) => {
  await genteNova(page)
  await pergunta(page).getByRole('button', { name: /Escrever uma história/ }).click()
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Maré')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect(await nivel(page)).toHaveAttribute('aria-checked', 'true')
})

test('Criar um mundo: abre nas Fichas, no Completo', async ({ page }) => {
  await genteNova(page)
  await pergunta(page).getByRole('button', { name: /Criar um mundo/ }).click()
  await expect(page.getByRole('heading', { name: 'Comece seu mundo' })).toBeVisible()
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Ilhas')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect(page.getByRole('button', { name: 'Nova ficha' }).first()).toBeVisible()
  await expect(await nivel(page)).toHaveAttribute('aria-checked', 'false')
  await expect(page.getByRole('radio', { name: 'Completo' })).toHaveAttribute('aria-checked', 'true')
})

test('Mestrar RPG abre nas Campanhas, e dá para escolher outro caminho', async ({ page }) => {
  await genteNova(page)
  await pergunta(page).getByRole('button', { name: /Mestrar RPG/ }).click()
  await expect(page.getByRole('navigation', { name: 'Setores' }).getByRole('button', { name: 'Campanhas' })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('textbox', { name: 'Nome da campanha' })).toBeVisible()

  await page.getByRole('button', { name: 'Escolher outro caminho' }).click()
  await expect(pergunta(page)).toBeVisible()
})

test('quem vem de "Começar a escrever" já tem resposta, e ainda pode escolher outro caminho', async ({ page }) => {
  // O ajudante do e2e devolve o "pulou" a cada página: tira só na chegada vinda da apresentação.
  await page.addInitScript(() => {
    if (!location.search.includes('escrever')) return
    const prefs = JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}')
    delete prefs.perfil
    localStorage.setItem('papirus:prefs', JSON.stringify(prefs))
  })
  await page.goto('/')
  await page.getByRole('link', { name: 'Começar a escrever' }).first().click()
  await expect(page.getByRole('textbox', { name: 'Nome do novo universo' })).toBeVisible()
  await expect(pergunta(page)).toHaveCount(0)
  await expect(page).not.toHaveURL(/escrever/)
  await page.getByRole('button', { name: 'Escolher outro caminho' }).click()
  await expect(pergunta(page)).toBeVisible()
  await page.waitForTimeout(500)
  await expect(pergunta(page)).toBeVisible()
})

test('Só quero conhecer abre o exemplo; de volta, a opção leva a ele de novo', async ({ page }) => {
  await genteNova(page)
  await pergunta(page).getByRole('button', { name: /Só quero conhecer/ }).click()
  await expect(page.getByRole('heading', { name: 'Exemplo — Terra de Oz' })).toBeVisible()
  await page.getByRole('button', { name: 'Sair deste universo' }).click()
  await expect(pergunta(page).getByRole('button', { name: /Voltar ao exemplo/ })).toBeVisible()
})

test('quem já usa escolhe o perfil em Ajustes › Menu e ajuda', async ({ page }) => {
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Já uso')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await ajustes(page)
  await page.getByRole('navigation', { name: 'Categorias dos ajustes' }).getByRole('button', { name: 'Menu e ajuda' }).click()
  const perfil = page.getByRole('radiogroup', { name: 'O que você faz no Papirus' })
  await expect(perfil.getByRole('radio', { name: 'Um pouco de tudo' })).toHaveAttribute('aria-checked', 'true')
  await perfil.getByRole('radio', { name: 'Crio mundos' }).click()
  await expect(perfil.getByRole('radio', { name: 'Crio mundos' })).toHaveAttribute('aria-checked', 'true')
})
