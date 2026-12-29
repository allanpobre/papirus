import AxeBuilder from '@axe-core/playwright'
import { fakeRealtime } from './fakeRealtime.ts'
import { runPageTour } from './pageTour.ts'
import { expect, test, type Locator, type Page } from './fixtures.ts'
import { irPara, gaveta } from './areas.ts'
import { fakeCodex, ostria, SERVER } from './mesaServidor.ts'

const tray = (page: Page) => page.getByRole('complementary', { name: 'Últimas rolagens' })

/** Problemas de acessibilidade (WCAG A e AA) na página, num texto curto. Usar com `expect.poll`: logo depois de trocar claro e escuro, as cores ainda estão mudando. */
async function audit(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  return violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} [${n.any[0]?.message ?? ''}]`).join(' | ')}`)
}

/** Abre a linha de um combatente (vida, Defesa, condições), abrindo antes a parte recolhida, se precisar. */
async function editRow(init: Locator, name: string) {
  const more = init.locator('details.fight-more', { hasText: 'Vida, Defesa e condições' })
  if ((await more.count()) && !(await more.evaluate((d) => (d as HTMLDetailsElement).open))) await more.locator('summary').click()
  await init.getByRole('button', { name: new RegExp(`^${name}: `) }).click()
}

/** Abre o "⋯" da barra da sessão e toca numa ação de lá. */
async function more(page: Page, name: string) {
  await page.getByRole('button', { name: 'Mais da sessão' }).click()
  await page.getByRole('button', { name, exact: true }).click()
}

/** Ostria com uma sessão em andamento e um combate: Brisa (20), Taren (15), Ilmar (10), Bandido (2) e Goblin (1). */
async function combat(page: Page, baseURL: string) {
  await ostria(page, baseURL)
  await page.getByRole('button', { name: 'Começar agora' }).click()
  await page.getByRole('button', { name: 'Começar a jogar' }).click()

  await gaveta(page, 'Registro')
  // Começar combate: os jogadores esperam a iniciativa (sem celular, o mestre digita o que saiu).
  const init = page.getByRole('region', { name: 'Iniciativa' })
  await page.getByRole('button', { name: 'Luta!' }).click()
  for (const [name, value] of [
    ['Brisa', '20'],
    ['Taren', '15'],
    ['Ilmar', '10'],
  ]) {
    await init.getByRole('textbox', { name: `Iniciativa de ${name}` }).fill(value)
    await init.getByRole('textbox', { name: `Iniciativa de ${name}` }).press('Enter')
  }
  for (const [name, value] of [
    ['Bandido', '2'],
    ['Goblin', '1'],
  ]) {
    await init.getByRole('textbox', { name: 'Nome' }).fill(name)
    await init.getByRole('textbox', { name: 'Iniciativa', exact: true }).fill(value)
    await init.getByRole('button', { name: 'Adicionar', exact: true }).click()
  }
  await init.getByRole('button', { name: 'Definir turnos' }).click()
  await expect(init.getByText('Rodada 1')).toBeVisible()
  // Um toque no combatente abre a vida e a Defesa.
  await editRow(init, 'Goblin')
  await init.getByRole('textbox', { name: 'PV de Goblin' }).fill('7')
  await init.getByRole('textbox', { name: 'CA de Goblin' }).fill('12')
  await editRow(init, 'Bandido')
  await init.getByRole('textbox', { name: 'PV de Bandido' }).fill('11')
  await init.getByRole('textbox', { name: 'CA de Bandido' }).fill('13')
  return init
}

test('combate na mesa: em quem, acerta ou erra pela CA, e o dano sai da vida do alvo', async ({ page, baseURL }) => {
  const init = await combat(page, baseURL!)
  const turn = page.getByRole('region', { name: 'Vez de Brisa' })
  await turn.getByRole('radiogroup', { name: 'Em quem' }).getByRole('radio', { name: /^Goblin/ }).click()
  await turn.getByRole('button', { name: 'Atacar com Rapieira (+5) contra Goblin' }).click()

  const quanto = page.getByRole('dialog', { name: 'Quanto saiu no dado?' })
  await expect(quanto).toContainText('Rapieira contra Goblin')
  await quanto.getByRole('spinbutton').fill('6')
  await expect(quanto.getByRole('status')).toContainText('Total 11 · Erra')
  await quanto.getByRole('spinbutton').fill('10')
  await expect(quanto.getByRole('status')).toContainText('Total 15 · Acerta')
  await quanto.getByRole('button', { name: 'Registrar' }).click()
  await expect(tray(page)).toContainText('Brisa · Rapieira contra Goblin')
  await expect(tray(page)).toContainText('CA 12')

  // Acertou: o dano vem em seguida, já mirado.
  await tray(page).getByRole('button', { name: 'Rolar dano (1d8+3)' }).click()
  await quanto.getByRole('spinbutton').fill('6')
  await expect(quanto.getByRole('status')).toContainText('Total 9')
  await quanto.getByRole('button', { name: 'Registrar' }).click()
  await tray(page).getByRole('button', { name: 'Tirar 9 PV de Goblin' }).click()
  await expect(tray(page)).toContainText('Goblin: PV -2/7 · derrotado')
  // Tirou errado? Desfazer devolve a vida; e dá para tirar de novo.
  await tray(page).getByRole('button', { name: 'Desfazer o dano em Goblin' }).click()
  await editRow(init, 'Goblin')
  await expect(init.getByRole('textbox', { name: 'PV de Goblin' })).toHaveValue('7')
  await expect(page.getByRole('region', { name: 'Registro' })).toContainText('Desfeito: 9 de dano em Goblin')
  await tray(page).getByRole('button', { name: 'Tirar 9 PV de Goblin' }).click()
  await expect(tray(page)).toContainText('Goblin: PV -2/7 · derrotado')
  await expect(init.locator('.fight-row', { hasText: 'Goblin' })).toContainText('derrotado')
  await expect(page.getByRole('region', { name: 'Registro' })).toContainText('Goblin perde 9 PV (fica com -2/7) · derrotado')

  // Uma condição por uma rodada: acaba sozinha quando a rodada vira.
  await editRow(init, 'Ilmar')
  await init.getByRole('combobox', { name: 'Adicionar condição a Ilmar' }).selectOption('Atordoado')
  await init.getByRole('combobox', { name: 'Quanto tempo dura Atordoado em Ilmar' }).selectOption({ label: '1 rodada' })
  await expect(init.getByRole('button', { name: 'Tirar Atordoado de Ilmar' })).toContainText('última rodada')

  // O ataque rápido de quem não tem ficha, e a vez que pula os inimigos derrotados.
  for (let i = 0; i < 3; i++) await init.getByRole('button', { name: /Próxima vez/ }).click()
  const bandido = page.getByRole('region', { name: 'Vez de Bandido' })
  await bandido.getByRole('textbox', { name: 'Bônus do ataque' }).fill('4')
  await bandido.getByRole('textbox', { name: 'Dano do ataque' }).fill('1d6+2')
  await bandido.getByRole('radiogroup', { name: 'Em quem' }).getByRole('radio', { name: /^Ilmar/ }).click()
  await bandido.getByRole('button', { name: 'Atacar' }).click()
  await quanto.getByRole('spinbutton').fill('20')
  await expect(quanto.getByRole('status')).toContainText('Crítico! Acerta')
  await quanto.getByRole('button', { name: 'Registrar' }).click()
  await expect(tray(page).getByRole('button', { name: 'Rolar dano crítico (2d6+2)' })).toBeVisible()
  // O dado fica no meio da tela esperando o dano: Esc o guarda na faixa.
  await page.keyboard.press('Escape')
  await init.getByRole('button', { name: /Próxima vez/ }).click()
  await expect(init.getByText('Rodada 2')).toBeVisible()
  await expect(init.getByRole('button', { name: 'Tirar Atordoado de Ilmar' })).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Registro' })).toContainText('Atordoado acabou em Ilmar.')
  await expect(page.getByRole('region', { name: 'Vez de Brisa' })).toBeVisible()
})

