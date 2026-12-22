import AxeBuilder from '@axe-core/playwright'
import { abrirCampanhas, abrirMenu, irPara, sairDoUniverso, verModos } from './areas.ts'
import { expect, test, type Page } from './fixtures.ts'

/** Abre Ajustes pelo Menu (no celular, a barra de baixo). */
async function ajustes(page: Page) {
  await abrirMenu(page)
  await page.locator('#menu-mais').getByRole('button', { name: /^Ajustes e dados/ }).click()
}

async function semViolacoes(page: Page, onde?: string) {
  const { violations } = await new AxeBuilder({ page }).include(onde ?? '.entry').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}

// Na primeira abertura do dia (ou depois de 4 horas fora), o universo abre no Início. Nos testes isso vem desligado.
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
      // Sem armazenamento: o teste falha por não abrir no Início, com a causa à vista.
    }
  })
}

/** O alto do Início, que recebe a pessoa. */
const inicio = (page: Page) => page.locator('.entry')

test('a chegada: no outro dia o universo abre no Início, com onde a pessoa parou; no mesmo dia, abre onde estava', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 780 })
  await page.goto('/app/')
  await ligarChegada(page)
  await page.reload()
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Chegada')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  // Primeira vez: ninguém está "de volta".
  await expect(inicio(page)).toContainText('Bom te ver.')

  await page.getByRole('button', { name: 'Começar a escrever' }).first().click()
  const editor = page.getByRole('textbox', { name: 'Texto da cena' })
  await editor.click()
  await page.keyboard.type('O vento virou de repente e a casa começou a girar sobre o campo vazio.')
  await expect(page.getByRole('status').first()).toHaveText('Salvo')

  // No mesmo dia: abre na cena, onde a pessoa estava.
  await page.reload()
  await expect(editor).toBeVisible()

  // Outro dia: abre no Início.
  await estiveAquiHaDoisDias(page)
  await page.reload()
  await expect(inicio(page)).toContainText('Bom te ver de volta.')
  await expect(inicio(page)).toContainText('Hoje é dia de…')
  await expect(inicio(page)).toContainText('a casa começou a girar')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await semViolacoes(page)
  await inicio(page).getByRole('button', { name: /^Escrever/ }).click()
  await expect(editor).toContainText('O vento virou de repente')
})

test('a chegada oferece voltar para onde a pessoa estava, e desligada em Ajustes o universo abre direto lá', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 })
  await page.goto('/app/')
  await ligarChegada(page)
  await page.reload()
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Escolha')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect(inicio(page)).toBeVisible()
  // Sem ter estado em outra tela, não há para onde voltar.
  await expect(page.getByRole('button', { name: /^Voltar para/ })).toHaveCount(0)
  await irPara(page, 'Fichas')
  await expect(page.getByRole('heading', { name: /Fichas/ }).first()).toBeVisible()
  await estiveAquiHaDoisDias(page)
  await page.reload()
  await inicio(page).getByRole('button', { name: 'Mais do universo' }).click()
  await inicio(page).getByRole('button', { name: 'Voltar para Mundo' }).click()
  await expect(page.getByRole('heading', { name: /Fichas/ }).first()).toBeVisible()

  await ajustes(page)
  await page.getByRole('navigation', { name: 'Categorias dos ajustes' }).getByRole('button', { name: 'Menu e ajuda' }).click()
  await page.getByRole('checkbox', { name: 'Abrir no Início na primeira vez do dia' }).uncheck()
  await irPara(page, 'Fichas')
  await page.reload()
  await expect(page.getByRole('heading', { name: /Fichas/ }).first()).toBeVisible()
  await expect(inicio(page)).toHaveCount(0)
})

test('abrir um livro pedindo a Mesa leva à Mesa, mesmo na primeira vez do dia', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 })
  await page.goto('/app/')
  await ligarChegada(page)
  await page.reload()
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Mesa pedida')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect(inicio(page)).toBeVisible()
  await sairDoUniverso(page)
  await abrirCampanhas(page)
  await page.evaluate(() => {
    const dois = new Date(Date.now() - 2 * 86_400_000).toISOString()
    for (const k of Object.keys(localStorage)) if (k.startsWith('papirus:visto:')) localStorage.setItem(k, dois)
  })
  await page.getByRole('list', { name: 'Livros para jogar' }).getByRole('button', { name: /Mesa pedida/ }).first().click()
  await expect(page.locator(".shell[data-view='rpg']")).toBeVisible()
  await expect(inicio(page)).toHaveCount(0)
})

