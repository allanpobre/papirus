const { chromium, devices } = require('playwright')
const BASE = process.env.BASE ?? 'http://localhost:5179'
const OUT = process.env.OUT ?? 'personas-saida'
const log = (...a) => console.log(...a)
;(async () => {
  const b = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {})
  const c = await b.newContext({ ...devices['iPhone 13'] })
  const p = await c.newPage()
  const shot = (n) => p.screenshot({ path: `${OUT}/${n}.png` })
  await p.goto(BASE + '/')
  await p.getByRole('link', { name: /Ou só ler o livro/ }).first().click()
  await p.waitForTimeout(2000); await shot('beto-1-leitor')
  const r = p.getByRole('dialog', { name: 'Modo leitor' })
  log('leitor aberto:', await r.count(), '| título:', await r.locator('.leitor-title').innerText().catch(() => '-'))
  log('botões:', (await r.locator('button:visible').allInnerTexts()).map((t) => t.trim()).filter(Boolean).join(' | '))
  await r.getByRole('button', { name: /Caderno/ }).first().click().catch(() => log('sem Caderno'))
  await p.waitForTimeout(800); await shot('beto-2-caderno')
  log('caderno texto:', (await p.locator('[role=dialog]').last().innerText().catch(() => '-')).slice(0, 300).replace(/\n+/g, ' / '))
  await p.keyboard.press('Escape'); await p.waitForTimeout(300)
  // Novela visual (plano 09): Beto lê a cena 2 como novela, alguns toques, e volta ao texto.
  try {
    // O caderno também tem um "Ir para a cena": o do leitor é o primeiro.
    await r.getByLabel('Ir para a cena').first().selectOption({ index: 1 })
    await r.getByRole('button', { name: /^Novela/ }).click()
    await p.waitForTimeout(600)
    const nomes = new Set()
    for (let i = 0; i < 25; i++) {
      await r.locator('.novela-caixa').click()
      await p.waitForTimeout(250)
      await r.locator('.novela-caixa').click() // o segundo toque completa a letra por letra e avança
      for (const n of await r.locator('.novela-nome').allInnerTexts()) nomes.add(n)
    }
    await shot('beto-novela')
    log('novela: quem falou com rosto:', [...nomes].join(', ') || '(ninguém)')
    log('novela: retratos com imagem:', await r.locator('.novela-rosto img').count(), '| "Quem fala?" visível:', await r.getByLabel('Quem fala?').isVisible().catch(() => false))
    await r.getByRole('button', { name: 'Texto' }).click()
    await p.waitForTimeout(800)
    log('novela → texto: parágrafo marcado?', await r.locator('.leitor-aqui').count())
    log('ok novela')
  } catch (e) {
    log('FALHOU novela', e.message.split('\n')[0]); await shot('erro-beto-novela')
  }
  // Fechar o leitor: o que ele vê?
  await p.locator('.leitor-top > .btn-icon').first().click().catch(() => log('sem fechar visível'))
  await p.waitForTimeout(800); await shot('beto-3-depois')
  log('depois de fechar:', p.url())
  await b.close()
})()