test('Codex ao vivo: o jogador rola pela ficha, o mestre confere e todos veem', async ({ page, context, baseURL }) => {
  // Três páginas, dois tours e a checagem de acessibilidade: leva mais que o normal.
  test.setTimeout(90_000)
  await fakeCodex(context)
  await fakeRealtime(context, SERVER)
  const init = await combat(page, baseURL!)
  await init.getByRole('button', { name: /Próxima vez/ }).click()
  await expect(page.getByRole('region', { name: 'Vez de Taren' })).toBeVisible()

  // O convite, direto da barra do modo sessão.
  await page.locator('.sm-bar').getByRole('button', { name: 'Convidar jogadores' }).click()
  await page.getByRole('dialog', { name: 'Convidar jogadores' }).getByRole('button', { name: 'Criar o link do grupo' }).click()
  const link = await page.getByRole('textbox', { name: 'Link para os jogadores' }).inputValue()
  await page.keyboard.press('Escape')

  // Taren no celular: escolhe quem é e vê que é a vez dele.
  const taren = await context.newPage()
  // O link passa pela página de entrada (a da prévia no chat) e cai no app, com o mesmo código.
  expect(link).toContain('/mesa/?mesa=')
  await taren.goto(link)
  await expect(taren).toHaveURL(/\/app\/\?mesa=/)
  await expect(taren.locator('.turn-queue')).toContainText('Taren')
  await taren.getByRole('region', { name: 'Qual é o seu personagem?' }).getByRole('button', { name: 'Taren' }).click()
  // A vez dele chega no meio da tela, com os ataques; ele fecha para ver o resto.
  const vez = taren.getByRole('dialog', { name: 'Sua vez, Taren' })
  await expect(vez.getByRole('button', { name: /Espada longa/ })).toBeVisible()
  await vez.getByRole('button', { name: 'Fechar' }).click()
  await expect(taren.getByRole('status').filter({ hasText: 'Sua vez, Taren!' })).toBeVisible()
  await expect(taren.locator('.player-live')).toHaveText(/ao vivo/)
  // O (?) do Codex explica o que o jogador vê e como rola.
  const ajuda = await runPageTour(taren, 'A mesa no seu celular')
  expect(ajuda.filter((s) => s.spot).map((s) => s.title)).toEqual(expect.arrayContaining(['Ao vivo', 'Combate', 'A sua ficha', 'Rolar']))

  // Ilmar, em outra aba (o mesmo aparelho lembra quem é: aqui ele troca), só acompanha.
  const ilmar = await context.newPage()
  await ilmar.goto(link)
  await ilmar.getByRole('dialog', { name: 'Sua vez, Taren' }).getByRole('button', { name: 'Fechar' }).click()
  await ilmar.getByRole('button', { name: 'Rolar como Taren' }).click()
  await ilmar.getByRole('button', { name: 'Não sou Taren' }).click()
  await ilmar.getByRole('region', { name: 'Qual é o seu personagem?' }).getByRole('button', { name: 'Ilmar' }).click()
  await expect(ilmar.getByRole('button', { name: 'Rolar como Ilmar' })).toBeVisible()
  await expect(ilmar.locator('.player-live')).toHaveText(/ao vivo/)

  await taren.getByRole('button', { name: 'Rolar como Taren' }).click()
  const rolar = await runPageTour(taren, 'Rolar')
  expect(rolar.every((s) => s.spot)).toBe(true)
  await taren.getByRole('dialog', { name: 'Rolar como Taren' }).getByRole('button', { name: 'Atacar com Espada longa' }).click()
  await taren.getByRole('dialog', { name: 'Espada longa: em quem?' }).getByRole('button', { name: /^Bandido/ }).click()
  const quanto = taren.getByRole('dialog', { name: 'Quanto saiu no dado?' })
  await quanto.getByRole('spinbutton').fill('14')
  await expect(quanto.getByRole('status')).toContainText('Total 19')
  await quanto.getByRole('button', { name: 'Registrar' }).click()
  const feed = taren.getByRole('list', { name: 'Rolagens da mesa' })
  await expect(feed).toContainText('Você · Espada longa contra Bandido')

  // O mestre recebe, confere com a CA (que o jogador não vê) e devolve o veredito.
  await expect(tray(page)).toContainText('Taren · Espada longa contra Bandido')
  await expect(tray(page)).toContainText('Acerta')
  await expect(tray(page)).toContainText('pelo celular')
  await expect(page.getByRole('region', { name: 'Registro' })).toContainText('Taren — Espada longa contra Bandido (CA 13): 19 (Acerta) · 1d20+5 [14] · dado físico · pelo celular')
  await expect(feed).toContainText('Acerta')
  await expect(feed.getByLabel('conferido pelo mestre')).toBeVisible()
  // Copiar para o chat do grupo: sem a CA, que os jogadores não veem, nem na cópia do mestre.
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await taren.bringToFront()
  await feed.getByRole('button', { name: 'Copiar para o chat: Espada longa contra Bandido' }).click()
  await expect(feed.getByRole('button', { name: 'Copiado' })).toBeVisible()
  expect(await taren.evaluate(() => navigator.clipboard.readText())).toBe('🎲 Taren · Espada longa contra Bandido: 19 (Acerta) — 1d20+5 [14] · dado físico')
  await page.bringToFront()
  await tray(page).getByRole('button', { name: 'Copiar para o chat: Espada longa contra Bandido' }).click()
  await expect(tray(page).getByRole('button', { name: 'Copiado' })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('🎲 Taren · Espada longa contra Bandido: 19 (Acerta) — 1d20+5 [14] · dado físico')
  await expect(ilmar.getByRole('list', { name: 'Rolagens da mesa' })).toContainText('Taren · Espada longa contra Bandido')

  // O dano também vem do celular; o mestre decide tirar da vida.
  await taren.getByRole('button', { name: 'Rolar dano' }).click()
  await quanto.getByRole('spinbutton').fill('5')
  await expect(quanto.getByRole('status')).toContainText('Total 8')
  await quanto.getByRole('button', { name: 'Registrar' }).click()
  await tray(page).getByRole('button', { name: 'Tirar 8 PV de Bandido' }).click()
  await expect(init.getByRole('textbox', { name: 'PV de Bandido' })).toHaveValue('3/11')

  // Mesa e celular, com combate e rolagens na tela, sem problemas de acessibilidade (claro e escuro).
  for (const scheme of ['light', 'dark'] as const) {
    for (const p of [page, taren]) await p.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    await page.waitForTimeout(300)
    await expect.poll(() => audit(page)).toEqual([])
    await expect.poll(() => audit(taren)).toEqual([])
  }
})

test('sessão ao vivo: convidar, ver quem está na mesa, a abertura e o fim, no computador e no celular', async ({ page, context, baseURL }) => {
  test.setTimeout(90_000)
  await fakeCodex(context)
  await fakeRealtime(context, SERVER)
  await ostria(page, baseURL!)

  // Ninguém na mesa ainda: o convite fica à vista no alto.
  const presence = page.locator('.mesa-presence')
  await presence.getByRole('button', { name: 'Convidar jogadores' }).click()
  const convite = page.getByRole('dialog', { name: 'Convidar jogadores' })
  await convite.getByRole('button', { name: 'Criar o link do grupo' }).click()
  await expect(convite.getByRole('button', { name: 'Copiar o link' })).toBeFocused()
  await expect(convite.getByRole('img', { name: 'QR code do link para os jogadores' })).toBeVisible()
  await expect(convite).toContainText('Ninguém entrou ainda')
  const ajuda = await runPageTour(page, 'Convidar jogadores')
  expect(ajuda.filter((x) => x.spot).map((x) => x.title)).toEqual(['O código', 'O link', 'Conectados agora'])
  const link = await convite.getByRole('textbox', { name: 'Link para os jogadores' }).inputValue()

  // Taren abre o link no celular: aparece na hora para o mestre, e ele vê o mestre.
  const taren = await context.newPage()
  await taren.setViewportSize({ width: 390, height: 800 })
  await taren.goto(link)
  await taren.getByRole('region', { name: 'Qual é o seu personagem?' }).getByRole('button', { name: 'Taren' }).click()
  await expect(convite.getByRole('list', { name: 'Conectados agora' })).toContainText('Taren')
  const naMesa = taren.getByRole('region', { name: 'Conectados agora' })
  await expect(naMesa).toContainText('Mestre')
  await expect(naMesa).toContainText('Taren (você)')
  await page.keyboard.press('Escape')
  await expect(convite).toHaveCount(0)
  await expect(presence).toContainText('Taren')
  await expect(presence.getByRole('button', { name: 'Convidar', exact: true })).toBeVisible()
  // O mestre no celular: no alto cabe só quantos são (o nome segue para leitores de tela), sem sair da tela.
  const tamanho = page.viewportSize()!
  await page.setViewportSize({ width: 360, height: 740 })
  await expect(page.locator('.view-top .mesa-presence-count')).toBeVisible()
  await expect(page.locator('.view-top .mesa-presence-count')).toHaveText('1')
  await expect(page.locator('.view-top').getByRole('list', { name: 'Conectados agora' })).toContainText('Taren')
  const convidar = (await page.locator('.view-top .mesa-invite').boundingBox())!
  expect(convidar.x + convidar.width).toBeLessThanOrEqual(360)
  await page.setViewportSize(tamanho)

  // Começar: a sessão abre na tela inteira, com o que houve na última vez e quem chegou.
  await page.getByRole('button', { name: 'Começar agora' }).click()
  const abertura = page.getByRole('dialog', { name: 'A Torre' })
  await expect(abertura.getByRole('button', { name: 'Começar a jogar' })).toBeFocused()
  await expect(abertura).toContainText('Grupo de sexta · Sessão 2')
  await expect(abertura).toContainText('Da última vez…')
  await expect(abertura.getByRole('button', { name: 'Taren: joga hoje, no celular agora. Trocar' })).toBeVisible()
  await abertura.getByText('1 celular na mesa').click()
  await expect(abertura.getByRole('list', { name: 'Conectados agora' })).toContainText('Taren')
  // No celular, o aviso de que começou.
  await expect(taren.getByRole('status').filter({ hasText: 'A sessão começou' })).toContainText('Sessão 2 — A Torre')
  await expect(taren.locator('.player-session')).toHaveText(/Sessão 2/)
  await expect(naMesa).toContainText('Sessão 2 · A Torre')
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    await page.waitForTimeout(200)
    await expect.poll(() => audit(page)).toEqual([])
  }
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })

  await abertura.getByRole('button', { name: 'Começar a jogar' }).click()
  await expect(abertura).toHaveCount(0)
  // O app vira a mesa: o modo sessão, com o nome e o tempo de jogo no alto.
  await expect(page.locator('.sm-bar')).toContainText('Grupo de sexta · Sessão 2')
  await expect(page.locator('.sm-name')).toHaveText('A Torre')
  await expect(page.getByLabel('Tempo de jogo: 0 h 0 min')).toBeVisible()
  await gaveta(page, 'Registro')
  await page.getByRole('textbox', { name: 'Anotar no registro' }).fill('Ilsa apareceu na janela da Torre.')
  await page.getByRole('region', { name: 'Registro' }).getByRole('button', { name: 'Anotar' }).click()
  await expect(page.getByRole('region', { name: 'Registro' })).toContainText('A sessão começou.')

  // Encerrar: o resumo para o mestre, o aviso no celular e o registro em Ideias.
  await page.getByRole('button', { name: 'Encerrar sessão', exact: true }).click()
  await page.getByRole('group', { name: 'Encerrar a sessão?' }).getByRole('button', { name: 'Encerrar' }).click()
  const fim = page.getByRole('dialog', { name: 'Fim da sessão' })
  await expect(fim).toContainText('(1 nota)')
  await expect(fim).toContainText('< 1 min')
  await expect(taren.getByRole('status').filter({ hasText: 'A sessão terminou' })).toBeVisible()
  await expect(taren.locator('.player-session')).toHaveCount(0)
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    await taren.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    await page.waitForTimeout(200)
    await expect.poll(() => audit(page)).toEqual([])
    await expect.poll(() => audit(taren)).toEqual([])
  }
  // Taren fecha o Codex: sai da mesa para o mestre.
  await taren.close({ runBeforeUnload: true })
  await expect(presence).not.toContainText('Taren')
  await expect(presence.getByRole('button', { name: 'Convidar jogadores' })).toBeAttached()
  await fim.getByRole('button', { name: 'Revisar em Ideias' }).click()
  await expect(page.getByText(/Ilsa apareceu na janela da Torre\./).first()).toBeVisible()
})