test('o “⋯” do Início abre inteiro, sem ser cortado pelo quadro', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 })
  await page.goto('/app/?exemplo')
  await irPara(page, 'Início')
  await inicio(page).getByRole('button', { name: 'Mais do universo' }).click()
  const ultimo = page.getByRole('button', { name: 'Seus universos' }).last()
  await ultimo.scrollIntoViewIfNeeded()
  // O que está na tela no meio do último item é ele mesmo (nada por cima, nada cortado).
  expect(await ultimo.evaluate((el) => {
    const r = el.getBoundingClientRect()
    return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
  })).toBe(true)
  await ultimo.click()
  await expect(page.getByRole('navigation', { name: 'Setores' })).toBeVisible()
})

test('quem cria mundos: o mapa, a última ficha e quatro caminhos, também no exemplo', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => localStorage.setItem('papirus:prefs', JSON.stringify({ perfil: 'mundo', chegada: true })))
  await page.goto('/app/?exemplo')
  await expect(inicio(page)).toContainText('75 fichas · 70 ligações')
  await expect(inicio(page)).toContainText('Onde você parou')
  for (const nome of ['Explorar o mapa', 'Nova ficha', 'Ligar fichas', 'Linha do tempo']) await expect(inicio(page).getByRole('button', { name: nome })).toBeVisible()
  await semViolacoes(page)
  // "Nova ficha" já chega com a janela aberta; fechada, não volta sozinha.
  await inicio(page).getByRole('button', { name: 'Nova ficha' }).click()
  const criar = page.getByRole('dialog', { name: 'Nova ficha' })
  await expect(criar).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(criar).toHaveCount(0)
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

test('a Pergunta do dia: pergunta pela ficha sem resumo, a resposta vira o resumo, e não pergunta de novo', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }) // a animação de entrada muda a cor medida pelo contraste
  await page.setViewportSize({ width: 390, height: 780 })
  // Uma quarta de outubro: sem a retrospectiva do ano nem a carta da semana, que vêm antes da pergunta.
  await page.clock.setFixedTime(new Date('2026-10-14T10:00:00'))
  await page.goto('/app/')
  await ligarChegada(page)
  // Quem cria mundos nasce no Completo, nas Fichas.
  await page.evaluate(() => {
    const prefs = JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}')
    localStorage.setItem('papirus:prefs', JSON.stringify({ ...prefs, perfil: 'mundo' }))
  })
  await page.reload()
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Perguntas')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect(page.getByRole('navigation', { name: 'Áreas' })).toBeVisible()
  // Uma ficha só com o nome: é por ela que a pergunta vem.
  await page.getByRole('button', { name: 'Nova ficha', exact: true }).click()
  const criar = page.getByRole('dialog', { name: 'Nova ficha' })
  await criar.getByRole('textbox', { name: 'Nome' }).fill('Bruxa do Oeste')
  await criar.getByRole('button', { name: 'Criar e abrir' }).click()
  await expect(criar).toHaveCount(0)

  await estiveAquiHaDoisDias(page)
  await page.reload()
  const chegada = inicio(page)
  const pergunta = chegada.getByRole('region', { name: 'Pergunta do dia' })
  await expect(pergunta).toContainText('Quem é Bruxa do Oeste? Uma frase basta.')
  await semViolacoes(page)
  // No celular o cartão é uma linha: um toque abre a pergunta numa folha.
  await pergunta.getByRole('button', { name: /^Pergunta do dia/ }).click()
  await expect(pergunta.getByRole('button', { name: 'Responder' })).toBeDisabled()
  await semViolacoes(page, '.day-sheet')
  await pergunta.getByRole('textbox').fill('Tem medo de água.')
  await pergunta.getByRole('button', { name: 'Responder' }).click()
  await expect(pergunta.getByRole('status')).toContainText('Guardado na ficha de Bruxa do Oeste')

  // A resposta está no resumo da ficha, e no outro dia a mesma pergunta não volta (30 dias).
  await irPara(page, 'Fichas')
  await expect(page.getByText('Tem medo de água.').first()).toBeVisible()
  await page.reload()
  await expect(chegada.getByRole('region', { name: 'Pergunta do dia' })).toHaveCount(0)
})

