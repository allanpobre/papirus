import { expect, test, type Locator, type Page } from './fixtures.ts'
import { irPara } from './areas.ts'

/*
 * O caminho de quem nunca mestrou, no celular (390 px), contando os toques:
 * criar a campanha, escolher o sistema, criar 2 personagens, começar a sessão, fazer um combate com
 * 3 inimigos do bestiário, rolar dados e encerrar.
 */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

function counter() {
  let taps = 0
  return {
    tap: async (l: Locator) => {
      taps++
      await l.click()
    },
    /** Escolher numa lista também é um toque. */
    pick: async (l: Locator, label: string | RegExp) => {
      taps++
      await l.selectOption({ label: typeof label === 'string' ? label : (await l.locator('option').allTextContents()).find((t) => label.test(t))! })
    },
    taps: () => taps,
  }
}

/** A tela não pode ficar mais larga que o aparelho (rolagem de lado = algo não coube). */
const semRolagemDeLado = async (page: Page, onde: string) => {
  // A página não rola: quem rola é o palco (`.stage`), e é nele que a sobra aparece.
  const sobra = await page.evaluate(() => Math.max(document.documentElement.scrollWidth - innerWidth, ...[...document.querySelectorAll('.stage')].map((s) => s.scrollWidth - s.clientWidth)))
  expect(sobra, `rolagem de lado em: ${onde}`).toBeLessThanOrEqual(1)
}