test('improvisar na mesa: quem não veio, anunciar e revelar na hora, e o celular mostra tudo', async ({ page, context, baseURL }) => {
  test.setTimeout(120_000)
  await fakeCodex(context)
  await fakeRealtime(context, SERVER)
  await ostria(page, baseURL!)
  await page.locator('.mesa-presence').getByRole('button', { name: 'Convidar jogadores' }).click()
  const convite = page.getByRole('dialog', { name: 'Convidar jogadores' })
  await convite.getByRole('button', { name: 'Criar o link do grupo' }).click()
  const link = await convite.getByRole('textbox', { name: 'Link para os jogadores' }).inputValue()
  await page.keyboard.press('Escape')

  // No celular, cada personagem aparece com quem joga com ele.
  const brisa = await context.newPage()
  await brisa.setViewportSize({ width: 390, height: 800 })
  await brisa.goto(link)
  const quem = brisa.getByRole('region', { name: 'Qual é o seu personagem?' })
  await expect(quem.getByRole('button', { name: /Taren/ })).toContainText('Bruno')
  await quem.getByRole('button', { name: /Brisa/ }).click()

  // Bruno e Carla não vieram: Taren fica de fora e o mestre conduz Ilmar.
  await page.getByRole('button', { name: 'Começar agora' }).click()
  const abertura = page.getByRole('dialog', { name: 'A Torre' })
  await expect(abertura.getByRole('button', { name: /^Brisa: joga hoje, no celular agora/ })).toBeVisible()
  // Um toque no rosto: não veio. Outro: o mestre conduz.
  await abertura.getByRole('button', { name: /^Taren: joga hoje/ }).click()
  await expect(abertura.getByRole('button', { name: /^Taren: não veio/ })).toBeVisible()
  await abertura.getByRole('button', { name: /^Ilmar: joga hoje/ }).click()
  await abertura.getByRole('button', { name: /^Ilmar: não veio/ }).click()
  await expect(abertura.getByRole('button', { name: /^Ilmar: você conduz/ })).toBeVisible()
  await abertura.getByRole('button', { name: 'Começar a jogar' }).click()
  await brisa.getByRole('status').filter({ hasText: 'A sessão começou' }).click()

  const grupo = await gaveta(page, 'Grupo')
  await expect(grupo.locator('.pc-out')).toContainText('Taren')
  await expect(grupo.locator('.pc-card', { hasText: 'Ilmar' })).toContainText('mestre conduz')
  const init = page.getByRole('region', { name: 'Iniciativa' })
  await page.getByRole('button', { name: 'Luta!' }).click()
  await expect(init.locator('.fight-row')).toHaveCount(2)
  await expect(init).not.toContainText('Taren')
  await gaveta(page, 'Registro')
  // Ilmar o mestre conduz (já rolado); Brisa rola no celular, e só então os turnos se definem.
  await expect(init.locator('.fight-row', { hasText: 'Brisa' })).toContainText('rolando no celular')
  await expect(init.getByRole('button', { name: 'Definir turnos' })).toBeDisabled()
  // No celular, o pedido abre no meio da tela com o botão de rolar; "Depois" guarda no alto do Codex.
  const chamada = brisa.getByRole('dialog', { name: 'Combate: role a iniciativa' })
  await expect(chamada).toContainText('Combate!')
  await expect(chamada.getByRole('button', { name: 'Rolar Iniciativa (+3)' })).toBeFocused()
  await chamada.getByRole('button', { name: 'Depois' }).click()
  await expect(chamada).toHaveCount(0)
  const guardado = brisa.getByRole('region', { name: 'Combate: role a iniciativa' })
  await guardado.getByRole('button', { name: /^Rolar Iniciativa/ }).click()
  const dado = brisa.getByRole('dialog', { name: 'Quanto saiu no dado?' })
  await dado.getByRole('spinbutton').fill('12')
  await dado.getByRole('button', { name: 'Registrar' }).click()
  await expect(guardado).toHaveCount(0)
  await expect(init.getByRole('button', { name: /^Brisa: iniciativa 15/ })).toBeVisible()
  await init.getByRole('button', { name: 'Definir turnos' }).click()
  await expect(brisa.locator('.turn-queue')).toContainText('Você')
  await expect(page.getByRole('region', { name: 'Registro' })).toContainText('Taren fica de fora desta sessão (Bruno não veio).')
  await expect(brisa.locator('.codex-pc', { hasText: 'Taren' })).toContainText('Fora desta sessão')
  await expect(brisa.locator('.codex-pc', { hasText: 'Ilmar' })).toContainText('Com o mestre nesta sessão')

  // Um inimigo aparece, criado na hora: aviso na tela de todos, nome no Codex, lugar na iniciativa.
  await page.getByRole('button', { name: 'Anunciar', exact: true }).click()
  const anunciar = page.getByRole('dialog', { name: 'Anunciar para o grupo' })
  await anunciar.getByRole('button', { name: 'Um inimigo aparece!' }).click()
  await expect(anunciar.getByRole('radio', { name: 'Perigo' })).toHaveAttribute('aria-checked', 'true')
  await anunciar.getByRole('combobox', { name: 'Quem aparece (opcional)' }).fill('Vulto da Torre')
  await page.getByRole('option', { name: /Criar “Vulto da Torre”/ }).click()
  await expect(anunciar.getByRole('switch', { name: 'Entra no combate (iniciativa)' })).toBeChecked()
  const ajuda = await runPageTour(page, 'Anunciar para o grupo')
  expect(ajuda.every((x) => x.spot)).toBe(true)
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    await page.waitForTimeout(200)
    await expect.poll(() => audit(page)).toEqual([])
  }
  await anunciar.getByRole('button', { name: 'Anunciar', exact: true }).click()
  await expect(anunciar).toHaveCount(0)

  const aviso = brisa.getByRole('alert').filter({ hasText: 'Um inimigo aparece!' })
  await expect(aviso).toContainText('Perigo!')
  for (const scheme of ['light', 'dark'] as const) {
    await brisa.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    await brisa.waitForTimeout(200)
    await expect.poll(() => audit(brisa)).toEqual([])
  }
  await aviso.click()
  const revelou = brisa.getByRole('status').filter({ hasText: 'O grupo descobriu' })
  await expect(revelou).toContainText('Vulto da Torre')
  await revelou.click()
  await expect(brisa.locator('.player-notice')).toContainText('Um inimigo aparece!')
  await expect(brisa.locator('.turn-queue')).toContainText('Vulto da Torre')
  await expect(init.locator('.fight-row')).toHaveCount(3)
  await expect(page.getByRole('region', { name: 'Registro' })).toContainText('Aviso à mesa: Um inimigo aparece!')

  // Um segredo, com um toque, direto da mesa.
  const segredos = page.getByRole('region', { name: 'Segredos' })
  await segredos.getByRole('button', { name: 'Revelar o fato: Vaelor sobreviveu à Queda' }).click()
  await expect(segredos.getByRole('list', { name: 'Revelado nesta sessão' })).toContainText('Vaelor sobreviveu à Queda')
  await expect(brisa.getByRole('status').filter({ hasText: 'O mestre revelou' })).toContainText('Vaelor sobreviveu à Queda')
  await expect(brisa.getByText('Vaelor sobreviveu à Queda').last()).toBeAttached()
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    await page.waitForTimeout(200)
    await expect.poll(() => audit(page)).toEqual([])
  }
})