test('A sua semana: no domingo, o Início conta o que nasceu na semana, e "Entendi" tira o cartão', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 780 })
  await page.clock.setFixedTime(new Date('2026-10-18T10:00:00')) // um domingo, fora de dezembro (o ano vem antes da semana)
  await page.goto('/app/')
  await ligarChegada(page)
  await page.evaluate(() => {
    const prefs = JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}')
    localStorage.setItem('papirus:prefs', JSON.stringify({ ...prefs, perfil: 'mundo' }))
  })
  await page.reload()
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Semana')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect(page.getByRole('navigation', { name: 'Áreas' })).toBeVisible()
  await page.getByRole('button', { name: 'Nova ficha', exact: true }).click()
  const criar = page.getByRole('dialog', { name: 'Nova ficha' })
  await criar.getByRole('textbox', { name: 'Nome' }).fill('Espantalho')
  await criar.getByRole('button', { name: 'Criar e abrir' }).click()
  await expect(criar).toHaveCount(0)

  await estiveAquiHaDoisDias(page)
  await page.reload()
  const chegada = inicio(page)
  const semana = chegada.getByRole('region', { name: 'A sua semana' })
  await expect(semana).toContainText('Deu vida a 1 ficha')
  await semViolacoes(page)
  await semana.getByRole('button', { name: /^A sua semana/ }).click()
  await semViolacoes(page, '.day-sheet')
  await semana.getByRole('button', { name: 'Entendi' }).click()
  await expect(semana).toHaveCount(0)

  // Na próxima abertura do mesmo domingo, o cartão não volta.
  await page.reload()
  await expect(chegada).toBeVisible()
  await expect(chegada.getByRole('region', { name: 'A sua semana' })).toHaveCount(0)
})

test('Estações: voltar depois de uma pausa oferece uma meta pequena, e em dezembro vem o ano', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 780 })
  await page.clock.setFixedTime(new Date('2026-11-10T10:00:00')) // o universo precisa ter mais de um mês para ter um ano
  await page.goto('/app/')
  await ligarChegada(page)
  await page.evaluate(() => {
    const prefs = JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}')
    localStorage.setItem('papirus:prefs', JSON.stringify({ ...prefs, perfil: 'mundo' }))
  })
  await page.reload()
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Estações')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect(page.getByRole('navigation', { name: 'Áreas' })).toBeVisible()
  await expect(page.getByRole('status').first()).toHaveText('Salvo')
  await page.clock.setFixedTime(new Date('2026-12-20T10:00:00'))
  await page.getByRole('button', { name: 'Nova ficha', exact: true }).click()
  const criar = page.getByRole('dialog', { name: 'Nova ficha' })
  await criar.getByRole('textbox', { name: 'Nome' }).fill('Leão')
  await criar.getByRole('button', { name: 'Criar e abrir' }).click()
  await expect(criar).toHaveCount(0)

  // Faz de conta que a última vez foi há vinte dias (a cada abertura, o registro volta no tempo).
  await page.addInitScript(() => {
    try {
      const antes = new Date(Date.now() - 20 * 86_400_000).toISOString()
      for (const k of Object.keys(localStorage)) if (k.startsWith('papirus:visto:')) localStorage.setItem(k, antes)
    } catch {
      // Sem armazenamento: o teste falha por falta do recomeço, com a causa à vista.
    }
  })
  await page.reload()
  const chegada = inicio(page)
  // Um cartão por vez: o recomeço, depois o ano, depois a semana.
  const recomeco = chegada.getByRole('region', { name: 'Recomeço' })
  const ano = chegada.getByRole('region', { name: 'O ano de Estações' })
  await expect(recomeco).toContainText('Que bom que você voltou')
  await expect(ano).toHaveCount(0)
  await semViolacoes(page)
  await recomeco.getByRole('button', { name: /^Recomeço/ }).click()
  await semViolacoes(page, '.day-sheet')
  await recomeco.getByRole('button', { name: '300 palavras' }).click()
  await expect(recomeco.getByRole('status')).toContainText('300 palavras por dia')
  // Ao voltar ao Início no mesmo dia, o recomeço já foi respondido: vem o próximo.
  await irPara(page, 'Fichas')
  // Espera as Fichas chegarem: voltar antes disso nunca sai do Início, e a resposta continua à vista (certo).
  await expect(page.getByRole('heading', { name: 'Fichas' }).first()).toBeVisible()
  await irPara(page, /^Início/)
  await expect(recomeco).toHaveCount(0)
  await expect(ano).toContainText('Deu vida a 1 ficha')
  await semViolacoes(page)
  await ano.getByRole('button', { name: /^O ano de/ }).click()
  await semViolacoes(page, '.day-sheet')
  await ano.getByRole('button', { name: 'Entendi' }).click()
  await expect(ano).toHaveCount(0)
  const semana = chegada.getByRole('region', { name: 'A sua semana' })
  await semana.getByRole('button', { name: /^A sua semana/ }).click()
  await expect(semana).toContainText('Por onde começar: Leão')
  await page.reload()
  await expect(chegada).toBeVisible()
  await expect(ano).toHaveCount(0)
})