test('mestre de primeira viagem no celular: da campanha ao fim da sessão', async ({ page }) => {
  test.setTimeout(90_000)
  const { tap, pick, taps } = counter()
  await page.goto('/')
  await tap(page.getByRole('link', { name: 'Começar a mestrar' }))
  await page.getByRole('textbox', { name: 'Nome da campanha' }).fill('Sombras de Ostria')
  // O sistema se escolhe já na criação.
  await tap(page.getByRole('radio', { name: 'd20 com modificador' }))
  await tap(page.getByRole('button', { name: 'Criar campanha' }))
  await expect(page.getByRole('tablist', { name: 'Partes da Mesa' })).toBeVisible()
  await semRolagemDeLado(page, 'Mesa › Preparar')

  // Dois personagens de jogador. Numa lista só: criar não abre a ficha de cada um.
  await tap(page.getByRole('tab', { name: 'Personagens', exact: true }))
  const mesa = page.getByRole('region', { name: 'Personagens da mesa' })
  for (const [i, [nome, quem]] of [
    ['Kaya', 'Ana'],
    ['Brenn', 'Davi'],
  ].entries()) {
    await mesa.getByRole('textbox', { name: `Personagem ${i + 1}` }).fill(nome)
    await mesa.getByRole('textbox', { name: `Quem joga ${i + 1}` }).fill(quem)
  }
  await semRolagemDeLado(page, 'lista de personagens')
  await tap(mesa.getByRole('button', { name: 'Criar 2 personagens' }))
  // O grupo com rostos; um toque abre a ficha, e a seta volta para ele.
  await tap(mesa.getByRole('button', { name: /Kaya.*Ana/ }))
  await expect(page.getByRole('heading', { name: 'Kaya', level: 2 })).toBeVisible()
  await semRolagemDeLado(page, 'ficha de Kaya')
  await tap(page.getByRole('button', { name: 'Voltar para a lista' }))
  await expect(page.getByRole('list').getByText('Kaya')).toBeVisible()
  await expect(page.getByRole('list').getByText('Brenn')).toBeVisible()

  // A sessão.
  await tap(page.getByRole('tab', { name: 'Preparar' }))
  await tap(page.getByRole('button', { name: 'Começar agora' }))
  await tap(page.getByRole('button', { name: 'Começar a jogar' }))
  await semRolagemDeLado(page, 'sessão em andamento')

  // Combate com 3 inimigos do bestiário.
  const init = page.getByRole('region', { name: 'Iniciativa' })
  await tap(page.getByRole('button', { name: 'Luta!' }))
  await semRolagemDeLado(page, 'começo do combate')
  // O bestiário de uma campanha nova está vazio: o combate oferece trazer os inimigos comuns.
  const pronto = init.getByRole('combobox', { name: 'Inimigo pronto' })
  await pick(pronto, /Trazer inimigos comuns/)
  await expect(pronto.locator('option', { hasText: 'Goblin' })).toBeAttached()
  await expect(pronto.locator('option', { hasText: 'Trazer inimigos comuns' })).toHaveCount(0)
  await expect(pronto).toHaveValue(/.+/)
  await init.getByRole('textbox', { name: 'Quantos' }).fill('3')
  await tap(init.getByRole('button', { name: 'Pôr no combate' }))
  await expect(init.locator('.fight-row')).toHaveCount(3 + 2)
  // Um toque rola por todo mundo que falta.
  await tap(init.getByRole('button', { name: 'Rolar pelos 2 que faltam' }))
  await tap(init.getByRole('button', { name: 'Definir turnos' }))
  await expect(init.getByText('Rodada 1')).toBeVisible()
  await semRolagemDeLado(page, 'combate em andamento')
  // A fila vem para o alto, e o alto da sessão e os botões de baixo não saem do lugar.
  await expect(page.locator('.sm-name')).toBeInViewport()
  expect((await page.locator('.sm-bar').boundingBox())!.y, 'o alto da sessão subiu').toBeGreaterThanOrEqual(0)
  await expect(init.locator('.fight-row.current, .turn-panel').first()).toBeInViewport()

  // A ordem sai dos dados: toca em "Próxima vez" até chegar a vez de um goblin, com o ataque já pronto.
  const vez = page.getByRole('region', { name: /^Vez de Goblin/ })
  for (let i = 0; i < 6 && !(await vez.count()); i++) await tap(init.getByRole('button', { name: /Próxima vez/ }))
  await expect(vez).toBeVisible()
  const atacante = (await vez.getAttribute('aria-label'))!.replace('Vez de ', '')
  // Em quem? O alvo já está na tela: outro goblin (a Defesa dele já vem do bestiário). O golpe sai direto nele.
  await tap(vez.getByRole('radio', { name: /^Goblin \d/ }).filter({ hasNotText: atacante }).first())
  await tap(vez.getByRole('button', { name: /^Atacar com Cimitarra .* contra Goblin/ }))
  // Dados na mesa: o mestre digita o que saiu no dado de verdade (ou toca em "Rolar no app").
  const dado = page.getByRole('dialog', { name: 'Quanto saiu no dado?' })
  await dado.getByRole('spinbutton').fill('15')
  await tap(dado.getByRole('button', { name: 'Registrar' }))
  // O resultado fica numa faixa embaixo, com o dano a um toque.
  const faixa = page.getByRole('complementary', { name: 'Últimas rolagens' })
  await expect(faixa).toContainText('Acerta')
  await tap(faixa.getByRole('button', { name: /^Rolar dano/ }))
  const dano = page.getByRole('dialog', { name: 'Quanto saiu no dado?' })
  await dano.getByRole('spinbutton').fill('4')
  await tap(dano.getByRole('button', { name: 'Registrar' }))
  await semRolagemDeLado(page, 'depois do dano')
  // Falta tirar da vida: tocar fora encolhe o dado para a faixa, com o botão ainda à mão, e o jogo segue por baixo.
  await expect(faixa.getByRole('button', { name: /^Tirar \d+ PV/ })).toBeVisible()
  await faixa.click({ position: { x: 30, y: 60 } })
  await expect(page.locator('.dice-tray.is-caiu')).toHaveCount(0)
  await tap(faixa.getByRole('button', { name: /^Tirar \d+ PV/ }))

  // Tirado o dano, a faixa espera mais que os 5 s do dado: o Desfazer ainda está lá.
  await page.waitForTimeout(6000)
  await expect(faixa.getByRole('button', { name: /^Desfazer o dano/ })).toBeVisible()

  // Fim do combate e da sessão.
  await tap(init.getByRole('button', { name: 'Encerrar combate' }))
  await tap(page.getByRole('button', { name: 'Mais da sessão' }))
  await tap(page.getByRole('button', { name: 'Encerrar sessão', exact: true }))
  await tap(page.getByRole('group', { name: 'Encerrar a sessão?' }).getByRole('button', { name: 'Encerrar' }))
  const fim = page.getByRole('dialog', { name: 'Fim da sessão' })
  await expect(fim.getByRole('heading', { name: 'O que aconteceu?' })).toBeVisible()
  await semRolagemDeLado(page, 'fim da sessão')
  // Do "Começar a mestrar" até o fim da sessão, num celular: tudo em poucos toques.
  expect(taps(), 'toques da campanha ao fim da sessão').toBeLessThanOrEqual(30)
})

