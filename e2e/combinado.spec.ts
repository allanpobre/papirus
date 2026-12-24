import AxeBuilder from '@axe-core/playwright'
import { readFile } from 'node:fs/promises'
import { irPara } from './areas.ts'
import { expect, test, type Page } from './fixtures.ts'

/** Um universo com uma cena escrita ontem; hoje, nada ainda. */
async function escreveuOntem(page: Page) {
  await page.clock.setFixedTime(new Date(2026, 9, 6, 20, 0))
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Maré Baixa')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await page.getByRole('region', { name: 'O próximo passo' }).getByRole('button', { name: 'Começar a escrever' }).click()
  const texto = page.getByRole('textbox', { name: 'Texto da cena' })
  await texto.click()
  await page.keyboard.type('A maré levou o barco.')
  await page.waitForTimeout(1200)
  // Quarta-feira, 7 de outubro, 7h.
  await page.clock.setFixedTime(new Date(2026, 9, 7, 7, 0))
  await page.reload()
  await irPara(page, 'Início')
}

test('o combinado: a oferta, a hora na agenda, o lembrete do dia e o relógio', async ({ page }) => {
  await escreveuOntem(page)
  const oferta = page.getByRole('region', { name: 'Quando você quer escrever?' })
  await oferta.getByRole('button', { name: 'Escolher o momento' }).click()
  const janela = page.getByRole('dialog', { name: 'Quando você quer escrever?' })
  await expect(janela.getByRole('button', { name: 'Combinar' })).toBeDisabled()
  await janela.getByRole('button', { name: 'Depois do café' }).click()
  await janela.getByRole('button', { name: '5 minutos', exact: true }).click()
  await janela.getByRole('button', { name: 'domingo' }).click()
  await janela.getByRole('button', { name: 'sábado' }).click()
  await janela.getByLabel('Hora do aviso (se quiser)').fill('07:30')
  await expect(janela.getByRole('status')).toHaveText('Depois do café, escrever 5 minutos, de segunda a sexta, com aviso às 07:30.')
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity))
  const { violations } = await new AxeBuilder({ page }).include('.modal').analyze()
  expect(violations.map((v) => v.id)).toEqual([])
  await janela.getByRole('button', { name: 'Combinar' }).click()

  // A agenda do aparelho: o arquivo repete nos dias; o link do Google não leva o que a pessoa escreveu.
  const pronto = page.getByRole('dialog', { name: 'Combinado' })
  const [baixado] = await Promise.all([page.waitForEvent('download'), pronto.getByRole('button', { name: 'Pôr na agenda' }).click()])
  expect(baixado.suggestedFilename()).toBe('escrever-no-papirus.ics')
  const ics = await readFile(await baixado.path(), 'utf8')
  expect(ics).toContain('DTSTART:20261007T073000')
  expect(ics).toContain('BYDAY=MO,TU,WE,TH,FR')
  expect(decodeURIComponent((await pronto.getByRole('link', { name: 'Google Agenda' }).getAttribute('href')) ?? '')).not.toContain('café')
  await pronto.getByRole('button', { name: 'Pronto' }).click()

  // Hoje é dia: o Início lembra, e "Começar agora" abre a cena com o relógio.
  const hoje = page.getByRole('region', { name: 'Combinado de hoje' })
  await expect(hoje).toContainText('Depois do café, escrever 5 minutos.')
  await expect(oferta).toHaveCount(0)
  await hoje.getByRole('button', { name: 'Começar agora' }).click()
  await expect(page.getByRole('timer', { name: /^Sprint: faltam [45]:/ })).toBeVisible()
  await page.getByRole('textbox', { name: 'Texto da cena' }).click()
  await page.keyboard.press('ControlOrMeta+End')
  await page.keyboard.type(' E voltou vazio.')
  await irPara(page, 'Início')
  await expect(hoje).toHaveCount(0)

  // Aberto de um dia para o outro, sem recarregar: quinta lembra de novo, e as palavras contam na quinta.
  await page.clock.setFixedTime(new Date(2026, 9, 8, 7, 0))
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await hoje.getByRole('button', { name: 'Começar agora' }).click()
  await page.getByRole('textbox', { name: 'Texto da cena' }).click()
  await page.keyboard.press('ControlOrMeta+End')
  await page.keyboard.type(' Ninguém perguntou.')
  await irPara(page, 'Início')
  await expect(page.getByRole('region', { name: 'O próximo passo' })).toBeVisible()
  await expect(hoje).toHaveCount(0)

  // Sexta: tirar pelo próprio Início não traz a oferta de volta.
  await page.clock.setFixedTime(new Date(2026, 9, 9, 7, 0))
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await hoje.getByRole('button', { name: 'Mudar' }).click()
  await expect(janela.getByRole('button', { name: 'Tirar' })).toBeVisible()
  await janela.getByRole('button', { name: 'Tirar' }).click()
  await expect(hoje).toHaveCount(0)
  await expect(oferta).toHaveCount(0)
})