test('Cuidar do mundo: no dia escolhido vem em destaque, uma coisa por vez, e "Pular" não muda nada', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 780 })
  await page.clock.setFixedTime(new Date('2026-12-20T10:00:00')) // domingo
  await page.goto('/app/')
  await ligarChegada(page)
  await page.evaluate(() => {
    const prefs = JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}')
    localStorage.setItem('papirus:prefs', JSON.stringify({ ...prefs, perfil: 'mundo', cuidar: 0 }))
  })
  await page.reload()
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Cuidar')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect(page.getByRole('navigation', { name: 'Áreas' })).toBeVisible()
  for (const nome of ['Espantalho', 'Homem de Lata']) {
    await irPara(page, 'Fichas')
    await page.getByRole('button', { name: 'Nova ficha', exact: true }).click()
    const criar = page.getByRole('dialog', { name: 'Nova ficha' })
    await criar.getByRole('textbox', { name: 'Nome' }).fill(nome)
    await criar.getByRole('button', { name: 'Criar e abrir' }).click()
    await expect(criar).toHaveCount(0)
  }

  await estiveAquiHaDoisDias(page)
  await page.reload()
  const chegada = inicio(page)
  const cuidar = chegada.getByRole('region', { name: 'Cuidar do mundo' })
  await expect(cuidar).toContainText('Hoje é dia de cuidar de Cuidar')
  // Sem cena com texto, onde se parou é a ficha mexida por último, e um toque volta a ela.
  await expect(chegada.getByRole('button', { name: /Onde você parou.*Homem de Lata/ })).toBeVisible()
  await semViolacoes(page)
  await cuidar.getByRole('button', { name: /^Hoje é dia de cuidar/ }).click()
  const janela = page.getByRole('dialog', { name: /cuidar do mundo/ })
  await expect(janela.getByRole('heading', { name: 'Dez minutos por Cuidar' })).toBeVisible()
  await expect(janela.locator('.care-task')).toHaveCount(1)
  await expect(janela).toContainText('0 de 2 fichas com ligação')
  await semViolacoes(page, '.is-care')
  await janela.getByRole('button', { name: 'Pular esta' }).click()
  await expect(janela.getByRole('heading', { name: 'Por hoje está bom.' })).toBeVisible()
  await janela.getByRole('button', { name: 'Pronto' }).click()
  // Já cuidou hoje: o convite só volta amanhã, e nada mudou no mundo.
  await expect(cuidar).toHaveCount(0)
})

