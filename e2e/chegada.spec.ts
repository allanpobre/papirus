import AxeBuilder from '@axe-core/playwright'
import { irPara, sairDoUniverso } from './areas.ts'
import { expect, test, type Page } from './fixtures.ts'

/** Abre Ajustes pelo Menu (no celular, a barra de baixo). */
async function ajustes(page: Page) {
  await irPara(page, 'Menu', { exact: true })
  await page.locator('#menu-mais').getByRole('button', { name: /^Ajustes e dados/ }).click()
}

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
  await expect(chegada).toContainText('Bom te ver de volta.')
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

test('a Pergunta do dia: pergunta pela ficha sem resumo, a resposta vira o resumo, e não pergunta de novo', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }) // a animação de entrada muda a cor medida pelo contraste
  await page.setViewportSize({ width: 390, height: 780 })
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
  const chegada = page.getByRole('dialog', { name: 'Boas-vindas' })
  const pergunta = chegada.getByRole('region', { name: 'Pergunta do dia' })
  await expect(pergunta).toContainText('Quem é Bruxa do Oeste? Uma frase basta.')
  await expect(pergunta.getByRole('button', { name: 'Responder' })).toBeDisabled()
  const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
  await pergunta.getByRole('textbox').fill('Tem medo de água.')
  await pergunta.getByRole('button', { name: 'Responder' }).click()
  await expect(pergunta.getByRole('status')).toContainText('Guardado na ficha de Bruxa do Oeste')

  // A resposta está no resumo da ficha, e no outro dia a mesma pergunta não volta (30 dias).
  await chegada.getByRole('button', { name: 'Só quero olhar' }).click()
  await irPara(page, 'Fichas')
  await expect(page.getByText('Tem medo de água.').first()).toBeVisible()
  await page.evaluate(() => sessionStorage.clear())
  await page.reload()
  await expect(chegada.getByRole('region', { name: 'Pergunta do dia' })).toHaveCount(0)
})

test('A sua semana: no domingo, as boas-vindas contam o que nasceu na semana, e "Entendi" tira o cartão', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 780 })
  await page.clock.setFixedTime(new Date('2026-12-20T10:00:00')) // um domingo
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
  const chegada = page.getByRole('dialog', { name: 'Boas-vindas' })
  const semana = chegada.getByRole('region', { name: 'A sua semana' })
  await expect(semana).toContainText('Deu vida a 1 ficha')
  const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
  await semana.getByRole('button', { name: 'Entendi' }).click()
  await expect(semana).toHaveCount(0)

  // Na próxima abertura do mesmo domingo, o cartão não volta.
  await chegada.getByRole('button', { name: 'Só quero olhar' }).click()
  await page.evaluate(() => sessionStorage.clear())
  await page.reload()
  await expect(chegada).toBeVisible()
  await expect(chegada.getByRole('region', { name: 'A sua semana' })).toHaveCount(0)
})

test('Estações: voltar depois de uma pausa oferece uma meta pequena, e em dezembro vem o ano', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 780 })
  await page.clock.setFixedTime(new Date('2026-12-20T10:00:00'))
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
  const chegada = page.getByRole('dialog', { name: 'Boas-vindas' })
  const recomeco = chegada.getByRole('region', { name: 'Recomeço' })
  await expect(recomeco).toContainText('Que bom que você voltou')
  const ano = chegada.getByRole('region', { name: 'O ano de Estações' })
  await expect(ano).toContainText('Deu vida a 1 ficha')
  await expect(chegada.getByRole('region', { name: 'A sua semana' })).toContainText('Por onde começar: Leão')
  const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])

  await recomeco.getByRole('button', { name: '300 palavras' }).click()
  await expect(recomeco.getByRole('status')).toContainText('300 palavras por dia')
  await ano.getByRole('button', { name: 'Entendi' }).click()
  await expect(ano).toHaveCount(0)
  await chegada.getByRole('button', { name: 'Só quero olhar' }).click()
  await page.evaluate(() => sessionStorage.clear())
  await page.reload()
  await expect(chegada).toBeVisible()
  await expect(chegada.getByRole('region', { name: 'O ano de Estações' })).toHaveCount(0)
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
  const chegada = page.getByRole('dialog', { name: 'Boas-vindas' })
  const cuidar = chegada.getByRole('region', { name: 'Cuidar do mundo' })
  await expect(cuidar).toContainText('Hoje é dia de cuidar de Cuidar')
  // Sem cena com texto, onde se parou é a ficha mexida por último, e "Cuidar do mundo" volta a ela.
  await expect(chegada).toContainText('Você parou na ficha de Homem de Lata')
  await expect(chegada.getByRole('button', { name: /Voltar à ficha de Homem de Lata/ })).toBeVisible()
  const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
  await cuidar.getByRole('button', { name: 'Começar' }).click()
  await expect(cuidar).toContainText('1 de 1')
  await expect(cuidar).toContainText('ainda não tem nenhuma ligação')
  await cuidar.getByRole('button', { name: 'Pular' }).click()
  await expect(cuidar.getByRole('status')).toContainText('Pronto: 1 coisa olhada')
})

test('A mesa: numa campanha, as boas-vindas dizem a sessão que vem e levam para a Mesa', async ({ page }) => {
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
  const boasVindas = page.getByRole('dialog', { name: 'Boas-vindas' })
  await expect(boasVindas).toBeVisible()
  const mesa = boasVindas.getByRole('region', { name: /^A mesa / })
  await expect(mesa).toBeVisible()
  await expect(mesa).toContainText(/Sessão 1/)
  await expect(mesa).toContainText('O roteiro ainda está em branco.')
  const resultado = await new AxeBuilder({ page }).include('.arrival-mesa').analyze()
  expect(resultado.violations).toEqual([])
  await mesa.getByRole('button', { name: 'Preparar a sessão' }).click()
  await expect(boasVindas).toHaveCount(0)
  await expect(page.getByRole('tablist', { name: 'Partes da Mesa' })).toBeVisible()
})

test('Ajustes: dá para desligar só a pergunta do dia, e as boas-vindas continuam', async ({ page }) => {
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
  const caixa = page.getByRole('checkbox', { name: 'Incluir a pergunta do dia nas boas-vindas' })
  await expect(caixa).toBeChecked()
  await caixa.uncheck()

  // No outro dia, as boas-vindas aparecem, mas sem a pergunta.
  await estiveAquiHaDoisDias(page)
  await page.evaluate(() => sessionStorage.clear())
  await page.reload()
  const chegada = page.getByRole('dialog', { name: 'Boas-vindas' })
  await expect(chegada).toBeVisible()
  await expect(chegada.getByRole('region', { name: 'Pergunta do dia' })).toHaveCount(0)
})

test('a Chegada de noite (luz quente) e de tarde: sem violações de acessibilidade', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 780 })
  // O relógio para antes de tudo: “há dois dias” sai da mesma data, e o teste não muda conforme o dia em que roda.
  await page.clock.setFixedTime(new Date(2026, 11, 18, 10, 0, 0))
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