test('dia fora do combinado: nada aparece, nem cobrança', async ({ page }) => {
  await page.addInitScript(() => {
    const prefs = JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}')
    if (!prefs.combinado) localStorage.setItem('papirus:prefs', JSON.stringify({ ...prefs, combinado: { cue: 'Depois do café', minutes: 5, days: [1, 2, 3, 4, 5] } }))
  })
  await escreveuOntem(page)
  const hoje = page.getByRole('region', { name: 'Combinado de hoje' })
  await expect(hoje).toBeVisible()
  await page.clock.setFixedTime(new Date(2026, 9, 10, 9, 0))
  await page.reload()
  await irPara(page, 'Início')
  await expect(page.getByRole('region', { name: 'O próximo passo' })).toBeVisible()
  await expect(hoje).toHaveCount(0)
})

test('sem querer combinar: não pergunta de novo; e dá para combinar, pular hoje e tirar', async ({ page }) => {
  await escreveuOntem(page)
  const oferta = page.getByRole('region', { name: 'Quando você quer escrever?' })
  await oferta.getByRole('button', { name: 'Não, obrigado' }).click()
  await expect(oferta).toHaveCount(0)
  await page.reload()
  await irPara(page, 'Início')
  await expect(page.getByRole('region', { name: 'O próximo passo' })).toBeVisible()
  await expect(oferta).toHaveCount(0)

  const ajustes = async () => {
    await irPara(page, 'Ajustes e dados')
    await page.getByRole('navigation', { name: 'Categorias dos ajustes' }).getByRole('button', { name: /^Escrita/ }).click()
  }
  await ajustes()
  await page.getByRole('button', { name: 'Escolher o momento' }).click()
  const janela = page.getByRole('dialog', { name: 'Quando você quer escrever?' })
  await janela.getByRole('textbox', { name: 'O momento' }).fill('Quando o ônibus sair')
  await janela.getByRole('button', { name: 'Combinar' }).click()
  await expect(page.getByText('Quando o ônibus sair, escrever 10 minutos, todo dia.')).toBeVisible()

  // No celular é uma linha; "Hoje não" some até amanhã, e o Início continua sem rolar.
  await page.setViewportSize({ width: 360, height: 740 })
  await irPara(page, 'Início')
  const hoje = page.getByRole('region', { name: 'Combinado de hoje' })
  await expect.poll(() => page.locator('.stage').evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1)
  await hoje.getByRole('button', { name: /^Combinado de hoje/ }).click()
  await page.getByRole('dialog', { name: 'Combinado de hoje' }).getByRole('button', { name: 'Hoje não' }).click()
  await expect(hoje).toHaveCount(0)

  await page.setViewportSize({ width: 1280, height: 800 })
  await ajustes()
  await page.getByRole('button', { name: 'Mudar ou tirar' }).click()
  await janela.getByRole('button', { name: 'Tirar' }).click()
  await expect(page.getByRole('button', { name: 'Escolher o momento' })).toBeVisible()
  await irPara(page, 'Início')
  await expect(oferta).toHaveCount(0)
})