test('Dez minutos, pelo Para arrumar: ligar uma ficha ali mesmo acende a constelação, com Desfazer', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/app/?exemplo')
  await (await verModos(page)).getByRole('button', { name: 'Organizar' }).click()
  await page.getByRole('button', { name: /Dez minutos por Terra de Oz/ }).click()
  const janela = page.getByRole('dialog', { name: /cuidar do mundo/ })
  await expect(janela.locator('.care-task')).toHaveCount(3)
  // "Leão" é um pedaço do nome de "Leão Covarde": a resposta de um toque é essa, e não uma ficha repetida.
  await janela.getByRole('button', { name: 'É Leão Covarde' }).click()
  await expect(janela.locator('[data-state="feito"]')).toHaveCount(1)
  // Desfazer devolve a tarefa, em vez de deixá-la riscada.
  await page.locator('.toast', { hasText: 'agora é um nome de Leão Covarde' }).getByRole('button', { name: 'Desfazer' }).click()
  await expect(janela.locator('[data-state="feito"]')).toHaveCount(0)
  await janela.getByRole('button', { name: 'É Leão Covarde' }).click()
  const linha = janela.locator('.care-sky p')
  const antes = Number((await linha.innerText()).match(/^\d+/)![0])
  await expect(janela.getByRole('button', { name: 'Ligar', exact: true })).toBeDisabled()
  await janela.getByRole('combobox', { name: 'de quem (ou de onde)' }).fill('Dorothy')
  await page.getByRole('option').first().click()
  await janela.getByRole('button', { name: /^Ligar a/ }).click()
  await expect(linha).toContainText(`${antes + 1} de`)
  await expect(linha).toContainText('uma a mais agora')
  // A terceira é um lugar fora do mapa: o toque leva ao mapa.
  await expect(janela.locator('[data-state="agora"]')).toContainText('um lugar fora do mapa')
  await semViolacoes(page, '.is-care')
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  await janela.getByRole('button', { name: 'Abrir o mapa' }).click()
  await expect(janela).toHaveCount(0)
  await expect(page.locator('.atlas-image').first()).toBeVisible()
})

test('numa campanha, o Início recebe o mestre: a sessão que vem, e "Preparar" já abre os 15 minutos', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 780 })
  await page.goto('/')
  await ligarChegada(page)
  await page.getByRole('link', { name: 'Começar a mestrar' }).click()
  await page.getByRole('textbox', { name: 'Nome da campanha' }).fill('Brumas')
  await page.getByRole('button', { name: 'Criar campanha' }).click()
  await expect(page.getByRole('tablist', { name: 'Partes da Mesa' })).toBeVisible()

  await estiveAquiHaDoisDias(page)
  await page.reload()
  await expect(inicio(page)).toContainText('Bom te ver, mestre.')
  await expect(inicio(page)).toContainText('A próxima é a sessão 1.')
  await expect(inicio(page)).toContainText('O roteiro ainda está em branco.')
  await semViolacoes(page)
  await inicio(page).getByRole('button', { name: 'Preparar a sessão' }).click()
  await expect(page.getByRole('tablist', { name: 'Partes da Mesa' })).toBeVisible()
  await expect(page.getByRole('dialog', { name: 'Preparar em 15 minutos' })).toBeVisible()
})

test('Ajustes: dá para desligar só a pergunta do dia', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 780 })
  await page.goto('/app/')
  await ligarChegada(page)
  await page.evaluate(() => {
    const prefs = JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}')
    localStorage.setItem('papirus:prefs', JSON.stringify({ ...prefs, perfil: 'mundo' }))
  })
  await page.reload()
  await page.getByRole('textbox', { name: 'Nome do novo universo' }).fill('Sem pergunta')
  await page.getByRole('button', { name: 'Criar universo' }).click()
  await expect(page.getByRole('navigation', { name: 'Áreas' })).toBeVisible()
  await page.getByRole('button', { name: 'Nova ficha', exact: true }).click()
  const criar = page.getByRole('dialog', { name: 'Nova ficha' })
  await criar.getByRole('textbox', { name: 'Nome' }).fill('Leão')
  await criar.getByRole('button', { name: 'Criar e abrir' }).click()
  await expect(criar).toHaveCount(0)

  // Em Ajustes › Menu e ajuda, a pergunta se desliga sozinha.
  await ajustes(page)
  await page.getByRole('navigation', { name: 'Categorias dos ajustes' }).getByRole('button', { name: 'Menu e ajuda' }).click()
  const caixa = page.getByRole('checkbox', { name: 'Mostrar a pergunta do dia no Início' })
  await expect(caixa).toBeChecked()
  await caixa.uncheck()

  // No outro dia, o Início vem sem a pergunta.
  await estiveAquiHaDoisDias(page)
  await page.reload()
  const chegada = inicio(page)
  await expect(chegada).toBeVisible()
  await expect(chegada.getByRole('region', { name: 'Pergunta do dia' })).toHaveCount(0)
})