test('a barra da sessão cabe em 360 px, sem botão cortado', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/')
  await page.getByRole('link', { name: 'Começar a mestrar' }).click()
  await page.getByRole('textbox', { name: 'Nome da campanha' }).fill('Sombras')
  await page.getByRole('button', { name: 'Criar campanha' }).click()
  await page.getByRole('button', { name: 'Começar agora' }).click()
  await page.getByRole('button', { name: 'Começar a jogar' }).click()
  const barra = page.locator('.sm-acts')
  await expect(barra).toBeVisible()
  for (const botao of await barra.locator('> *').all()) {
    const caixa = (await botao.boundingBox())!
    expect(caixa.x + caixa.width, 'botão da barra da sessão passa da borda').toBeLessThanOrEqual(360)
  }
  // O menu "Mais da sessão" (dados, tema, …) está à mão.
  await page.getByRole('button', { name: 'Mais da sessão' }).click()
  await expect(page.locator('.sm-more')).toBeVisible()
})

test('o bestiário vazio oferece inimigos comuns, e eles entram no combate numerados', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Começar a mestrar' }).click()
  await page.getByRole('textbox', { name: 'Nome da campanha' }).fill('Sombras')
  await page.getByRole('button', { name: 'Criar campanha' }).click()
  await page.getByRole('button', { name: 'Começar agora' }).click()
  await page.getByRole('button', { name: 'Começar a jogar' }).click()
  const init = page.getByRole('region', { name: 'Iniciativa' })
  await page.getByRole('button', { name: 'Luta!' }).click()
  const pronto = init.getByRole('combobox', { name: 'Inimigo pronto' })
  await pronto.selectOption({ label: '+ Trazer inimigos comuns (Goblin, Lobo…)' })
  for (const nome of ['Goblin', 'Lobo', 'Esqueleto', 'Bandido', 'Ogro']) await expect(pronto.locator('option', { hasText: nome })).toBeAttached()
  await pronto.selectOption({ label: 'Lobo' })
  await init.getByRole('textbox', { name: 'Quantos' }).fill('2')
  await init.getByRole('button', { name: 'Pôr no combate' }).click()
  await expect(init.locator('.fight-row', { hasText: /^Lobo [12]/ }).or(init.locator('.fight-row', { hasText: 'Lobo' }))).toHaveCount(2)
})

