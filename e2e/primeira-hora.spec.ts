import { expect, test, type Page } from './fixtures.ts'
import { botaoSecao, fichaModo, irPara, verTudo } from './areas.ts'

/*
 * A primeira hora, no celular: o primeiro universo de escrita de quem chega começa no Simples. A seleção no texto
 * fica sem "Fato" e "Muda ou revela"; a ficha, sem "Nova versão"; a História tem só a Visão e as Cenas, até haver
 * algo anotado.
 * "Mostrar tudo", nos Primeiros passos, volta ao Completo.
 */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

/** Tira o "já usava" que os outros testes ganham (como na primeira vez de verdade). */
async function genteNova(page: Page) {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('gente-nova')) return
    sessionStorage.setItem('gente-nova', '1')
    const prefs = JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}')
    delete prefs.firstSteps
    localStorage.setItem('papirus:prefs', JSON.stringify(prefs))
    localStorage.setItem('papirus:escrita-modo', 'pagina')
    localStorage.removeItem('papirus:ficha-vista')
  })
}

const barra = (page: Page) => page.getByRole('navigation', { name: 'Áreas' })

async function selecionar(page: Page, palavra: string) {
  await page.evaluate((w) => {
    const ed = document.querySelector('[contenteditable=true]')!
    const walker = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const i = n.textContent!.indexOf(w)
      if (i < 0) continue
      const r = document.createRange()
      r.setStart(n, i)
      r.setEnd(n, i + w.length)
      getSelection()!.removeAllRanges()
      getSelection()!.addRange(r)
      break
    }
    document.dispatchEvent(new Event('selectionchange'))
  }, palavra)
}

test('quem chega começa no Simples: o essencial à vista, e "Mostrar tudo" traz o resto', async ({ page }) => {
  await genteNova(page)
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Coroa de Sal')
  await page.getByRole('button', { name: 'Criar universo' }).click()

  const passos = page.getByRole('region', { name: 'Primeiros passos' })
  await expect(passos).toContainText('No Simples: só o essencial à vista.')
  // Num celular pequeno, com a linha do Simples e o passo já feito, o Início ainda cabe sem rolar.
  await page.setViewportSize({ width: 360, height: 740 })
  await expect.poll(() => page.locator('.stage').evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1)
  // E o toque na beirada de baixo de cada link cai nele, não no botão do tour.
  for (const alvo of [passos.getByRole('button', { name: 'Mostrar tudo' }), passos.getByRole('button', { name: 'Deixe um bilhete para amanhã' })])
    expect(await alvo.evaluate((el) => { const r = el.getBoundingClientRect(); return el.contains(document.elementFromPoint(r.left + r.width / 2, r.bottom - 1)) })).toBe(true)
  await page.setViewportSize({ width: 390, height: 844 })
  // No Simples, a História está na barra com a Visão e as Cenas; as pontas soltas e "quem sabe" esperam haver algo anotado (ou o Completo).
  await barra(page).getByRole('button', { name: 'História' }).click()
  await expect(page.getByText('A história começa com uma cena.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Mostrar todas' })).toHaveCount(0)
  const partes = page.getByRole('navigation', { name: 'Partes da história' }).getByRole('button')
  await expect(partes).toHaveCount(2)
  await barra(page).getByRole('button', { name: 'Início' }).click()

  // Escrever e transformar um nome em ficha: a seleção mostra só o essencial.
  await page.getByRole('button', { name: 'Começar a escrever' }).click()
  await page.getByRole('textbox', { name: 'Texto da cena' }).click()
  await page.keyboard.type('Ilsa olhou o porto. Doran sorriu no cais.')
  await selecionar(page, 'Doran')
  const selecao = page.getByRole('toolbar', { name: 'Ações da seleção' })
  await expect(selecao.getByRole('button', { name: 'Ficha' })).toBeVisible()
  await expect(selecao.getByRole('button', { name: 'Segredo' })).toBeVisible()
  await expect(selecao.getByRole('button', { name: 'Fato' })).toHaveCount(0)
  await expect(selecao.getByRole('button', { name: 'Muda ou revela' })).toHaveCount(0)
  await selecao.getByRole('button', { name: 'Ficha' }).click()
  await page.getByRole('dialog', { name: 'Nova ficha' }).getByRole('button', { name: 'Criar ficha' }).click()
  await page.getByRole('button', { name: 'Abrir', exact: true }).click()

  // A ficha abre para ler, sem o "Nova versão".
  await expect(page.getByRole('article', { name: /^Ler a ficha/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Nova versão/ })).toHaveCount(0)

  // "Mostrar tudo" nos Primeiros passos: as pistas aparecem na História, e a escolha fica.
  await botaoSecao(page).click()
  await page.getByRole('group', { name: 'Seções e menu' }).getByRole('button', { name: /^Início/ }).click()
  await verTudo(page)
  await passos.getByRole('button', { name: 'Mostrar tudo' }).click()
  await expect(page.getByText('Tudo à vista. Para voltar ao Simples: Ajustes › Universo.')).toBeVisible()
  await expect(passos).not.toContainText('No Simples')
  await page.goBack() // fecha a folha
  // (O Início abre sempre com a barra da Escrita, mesmo vindo do Mundo.)
  await page.reload()
  await barra(page).getByRole('button', { name: 'História' }).click()
  await expect(partes.filter({ hasText: 'Pontas' })).toBeVisible()
})