test('modo sessão: o app vira a mesa, sai e volta de qualquer lugar', async ({ page }) => {
  test.setTimeout(90_000)
  await page.goto('/app/?exemplo=ostria')
  await expect(page.getByRole('button', { name: 'Continuar escrevendo' })).toBeVisible()
  await irPara(page, 'Mesa')
  await page.getByRole('button', { name: 'Começar agora' }).click()
  await page.getByRole('button', { name: 'Começar a jogar' }).click()

  // Sem o menu da escrita: só a mesa, com a sessão no alto.
  const areas = page.getByRole('navigation', { name: 'Áreas' })
  await expect(areas).toBeHidden()
  await expect(page.getByRole('tab', { name: 'Preparar' })).toHaveCount(0)
  await expect(page.locator('.sm-name')).toHaveText('A Torre')
  await expect(page.getByRole('timer', { name: /Tempo de jogo/ })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Preparação da sessão' })).toHaveValue(/Luz na janela da Torre/)
  // O palco: a cena no meio, o roteiro (com os segredos) à esquerda e o resto à direita, um por vez.
  await expect(page.getByRole('group', { name: 'Cena atual' })).toBeVisible()
  for (const region of ['Roteiro', 'Segredos']) await expect(page.getByRole('region', { name: region, exact: true })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Quem joga hoje' })).toBeVisible()
  for (const nome of ['Registro', 'Dados', 'Relógios', 'Iniciativa', 'Grupo'] as const) await gaveta(page, nome)
  await expect(page.locator('.gaveta.is-direita')).toHaveCount(1)
  // Os tracinhos das cenas fecham e abrem o roteiro, e o app lembra o que ficou aberto.
  await page.getByRole('button', { name: /Fechar o roteiro$/ }).last().click()
  await expect(page.getByRole('region', { name: 'Roteiro', exact: true })).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('region', { name: 'Personagens', exact: true })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Roteiro', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: /Abrir o roteiro$/ }).click()
  await expect(page.getByRole('region', { name: 'Roteiro', exact: true })).toBeVisible()

  // A ficha completa de um personagem, sem sair da mesa.
  await page.getByRole('button', { name: 'Ficha de Brisa' }).click()
  const ficha = page.getByRole('dialog', { name: 'Ficha de Brisa' })
  await expect(ficha).toContainText('Rapieira')
  await page.keyboard.press('Escape')
  await expect(ficha).toHaveCount(0)

  const ajuda = await runPageTour(page, 'Modo sessão')
  // No computador, cada passo destaca a sua parte (as abas de baixo são só do celular).
  expect(ajuda.every((x) => x.spot)).toBe(true)
  expect(ajuda.map((x) => x.title)).not.toContain('À mão, sem sair do jogo')
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    await page.waitForTimeout(200)
    await expect.poll(() => audit(page)).toEqual([])
  }

  // Sair: o app volta, a sessão continua; de qualquer área, um toque volta para ela.
  await more(page, 'Sair do modo sessão')
  await expect(areas).toBeVisible()
  await expect(page.getByRole('button', { name: 'Voltar para a sessão' })).toBeVisible()
  await irPara(page, /^Mundo/)
  await page.getByRole('button', { name: /Sessão 2 ao vivo · Voltar/ }).click()
  await expect(page.locator('.session-mode-view')).toBeVisible()
  await expect(areas).toBeHidden()
  await page.reload()
  await expect(page.locator('.session-mode-view')).toBeVisible()

  // Encerrar: o resumo, e o app volta ao normal, sem a pílula.
  await page.getByRole('button', { name: 'Encerrar sessão', exact: true }).click()
  await page.getByRole('group', { name: 'Encerrar a sessão?' }).getByRole('button', { name: 'Encerrar' }).click()
  await page.getByRole('dialog', { name: 'Fim da sessão' }).getByRole('button', { name: 'Fechar' }).click()
  await expect(page.locator('.session-mode-view')).toHaveCount(0)
  await expect(areas).toBeVisible()
  await expect(page.getByRole('button', { name: /ao vivo · Voltar/ })).toHaveCount(0)
})

test('sessão no celular: a cena é o palco, o dado cai na tela e o resto abre por cima', async ({ page }) => {
  test.setTimeout(90_000)
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto('/app/?exemplo=ostria')
  await expect(page.getByRole('button', { name: 'Continuar escrevendo' })).toBeVisible()
  await irPara(page, 'Mesa')
  await page.getByRole('button', { name: 'Começar agora' }).click()
  // A abertura: o que o grupo viveu, nunca o preparo do mestre (que é segredo).
  const abertura = page.getByRole('dialog', { name: 'A Torre' })
  await expect(abertura).toContainText('Da última vez…')
  await expect(abertura).not.toContainText('Ilsa pode aparecer')
  await page.getByRole('button', { name: 'Começar a jogar' }).click()
  await expect(page.locator('.universe-chip')).toBeHidden()
  await expect(page.locator('.sm-name')).toBeInViewport()

  // A primeira cena espera o mestre (os jogadores ainda não a veem), com o começo forte para ler e o cenário do nome dela.
  const cena = page.getByRole('group', { name: 'Cena atual' })
  await expect(cena).toContainText('só você vê')
  await expect(cena).toContainText('Um corvo pousa na mesa da taverna')
  const fundo = page.locator('.palco-fundo')
  await expect(fundo).toHaveAttribute('data-cenario', 'salao')
  await expect(page.getByRole('list', { name: 'Quem joga hoje' }).getByRole('button', { name: /^Ficha de Brisa/ })).toBeVisible()
  const partes = page.getByRole('navigation', { name: 'Partes da sessão' })
  await expect(partes.getByRole('button', { name: 'Luta!' })).toBeInViewport()
  await cena.getByRole('button', { name: 'Começar a cena' }).dblclick() // um toque duplo não pula cena
  await expect(cena).toContainText('Cena 1 de 4')
  await page.waitForTimeout(950) // a espera contra o toque duplo
  await cena.getByRole('button', { name: 'Próxima: Subir pelas falésias' }).click()
  await expect(cena).toContainText('Cena 2 de 4')
  await expect(cena).not.toContainText('Para ler em voz alta')
  await expect(fundo).toHaveAttribute('data-cenario', 'montanha')

  // Trocar o cenário: pintado ou um lugar do mundo.
  await cena.getByRole('button', { name: 'Trocar o cenário' }).click()
  await page.getByRole('dialog', { name: /^Cenário de/ }).getByRole('button', { name: 'Mar', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(fundo).toHaveAttribute('data-cenario', 'mar')

  // O dado do meio: com dados de verdade, a pessoa diz o que saiu, e ele cai no meio da tela; um toque o tira de lá.
  await partes.getByRole('button', { name: 'Rolar 1d20' }).click()
  const quanto = page.getByRole('dialog', { name: 'Quanto saiu no dado?' })
  await quanto.getByRole('spinbutton').fill('18')
  await quanto.getByRole('button', { name: 'Registrar' }).click()
  const caiu = page.locator('.dice-tray.is-caiu')
  await expect(caiu.locator('.tray-latest .tray-total')).toHaveText('18')
  expect((await caiu.boundingBox())!.height).toBe(800)
  await caiu.click({ position: { x: 40, y: 700 } })
  await expect(caiu).toHaveCount(0)
  // Segurar abre os outros dados.
  const dado = (await partes.getByRole('button', { name: 'Rolar 1d20' }).boundingBox())!
  await page.mouse.move(dado.x + 30, dado.y + 30)
  await page.mouse.down()
  await expect(page.getByRole('dialog', { name: 'Dados', exact: true }).getByRole('button', { name: 'd6', exact: true })).toBeVisible()
  await page.mouse.up()
  await expect(quanto).toHaveCount(0)
  await page.keyboard.press('Escape')

  // Do grupo (no ⋯) para a ficha: uma janela por vez, e fechar volta para o jogo.
  await more(page, 'Grupo')
  await page.getByRole('dialog', { name: 'Grupo', exact: true }).getByRole('button', { name: 'Ficha de Brisa' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(1)
  await expect(page.getByRole('dialog', { name: 'Ficha de Brisa' })).toContainText('Rapieira')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)

  // Rolar de dentro da folha: o resultado aparece por cima dela, sem cobrir a tela.
  await more(page, 'Grupo')
  const grupo = page.getByRole('dialog', { name: 'Grupo', exact: true })
  await grupo.locator('summary').first().click()
  await grupo.locator('button.chip[title^="Rolar "]').first().click()
  await page.getByRole('button', { name: 'Rolar no app' }).click()
  const bandeja = tray(page)
  await expect(bandeja).toBeVisible()
  expect(
    await bandeja.evaluate((el) => {
      const r = el.getBoundingClientRect()
      return r.height < innerHeight / 2 && el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
    }),
    'a bandeja ficou atrás da folha, ou tomou a tela',
  ).toBe(true)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(bandeja).toHaveCount(0, { timeout: 8000 }) // sai sozinha

  // Um toque duplo sem querer mostra um passo só.
  await partes.getByRole('button', { name: 'Revelar' }).click()
  const cartas = page.getByRole('region', { name: 'Cartas' })
  const frente = cartas.getByRole('button', { name: /^Virar a carta: mostrar o resumo/ })
  await expect(frente).toContainText('O grupo só sabe o nome')
  const quem = await frente.locator('strong').innerText()
  await frente.dblclick()
  await expect(cartas.getByRole('status')).toHaveText('Agora o grupo sabe')
  await expect(cartas.locator('.carta.is-virada')).toContainText(quem)
  // Desfazer volta a carta como estava; a próxima virada conta só o resumo de novo.
  await cartas.getByRole('button', { name: 'Desfazer' }).click()
  await expect(cartas.locator('.is-frente')).toContainText(quem)
  await expect(cartas.locator('.is-frente')).toContainText('O grupo só sabe o nome')
  await cartas.locator('.is-frente').click()
  // Os segredos e a busca continuam ali.
  await page.getByText('Procurar outra coisa ou ver os segredos').click()
  await expect(page.getByRole('region', { name: 'Segredos' })).toBeVisible()
  await cartas.getByRole('button', { name: 'Voltar à cena' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await partes.getByRole('button', { name: 'Revelar' }).click()
  await page.keyboard.press('Escape')

  // O roteiro abre nos tracinhos do alto; tocar numa cena começa ela e fecha a folha.
  await page.getByRole('button', { name: 'Cena 2 de 4. Abrir o roteiro' }).click()
  const roteiro = page.getByRole('dialog', { name: 'Roteiro', exact: true })
  await expect(roteiro.getByRole('textbox', { name: 'Preparação da sessão' })).toHaveValue(/Luz na janela da Torre/)
  await roteiro.getByRole('button', { name: 'Começar a cena: Cassian chega com a guarda' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(cena).toContainText('Cassian chega com a guarda')
  // Anotar, sem sair da cena.
  await cena.getByRole('button', { name: 'Anotar o que aconteceu' }).click()
  await page.getByRole('textbox', { name: 'Anotar no registro' }).fill('Correram pela escada.')
  await page.getByRole('button', { name: 'Anotar', exact: true }).click()
  await expect(page.getByRole('region', { name: 'Registro' })).toContainText('Correram pela escada.')
  await page.keyboard.press('Escape')

  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    await page.waitForTimeout(200)
    await expect.poll(() => audit(page)).toEqual([])
    await partes.getByRole('button', { name: 'Revelar' }).click()
    await expect.poll(() => audit(page)).toEqual([])
    await page.keyboard.press('Escape')
  }

  // A luta começa num toque, no jeito de iniciativa da mesa.
  await more(page, 'Iniciativa')
  await page.getByRole('radio', { name: 'Pipoca' }).click()
  await page.keyboard.press('Escape')
  await partes.getByRole('button', { name: 'Luta!' }).click()
  await expect(page.getByRole('region', { name: 'Iniciativa' })).toContainText('Pipoca')
  await expect(partes.getByRole('button', { name: 'Luta!' })).toHaveCount(0)

  // Encerrar: o resumo, e o app volta ao normal, sem a pílula. No celular, fica no ⋯.
  await more(page, 'Encerrar sessão')
  await page.getByRole('group', { name: 'Encerrar a sessão?' }).getByRole('button', { name: 'Encerrar' }).click()
  await page.getByRole('dialog', { name: 'Fim da sessão' }).getByRole('button', { name: 'Fechar' }).click()
  await expect(page.locator('.session-mode-view')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /ao vivo · Voltar/ })).toHaveCount(0)
})

test('o palco nos dois celulares: a mesma cena, o mesmo cenário e o dado de quem joga', async ({ page, context, baseURL }) => {
  test.setTimeout(90_000)
  await fakeCodex(context)
  await fakeRealtime(context, SERVER)
  await ostria(page, baseURL!)
  await page.locator('.mesa-presence').getByRole('button', { name: 'Convidar jogadores' }).click()
  const convite = page.getByRole('dialog', { name: 'Convidar jogadores' })
  await convite.getByRole('button', { name: 'Criar o link do grupo' }).click()
  const link = await convite.getByRole('textbox', { name: 'Link para os jogadores' }).inputValue()
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 390, height: 800 })
  const brisa = await context.newPage()
  await brisa.setViewportSize({ width: 390, height: 800 })
  await brisa.goto(link)
  await brisa.getByRole('region', { name: 'Qual é o seu personagem?' }).getByRole('button', { name: /Brisa/ }).click()
  await page.getByRole('button', { name: 'Começar agora' }).click()
  await page.getByRole('button', { name: 'Começar a jogar' }).click()
  await brisa.getByRole('status').filter({ hasText: 'A sessão começou' }).click()
  await brisa.getByRole('button', { name: 'Palco' }).click()
  // Enquanto o mestre não começa, o jogador não vê a cena; e nunca vê o que vem depois.
  await expect(brisa.getByRole('group', { name: 'Cena' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Começar a cena' }).click()
  const palco = brisa.getByRole('group', { name: 'Cena' })
  await expect(palco).toContainText('A chave na taverna')
  await expect(palco.locator('.cenario')).toHaveAttribute('data-cenario', 'salao')
  await expect(palco).toContainText('Brisa')
  await expect(brisa.locator('body')).not.toContainText('Subir pelas falésias')
  expect((await palco.boundingBox())!.width, 'a cena vai de ponta a ponta').toBe(390)
  await expect.poll(() => audit(brisa)).toEqual([])

  // O dado de quem joga cai no meio da tela dos dois.
  await brisa.getByRole('button', { name: 'Rolar como Brisa' }).click()
  await brisa.getByRole('dialog').getByRole('button', { name: /^Força|^FOR|^Destreza|^DES/ }).first().click()
  const dado = brisa.getByRole('dialog', { name: 'Quanto saiu no dado?' })
  await dado.getByRole('spinbutton').fill('17')
  await dado.getByRole('button', { name: 'Registrar' }).click()
  await expect(brisa.locator('.pj-caiu')).toBeVisible()
  await expect(page.locator('.dice-tray.is-caiu')).toContainText('Brisa')
  await expect(brisa.locator('.pj-caiu')).toHaveCount(0, { timeout: 6000 })
})

test('o mestre pede um teste, põe inimigos prontos no combate e publica o diário; o celular acompanha tudo', async ({ page, context, baseURL }) => {
  test.setTimeout(120_000)
  await fakeCodex(context)
  await fakeRealtime(context, SERVER)
  await ostria(page, baseURL!)
  await page.locator('.mesa-presence').getByRole('button', { name: 'Convidar jogadores' }).click()
  const convite = page.getByRole('dialog', { name: 'Convidar jogadores' })
  await convite.getByRole('button', { name: 'Criar o link do grupo' }).click()
  const link = await convite.getByRole('textbox', { name: 'Link para os jogadores' }).inputValue()
  await page.keyboard.press('Escape')
  const brisa = await context.newPage()
  await brisa.setViewportSize({ width: 390, height: 800 })
  await brisa.goto(link)
  await brisa.getByRole('region', { name: 'Qual é o seu personagem?' }).getByRole('button', { name: /Brisa/ }).click()
  await page.getByRole('button', { name: 'Começar agora' }).click()
  await page.getByRole('button', { name: 'Começar a jogar' }).click()
  await brisa.getByRole('status').filter({ hasText: 'A sessão começou' }).click()

  // Bestiário: três goblins entram numerados, com os ataques prontos na vez deles.
  const init = page.getByRole('region', { name: 'Iniciativa' })
  await page.getByRole('button', { name: 'Luta!' }).click()
  await init.getByRole('combobox', { name: 'Inimigo pronto' }).selectOption({ label: 'Goblin das falésias' })
  await init.getByRole('textbox', { name: 'Quantos' }).fill('3')
  await init.getByRole('button', { name: 'Pôr no combate' }).click()
  await expect(init.locator('.fight-row', { hasText: 'Goblin das falésias' })).toHaveCount(3)
  // Brisa rola no celular; por Taren e Ilmar (sem celular), o mestre rola.
  await brisa.getByRole('dialog', { name: 'Combate: role a iniciativa' }).getByRole('button', { name: /^Rolar Iniciativa/ }).click()
  const dado = brisa.getByRole('dialog', { name: 'Quanto saiu no dado?' })
  await dado.getByRole('spinbutton').fill('10')
  await dado.getByRole('button', { name: 'Registrar' }).click()
  for (const pc of ['Taren', 'Ilmar']) await init.getByRole('button', { name: `Rolar por ${pc}` }).click()
  await init.getByRole('button', { name: 'Definir turnos' }).click()
  // Até a vez de um goblin.
  for (let i = 0; i < 6 && !(await page.getByRole('region', { name: /^Vez de Goblin das falésias/ }).count()); i++) await init.getByRole('button', { name: /Próxima vez/ }).click()
  await editRow(init, 'Goblin das falésias 2')
  for (const n of [1, 2, 3]) await expect(init).toContainText(`Goblin das falésias ${n}`)
  await expect(init.getByRole('textbox', { name: 'PV de Goblin das falésias 2' })).toHaveValue('7/7')
  const vez = page.getByRole('region', { name: /^Vez de Goblin das falésias/ })
  await expect(vez.getByRole('button', { name: 'Atacar com Cimitarra (+4)' })).toBeVisible()
  await expect(brisa.locator('.turn-queue')).toContainText('Goblin das falésias 3')

  // Pedir teste: Percepção, CD 15. O celular mostra o pedido; o resultado volta para o mestre.
  await page.getByRole('button', { name: 'Pedir teste' }).click()
  const pedir = page.getByRole('dialog', { name: 'Pedir teste' })
  await pedir.getByRole('combobox', { name: 'O que rolar' }).selectOption({ label: 'Percepção' })
  await pedir.getByRole('textbox', { name: 'Dificuldade (só você vê)' }).fill('15')
  const ajuda = await runPageTour(page, 'Pedir teste')
  expect(ajuda.every((x) => x.spot)).toBe(true)
  await pedir.getByRole('button', { name: 'Pedir', exact: true }).click()
  const testes = page.getByRole('region', { name: 'Testes pedidos' })
  await expect(testes).toContainText('Percepção · CD 15')
  await expect(testes).toContainText('0 de 3')

  const pedido = brisa.getByRole('dialog', { name: 'Teste pedido: Percepção' })
  await expect(pedido).toContainText('O mestre pede um teste')
  await pedido.getByRole('button', { name: /^Rolar Percepção/ }).click()
  const quanto = brisa.getByRole('dialog', { name: 'Quanto saiu no dado?' })
  await quanto.getByRole('spinbutton').fill('16')
  await quanto.getByRole('button', { name: 'Registrar' }).click()
  await expect(pedido).toHaveCount(0)
  await expect(testes.locator('.request-row', { hasText: 'Brisa' })).toContainText('passou')
  await expect(brisa.getByRole('list', { name: 'Rolagens da mesa' })).toContainText('Passou')
  await testes.getByRole('button', { name: 'Rolar por Taren' }).click()
  await expect(testes).toContainText('2 de 3')
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    await page.waitForTimeout(200)
    await expect.poll(() => audit(page)).toEqual([])
  }
  await testes.getByRole('button', { name: 'Encerrar' }).click()
  await expect(testes).toHaveCount(0)

  // O diário: o mestre começa pelas notas, revisa e publica; o Codex dos jogadores mostra.
  await gaveta(page, 'Registro')
  await page.getByRole('textbox', { name: 'Anotar no registro' }).fill('Os goblins fugiram pelas falésias.')
  await page.getByRole('region', { name: 'Registro' }).getByRole('button', { name: 'Anotar' }).click()
  await page.getByRole('button', { name: 'Encerrar sessão', exact: true }).click()
  await page.getByRole('group', { name: 'Encerrar a sessão?' }).getByRole('button', { name: 'Encerrar' }).click()
  const fim = page.getByRole('dialog', { name: 'Fim da sessão' })
  // "O que aconteceu?" já vem aberto no fim da sessão.
  await expect(fim.getByRole('heading', { name: 'O que aconteceu?' })).toBeVisible()
  await fim.getByRole('button', { name: 'Começar pelas notas do registro' }).click()
  const resumo = fim.getByRole('textbox', { name: 'Resumo da sessão' })
  await expect(resumo).toHaveValue('Os goblins fugiram pelas falésias.')
  await resumo.fill('Os goblins fugiram pelas falésias. Ilsa observava da Torre.')
  await fim.getByText('Mostrar aos jogadores, no diário').click()
  await expect(fim.getByRole('switch', { name: 'Mostrar aos jogadores, no diário' })).toBeChecked()
  await fim.getByRole('button', { name: 'Fechar' }).click()
  const diario = brisa.locator('.codex-journal')
  await expect(diario).toContainText('Sessão 2 — A Torre')
  await expect(diario).toContainText('Ilsa observava da Torre.')
  // Junto do resumo, quem jogou.
  await expect(diario.locator('.codex-journal-facts').first()).toContainText('Taren')
  for (const scheme of ['light', 'dark'] as const) {
    await brisa.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    await brisa.waitForTimeout(200)
    await expect.poll(() => audit(brisa)).toEqual([])
  }

  // O bestiário fica em Dados e tabelas, para criar e acertar os inimigos.
  await page.getByRole('tab', { name: 'Dados', exact: true }).click()
  const bestiario = page.getByRole('region', { name: 'Inimigos prontos' })
  await expect(bestiario).toContainText('Goblin das falésias')
  await bestiario.getByRole('button', { name: /Capanga do porto/ }).click()
  await expect(bestiario.getByRole('textbox', { name: 'Dano de Porrete' })).toHaveValue('1d6+1')
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    await page.waitForTimeout(200)
    await expect.poll(() => audit(page)).toEqual([])
  }
})

test('escudo e cartão: roteiro e cena, relógio, pipoca pelo celular e por lados', async ({ page, context, baseURL }) => {
  test.setTimeout(120_000)
  await fakeCodex(context)
  await fakeRealtime(context, SERVER)
  await ostria(page, baseURL!)
  await page.locator('.mesa-presence').getByRole('button', { name: 'Convidar jogadores' }).click()
  const convite = page.getByRole('dialog', { name: 'Convidar jogadores' })
  await convite.getByRole('button', { name: 'Criar o link do grupo' }).click()
  const link = await convite.getByRole('textbox', { name: 'Link para os jogadores' }).inputValue()
  await page.keyboard.press('Escape')
  const brisa = await context.newPage()
  await brisa.setViewportSize({ width: 390, height: 844 })
  await brisa.goto(link)
  // Sem dizer quem é, o celular abre na aba "Eu", com a escolha do personagem.
  await brisa.getByRole('region', { name: 'Qual é o seu personagem?' }).getByRole('button', { name: /Brisa/ }).click()
  await page.getByRole('button', { name: 'Começar agora' }).click()
  await page.getByRole('button', { name: 'Começar a jogar' }).click()
  await brisa.getByRole('status').filter({ hasText: 'A sessão começou' }).click()

  // O roteiro: tocar numa cena começa ela, e o celular mostra; riscar passa para a próxima.
  const roteiro = page.getByRole('region', { name: 'Roteiro' })
  await expect(roteiro.getByRole('textbox', { name: 'Início forte' })).toHaveValue(/Um corvo pousa/)
  await roteiro.getByRole('button', { name: 'Começar a cena: Subir pelas falésias' }).click()
  await expect(page.getByRole('group', { name: 'Cena atual' })).toContainText('Subir pelas falésias')
  await expect(brisa.getByRole('group', { name: 'Cena' })).toContainText('Vento forte, pedra molhada')
  // O relógio enche um pedaço, e o celular acompanha.
  await gaveta(page, 'Relógios')
  await page.getByRole('button', { name: 'Encher um pedaço de A guarda de Cassian chega' }).click()
  await expect(brisa.getByRole('list', { name: 'Relógios' })).toContainText('2 de 4')
  await gaveta(page, 'Registro')
  await expect(page.getByRole('region', { name: 'Registro' })).toContainText('Relógio A guarda de Cassian chega: 2 de 4')

  // Pipoca: Taren começa e passa para Brisa; ela vê a vez no meio da tela e passa para o goblin.
  const init = page.getByRole('region', { name: 'Iniciativa' })
  await (await gaveta(page, 'Iniciativa')).getByRole('radio', { name: 'Pipoca' }).click()
  await page.getByRole('button', { name: 'Luta!' }).click()
  await init.getByRole('combobox', { name: 'Inimigo pronto' }).selectOption({ label: 'Goblin das falésias' })
  await init.getByRole('button', { name: 'Pôr no combate' }).click()
  await init.getByRole('combobox', { name: 'Quem começa?' }).selectOption({ label: 'Taren' })
  await init.getByRole('button', { name: 'Definir turnos' }).click()
  await page.getByRole('group', { name: 'Passar a vez' }).getByRole('button', { name: 'Brisa' }).click()
  const vez = brisa.getByRole('dialog', { name: 'Sua vez, Brisa' })
  await expect(vez.getByRole('button', { name: /Rapieira/ })).toBeVisible()
  for (const scheme of ['light', 'dark'] as const) {
    await brisa.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    await brisa.waitForTimeout(200)
    await expect.poll(() => audit(brisa)).toEqual([])
  }
  // Fechou o aviso para ver a mesa: a vez segue no pé da tela, e dá para terminar por ali.
  await vez.getByRole('button', { name: 'Fechar' }).click()
  const pe = brisa.getByRole('region', { name: 'Sua vez, Brisa' })
  await expect(pe.getByRole('button', { name: /Rapieira/ })).toBeInViewport({ ratio: 1 })
  for (const scheme of ['light', 'dark'] as const) {
    await brisa.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    await brisa.waitForTimeout(200)
    await expect.poll(() => audit(brisa)).toEqual([])
  }
  // Atacou: o dano e "Terminei" ficam à mão, sem o aviso voltar por cima.
  await pe.getByRole('button', { name: /Rapieira/ }).click()
  await brisa.getByRole('dialog', { name: 'Rapieira: em quem?' }).getByRole('button', { name: /^Goblin/ }).click()
  const saiu = brisa.getByRole('dialog', { name: 'Quanto saiu no dado?' })
  await saiu.getByRole('spinbutton').fill('19')
  await saiu.getByRole('button', { name: 'Registrar' }).click()
  await expect(pe.getByRole('button', { name: /^Rolar dano/ })).toBeInViewport({ ratio: 1 })
  await expect(pe.getByRole('button', { name: 'Terminei' })).toBeInViewport({ ratio: 1 })
  await expect(vez).toHaveCount(0)
  await pe.getByRole('button', { name: 'Terminei' }).click()
  await pe.getByRole('group', { name: 'Terminei: quem vem agora?' }).getByRole('button', { name: 'Goblin das falésias' }).click()
  await expect(pe).toHaveCount(0)
  await expect(vez).toHaveCount(0)
  await expect(page.getByRole('list', { name: 'Fila de turnos' }).locator('.tq.is-now')).toContainText('Goblin')
  await gaveta(page, 'Registro')
  await expect(page.getByRole('region', { name: 'Registro' })).toContainText('Brisa passa a vez para Goblin das falésias.')

  // As abas do cartão: a ficha para jogar e o Codex em partes.
  const abas = brisa.getByRole('navigation', { name: 'Partes da mesa' })
  await abas.getByRole('button', { name: 'Eu' }).click()
  await expect(brisa.getByRole('region', { name: 'Eu' }).getByRole('button', { name: /Rapieira/ })).toBeVisible()
  await abas.getByRole('button', { name: 'O grupo sabe' }).click()
  await expect(brisa.locator('.codex-sec').first()).toBeVisible()
  for (const scheme of ['light', 'dark'] as const) {
    await brisa.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    await brisa.waitForTimeout(200)
    await expect.poll(() => audit(brisa)).toEqual([])
  }

  // Por lados: os heróis escolhem a ordem; quando todos agiram, vem a vez dos inimigos.
  await init.getByRole('button', { name: 'Encerrar combate' }).click()
  await page.getByRole('group', { name: 'Encerrar o combate?' }).getByRole('button', { name: 'Encerrar' }).click()
  await (await gaveta(page, 'Iniciativa')).getByRole('radio', { name: 'Por lados' }).click()
  await page.getByRole('button', { name: 'Luta!' }).click()
  await init.getByRole('combobox', { name: 'Inimigo pronto' }).selectOption({ label: 'Goblin das falésias' })
  await init.getByRole('button', { name: 'Pôr no combate' }).click()
  await init.getByRole('textbox', { name: 'Dado dos heróis' }).fill('15')
  await init.getByRole('textbox', { name: 'Dado dos inimigos' }).fill('9')
  await init.getByRole('button', { name: 'Definir turnos' }).click()
  await expect(init.locator('.luta-lado')).toHaveText('Vez dos heróis')
  await abas.getByRole('button', { name: 'Palco' }).click()
  await brisa.getByRole('dialog', { name: 'Sua vez, Brisa' }).getByRole('button', { name: 'Terminei' }).click()
  await expect(init.getByRole('button', { name: 'Brisa agiu' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Todos os heróis agiram' }).click()
  await expect(page.getByRole('region', { name: /^Vez de Goblin das falésias/ })).toBeVisible()
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    await page.waitForTimeout(200)
    await expect.poll(() => audit(page)).toEqual([])
  }
})

test('o jogador cria o próprio personagem pelo convite: vira ficha do grupo e do Mundo, e o celular já é ele', async ({ page, context, baseURL }) => {
  test.setTimeout(90_000)
  await fakeCodex(context)
  await fakeRealtime(context, SERVER)
  await ostria(page, baseURL!)
  await page.locator('.mesa-presence').getByRole('button', { name: 'Convidar jogadores' }).click()
  const convite = page.getByRole('dialog', { name: 'Convidar jogadores' })
  await convite.getByRole('button', { name: 'Criar o link do grupo' }).click()
  const link = await convite.getByRole('textbox', { name: 'Link para os jogadores' }).inputValue()
  await page.keyboard.press('Escape')

  // No celular, a jogadora não está na lista: cria a dela.
  const ana = await context.newPage()
  await ana.setViewportSize({ width: 390, height: 800 })
  await ana.goto(link)
  const who = ana.getByRole('region', { name: 'Qual é o seu personagem?' })
  await who.getByRole('button', { name: 'Criar o meu personagem' }).click()
  const form = ana.getByRole('dialog', { name: 'Criar o meu personagem' })
  // Nome que já está na mesa: avisa e não deixa enviar.
  await form.getByRole('textbox', { name: 'Nome do personagem' }).fill('taren')
  await expect(form.getByRole('alert')).toContainText('Já há um personagem com esse nome')
  await expect(form.getByRole('button', { name: 'Enviar ao mestre' })).toBeDisabled()
  await form.getByRole('textbox', { name: 'Nome do personagem' }).fill('Kaya')
  await form.getByRole('textbox', { name: 'Seu nome' }).fill('Ana')
  await form.getByRole('spinbutton', { name: 'Destreza' }).fill('16')
  await form.getByRole('button', { name: 'Enviar ao mestre' }).click()

  // O mestre fica sabendo, com o atalho para a ficha.
  const toast = page.locator('.toast').filter({ hasText: 'Ana criou Kaya pelo convite.' })
  await expect(toast).toBeVisible({ timeout: 15_000 })
  await toast.getByRole('button', { name: 'Abrir' }).click()
  await expect(page.getByRole('tab', { name: 'Personagens', exact: true })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('region', { name: 'Personagens da mesa' }).locator('[aria-current="true"]')).toContainText('Kaya')

  // No celular, a ficha chega pelo Codex e ele já é a Kaya.
  await expect(ana.getByRole('button', { name: 'Rolar como Kaya' })).toBeVisible({ timeout: 30_000 })
  await expect(ana.getByRole('status').filter({ hasText: 'foi para o mestre' })).toHaveCount(0)

  // Um personagem só: a Kaya também está no Mundo.
  await irPara(page, /^Mundo/)
  await expect(page.locator('.entity-row-name', { hasText: /^Kaya$/ })).toBeVisible()
})