test('Personagens abre no grupo: rostos, os do mestre recolhidos, vários de uma vez por uma lista colada, sem repetir', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await expect(page.getByRole('button', { name: 'Continuar escrevendo' })).toBeVisible()
  await irPara(page, 'Mesa')
  await page.getByRole('tab', { name: 'Personagens', exact: true }).click()
  const mesa = page.getByRole('region', { name: 'Personagens da mesa' })
  await expect(page.getByRole('region', { name: 'Ficha de jogo' })).toHaveCount(0)
  await expect(mesa.locator('.grp-row').first()).toContainText('PV')

  await mesa.getByRole('button', { name: 'Pôr personagens' }).click()
  const janela = page.getByRole('dialog', { name: 'Pôr personagens' })
  // Colar uma lista enche as linhas; quem já está na mesa não entra de novo.
  await janela.getByRole('textbox', { name: 'Personagem 1' }).evaluate((el) => {
    const data = new DataTransfer()
    data.setData('text', 'Kaya, Ana\nLume (Carla)\nBrisa')
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
  })
  await expect(janela.getByRole('textbox', { name: 'Quem joga 2' })).toHaveValue('Carla')
  await expect(janela.getByRole('textbox', { name: 'Personagem 4' })).toHaveValue('')
  // Girar o celular no meio não apaga o que já foi escrito.
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(janela.getByRole('textbox', { name: 'Personagem 2' })).toHaveValue('Lume')
  await page.setViewportSize({ width: 390, height: 844 })
  await janela.getByRole('button', { name: 'Criar 3 personagens' }).click()
  await expect(janela).toHaveCount(0)
  await expect(page.getByText(/2 personagens entraram na mesa\. Brisa já estava na mesa\./).first()).toBeVisible()
  await expect(mesa.getByRole('button', { name: /^Brisa/ })).toHaveCount(1)
  await expect(mesa.getByRole('button', { name: /Lume.*Carla/ })).toBeVisible()
  await semRolagemDeLado(page, 'grupo')

  // Enter anda de campo, sem criar pela metade; um do mestre vai para a parte dele.
  await mesa.getByRole('button', { name: 'Pôr personagens' }).click()
  await janela.getByRole('radio', { name: 'NPC do mestre' }).click()
  await janela.getByRole('textbox', { name: 'Personagem 1' }).fill('Corvo Velho')
  await page.keyboard.press('Enter')
  await expect(janela.getByRole('textbox', { name: 'Personagem 2' })).toBeFocused()
  await janela.getByRole('button', { name: 'Criar personagem' }).click()
  const doMestre = mesa.getByText(/^Do mestre: /)
  await expect(doMestre).toBeVisible()
  await doMestre.click()
  await mesa.getByRole('button', { name: /Corvo Velho/ }).click()
  await expect(page.getByRole('region', { name: 'Ficha de jogo' })).toContainText('Corvo Velho')
})

test('Dados no celular: um toque rola, o que saiu no dado de verdade aparece em grande e “Outro” escreve a rolagem', async ({ page }) => {
  await page.goto('/app/?exemplo')
  await irPara(page, /^Mesa/)
  await page.getByRole('tab', { name: 'Dados', exact: true }).click()
  await page.getByRole('button', { name: 'd20', exact: true }).click()
  const quanto = page.getByRole('dialog', { name: 'Quanto saiu no dado?' })
  await quanto.getByRole('spinbutton').fill('18')
  await quanto.getByRole('button', { name: 'Registrar' }).click()
  await expect(page.locator('.dice-total')).toHaveText('18')
  await expect(page.getByRole('complementary', { name: 'Últimas rolagens' })).toHaveCount(0)
  await page.getByRole('radio', { name: 'Do app' }).click()
  await page.getByRole('button', { name: 'Outro' }).click()
  await page.getByRole('textbox', { name: 'Rolagem' }).fill('2d6+100')
  await page.getByRole('button', { name: 'Rolar', exact: true }).first().click()
  await expect(page.locator('.dice-total')).toHaveText(/^1(0[2-9]|1[0-2])$/)
  // Com a sessão aberta por cima, a bandeja volta a mostrar o que se rola nela.
  await page.getByRole('tab', { name: 'Início' }).click()
  await page.getByRole('button', { name: 'Começar agora' }).click()
  await page.getByRole('button', { name: 'Começar a jogar' }).click()
  await page.evaluate(() => dispatchEvent(new CustomEvent('papirus:mesa-aba', { detail: 'dados' })))
  await page.getByRole('button', { name: 'Rolar 1d20' }).click()
  await expect(page.getByRole('complementary', { name: 'Últimas rolagens' })).toBeVisible()
  await page.getByRole('button', { name: 'Mais da sessão' }).click()
  await page.getByRole('button', { name: 'Sair do modo sessão' }).click()
  // A tela segue o escuro do tema da pessoa e devolve o claro ao sair.
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await irPara(page, /^Mundo/)
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'dark')
})