test('no Simples, a História convida a anotar uma ponta solta, e a parte chega com ela', async ({ page }) => {
  await genteNova(page)
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('O último trem')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await barra(page).getByRole('button', { name: 'História' }).click()
  await page.getByRole('button', { name: 'Escrever a primeira cena' }).click()
  await page.getByRole('textbox', { name: 'Texto da cena' }).click()
  await page.keyboard.type('Ana achou a carta debaixo da porta.')
  await page.getByRole('button', { name: 'Fechar o teclado' }).click()
  await irPara(page, /^História/)
  const partes = page.getByRole('navigation', { name: 'Partes da história' }).getByRole('button')
  await expect(partes).toHaveCount(2)
  await page.getByRole('region', { name: 'Pontas soltas' }).getByRole('button', { name: 'Anotar uma ponta solta' }).click()
  await page.getByRole('textbox', { name: 'Anotar uma ponta solta' }).fill('Quem mandou a carta?')
  await page.getByRole('button', { name: 'Anotar', exact: true }).click()
  await expect(page.getByText('Quem mandou a carta?')).toBeVisible()
  // A parte fica no alto, e a Visão mostra a ponta no lugar do convite.
  await partes.filter({ hasText: 'Visão' }).click()
  await expect(partes).toHaveCount(3)
  await expect(page.getByRole('region', { name: 'Pontas soltas' })).toContainText('1 ponta solta')
  await expect(page.getByText('Deixou algo no ar?')).toHaveCount(0)
  // Depois da primeira ponta, o convite para o primeiro segredo; anotado, a última parte chega também.
  await page.getByRole('region', { name: 'Quem sabe o quê' }).getByRole('button', { name: 'Anotar um segredo' }).click()
  await page.getByRole('textbox', { name: 'O segredo, numa frase' }).fill('A carta é do pai de Ana')
  await page.getByRole('button', { name: 'Anotar', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Pronto' }).click()
  await partes.filter({ hasText: 'Visão' }).click()
  await expect(partes).toHaveCount(4)
  await expect(page.getByText('Alguém guarda um segredo?')).toHaveCount(0)
})

test('no Simples, o formulário da ficha fica sem Fatos e sem "o que sabe" (são da Trama)', async ({ page }) => {
  await genteNova(page)
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Coroa de Sal')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await page.getByRole('button', { name: 'Mundo', exact: true }).first().click()
  await page.getByRole('button', { name: 'Nova ficha' }).first().click()
  const nova = page.getByRole('dialog', { name: 'Nova ficha' })
  await nova.getByRole('textbox', { name: 'Nome' }).fill('Doran')
  await nova.getByRole('button', { name: 'Criar e abrir' }).click()
  // O nascimento da ficha (papel e retrato) e, depois, o formulário.
  await page.getByRole('article', { name: 'Criar Doran' }).getByRole('button', { name: 'Pronto' }).click()
  await fichaModo(page, 'Editar')
  await expect(page.getByRole('heading', { name: 'Ligações' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Fatos' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'O que Doran sabe' })).toHaveCount(0)
  // "Mostrar tudo nesta ficha" traz os dois.
  await page.getByRole('button', { name: /Mostrar tudo nesta ficha/ }).click()
  await expect(page.getByRole('heading', { name: 'Fatos' })).toBeVisible()
})

test('quem já usava cria no Completo, como antes', async ({ page }) => {
  // Já usava (os testes começam assim): nada muda.
  await page.goto('/app/')
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Segundo')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await barra(page).getByRole('button', { name: 'História' }).click()
  await expect(page.getByRole('navigation', { name: 'Partes da história' }).getByRole('button', { name: 'Pontas soltas' })).toBeVisible()
  await barra(page).getByRole('button', { name: 'Início' }).click()
  await expect(page.getByText('No Simples: só o essencial à vista.')).toHaveCount(0)
})
