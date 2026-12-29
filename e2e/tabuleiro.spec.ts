import AxeBuilder from '@axe-core/playwright'
import { irPara, gaveta } from './areas.ts'
import { fakeRealtime } from './fakeRealtime.ts'
import { expect, test, type Page } from './fixtures.ts'
import { fakeCodex, ostria, SERVER } from './mesaServidor.ts'

const celular = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }

const problemas = async (page: Page) =>
  (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)

/** Onde está uma peça: a coluna e a linha, contadas do canto. */
const lugar = (page: Page, nome: string) =>
  page
    .getByRole('group', { name: 'Tabuleiro da luta' })
    .getByRole('button', { name: new RegExp(`^${nome}(,|$)`) })
    .evaluate((el) => {
      const q = parseFloat(getComputedStyle(el.closest('.tabu')!).getPropertyValue('--q'))
      const [, x, y] = (el as HTMLElement).style.transform.match(/translate\(([\d.]+)px, ([\d.]+)px\)/)!
      return [Math.round(Number(x) / q) + 1, Math.round(Number(y) / q) + 1]
    })

test.describe('no celular do mestre', () => {
  test.use(celular)

  test('os inimigos da cena já entram, a grade mostra até onde se anda, e o golpe avisa quem está longe', async ({ page }) => {
    await page.goto('/app/?exemplo=ostria')
    await expect(page.getByRole('button', { name: 'Continuar escrevendo' })).toBeVisible()
    await irPara(page, /^Mesa/)
    await page.getByRole('button', { name: 'Começar agora' }).click()
    await page.getByRole('button', { name: 'Começar a jogar' }).click()

    // No roteiro, a cena ganha os seus inimigos.
    await page.getByRole('button', { name: /Abrir o roteiro/ }).click()
    const roteiro = page.getByRole('dialog', { name: 'Roteiro' })
    await roteiro.getByRole('textbox', { name: 'Nova cena' }).fill('Lobos na neve')
    await roteiro.getByRole('button', { name: 'Cena', exact: true }).click()
    await roteiro.getByRole('button', { name: 'A luta de Lobos na neve' }).click()
    const quem = page.getByRole('dialog', { name: 'A luta de “Lobos na neve”' })
    await quem.getByRole('button', { name: 'Trazer inimigos comuns' }).click()
    await quem.getByRole('button', { name: 'Mais Lobo' }).click()
    await quem.getByRole('button', { name: 'Mais Lobo' }).click()
    // E o seu tabuleiro, montado no preparo: com uma parte que os jogadores não veem.
    await quem.getByRole('button', { name: 'Montar um para esta cena' }).click()
    const montar = page.getByRole('dialog', { name: 'Tabuleiro “Lobos na neve”' })
    await montar.getByRole('tab', { name: 'Esconder' }).click()
    await montar.getByRole('button', { name: /^Coluna 1, linha 1:/ }).click()
    await expect(montar.getByRole('button', { name: /^Coluna 1, linha 1: livre, escondido$/ })).toBeVisible()
    expect(await problemas(page)).toEqual([])
    await page.keyboard.press('Escape')
    await expect(quem.getByRole('combobox', { name: 'Tabuleiro desta cena' }).locator('option:checked')).toHaveText('Lobos na neve')
    await page.keyboard.press('Escape')
    await expect(roteiro.getByRole('button', { name: '2 Lobo', exact: true })).toBeVisible()
    await roteiro.getByRole('button', { name: 'Começar a cena: Lobos na neve' }).click()

    await page.getByRole('button', { name: 'Luta!' }).click()
    const init = page.getByRole('region', { name: 'Iniciativa' })
    await expect(init.locator('.fight-row', { hasText: 'Lobo' })).toHaveCount(2)
    // A primeira luta pergunta como a mesa quer ver; a resposta fica.
    await init.getByRole('group', { name: 'Rostos ou grade?' }).getByRole('button', { name: /^Grade/ }).click()
    await expect(init.getByRole('group', { name: 'Rostos ou grade?' })).toHaveCount(0)
    for (const [nome, valor] of [
      ['Brisa', '30'],
      ['Taren', '29'],
      ['Ilmar', '28'],
    ]) {
      await init.getByRole('textbox', { name: `Iniciativa de ${nome}` }).fill(valor)
      await init.getByRole('textbox', { name: `Iniciativa de ${nome}` }).press('Enter')
    }
    await init.getByRole('button', { name: 'Definir turnos' }).click()

    // O chão é o da cena, e todos já têm lugar.
    const tab = page.getByRole('group', { name: 'Tabuleiro da luta' })
    await expect(tab).toHaveClass(/tabu-neve/)
    await expect(tab.locator('.tabu-peca')).toHaveCount(5)
    expect(await problemas(page)).toEqual([])

    const vez = page.getByRole('region', { name: 'Vez de Brisa' })
    // Mostrar o que estava escondido, sem abrir o montador.
    await expect(tab.locator('.tabu-escuro')).toHaveCount(1)
    await vez.getByRole('button', { name: 'Mostrar' }).click()
    await tab.getByRole('button', { name: /^Coluna 1, linha 1:/ }).click()
    await expect(tab.locator('.tabu-escuro')).toHaveCount(0)
    await expect(vez.getByRole('button', { name: 'Mostrar' })).toHaveCount(0)
    await expect(vez.getByRole('button', { name: /^Atacar com Rapieira .*está longe/ })).toBeVisible()
    await expect(vez.getByRole('button', { name: /^Atacar com Arco curto/ })).not.toHaveAccessibleName(/longe/)
    // Anda, e pode voltar.
    const [x, y] = await lugar(page, 'Brisa')
    await tab.getByRole('button', { name: new RegExp(`^Andar para a coluna ${x}, linha ${y - 2}:`) }).click()
    await expect(vez.getByRole('status')).toContainText('Ainda pode andar 6 m')
    await vez.getByRole('button', { name: 'Voltar' }).click()
    expect(await lugar(page, 'Brisa')).toEqual([x, y])
    // Tocar num inimigo mira nele e diz a distância; o golpe já sai nele, sem perguntar em quem.
    await tab.getByRole('button', { name: /^Lobo 2/ }).click()
    await expect(vez.getByRole('status')).toContainText('Lobo 2 está a')
    await vez.getByRole('button', { name: /^Atacar com Arco curto .* contra Lobo 2/ }).click()
    await page.getByRole('dialog', { name: 'Quanto saiu no dado?' }).getByRole('spinbutton').fill('2')
    await page.getByRole('button', { name: 'Registrar' }).click()
    await expect(page.getByRole('complementary', { name: 'Últimas rolagens' })).toContainText('contra Lobo 2')

    // Recarregar não perde nada; a peça que andou continua onde ficou.
    await page.getByRole('button', { name: 'Dispensar' }).or(page.locator('.tray-close')).first().click()
    await tab.getByRole('button', { name: new RegExp(`^Andar para a coluna ${x}, linha ${y - 1}:`) }).click()
    await expect(page.getByText('Salvo').first()).toBeVisible()
    await page.reload()
    await expect(tab).toBeVisible()
    expect(await lugar(page, 'Brisa')).toEqual([x, y - 1])
  })

  test('montar com o dedo: obstáculo arrastado, tamanho, cor da peça e regras', async ({ page }) => {
    await page.goto('/app/?exemplo=ostria')
    await expect(page.getByRole('button', { name: 'Continuar escrevendo' })).toBeVisible()
    await irPara(page, /^Mesa/)
    await page.getByRole('button', { name: 'Começar agora' }).click()
    await page.getByRole('button', { name: 'Começar a jogar' }).click()
    await page.getByRole('button', { name: 'Luta!' }).click()
    await page.getByRole('button', { name: /^Grade/ }).click()
    await page.getByRole('button', { name: 'Montar o tabuleiro' }).click()
    const janela = page.getByRole('dialog', { name: 'Montar o tabuleiro' })
    const tab = janela.getByRole('group', { name: 'Tabuleiro para montar' })
    await janela.getByRole('radio', { name: 'Parede' }).click()
    const quadro = (c: number, l: number) => tab.getByRole('button', { name: new RegExp(`^Coluna ${c}, linha ${l}:`) })
    // Arrastar pinta uma fila inteira.
    // (A janela ainda subia quando o Playwright tocou na paleta: ele rola, e o tabuleiro pode ter saído da vista.)
    await quadro(2, 2).scrollIntoViewIfNeeded()
    const de = (await quadro(2, 2).boundingBox())!
    const ate = (await quadro(5, 2).boundingBox())!
    await page.mouse.move(de.x + 10, de.y + 10)
    await page.mouse.down()
    await page.mouse.move(ate.x + 10, ate.y + 10, { steps: 8 })
    await page.mouse.up()
    for (const c of [2, 3, 4, 5]) await expect(quadro(c, 2)).toHaveAccessibleName(/Parede$/)
    await janela.getByRole('radio', { name: 'Tirar' }).click()
    await quadro(3, 2).click()
    await expect(quadro(3, 2)).toHaveAccessibleName(/livre$/)
    // Mover uma peça para qualquer lugar.
    await janela.getByRole('radio', { name: 'Mover peça' }).click()
    await tab.getByRole('button', { name: /: Brisa$/ }).click()
    await quadro(1, 1).click()
    await expect(quadro(1, 1)).toHaveAccessibleName(/Brisa$/)
    // Ou arrastar: ela vai até onde o dedo solta, e não para no caminho.
    const pega = (await quadro(1, 1).boundingBox())!
    const solta = (await quadro(6, 1).boundingBox())!
    await page.mouse.move(pega.x + 10, pega.y + 10)
    await page.mouse.down()
    await page.mouse.move(solta.x + 10, solta.y + 10, { steps: 10 })
    await page.mouse.up()
    await expect(quadro(6, 1)).toHaveAccessibleName(/Brisa$/)
    expect(await problemas(page)).toEqual([])

    await janela.getByRole('tab', { name: 'Chão' }).click()
    await janela.getByRole('radio', { name: 'Água' }).click()
    await janela.getByRole('button', { name: 'Mais: Quadrados de largura' }).click()
    await expect(tab).toHaveClass(/tabu-agua/)
    await janela.getByRole('tab', { name: 'Peças' }).click()
    await janela.getByRole('radiogroup', { name: 'Cor de Brisa' }).getByRole('radio', { name: 'Roxo' }).click()
    await janela.getByRole('combobox', { name: 'Tamanho de Brisa' }).selectOption('2')
    await janela.getByRole('textbox', { name: 'Quanto vale cada quadrado' }).fill('2,5')
    await janela.getByRole('checkbox', { name: /Sem limite/ }).check()
    expect(await problemas(page)).toEqual([])

    // Uma peça de 2 × 2 anda um quadrado só, para dentro de onde ela já está.
    await page.keyboard.press('Escape')
    const init = page.getByRole('region', { name: 'Iniciativa' })
    for (const [nome, valor] of [
      ['Brisa', '30'],
      ['Taren', '2'],
      ['Ilmar', '1'],
    ]) {
      await init.getByRole('textbox', { name: `Iniciativa de ${nome}` }).fill(valor)
      await init.getByRole('textbox', { name: `Iniciativa de ${nome}` }).press('Enter')
    }
    await init.getByRole('button', { name: 'Definir turnos' }).click()
    const luta = page.getByRole('group', { name: 'Tabuleiro da luta' })
    const [c, l] = await lugar(page, 'Brisa')
    await luta.getByRole('button', { name: new RegExp(`^Andar para a coluna ${c}, linha ${l + 1}$`) }).click()
    expect(await lugar(page, 'Brisa')).toEqual([c, l + 1])
    // Sem inimigo na luta, o golpe sai sem alvo; nos rostos, dá para escolher um colega e voltar atrás.
    await page.getByRole('radio', { name: 'Rostos' }).click()
    const alvos = page.getByRole('radiogroup', { name: 'Em quem' })
    await alvos.getByRole('radio', { name: /^Taren/ }).click()
    await expect(page.getByRole('button', { name: /^Atacar com Rapieira .* contra Taren/ })).toBeVisible()
    await alvos.getByRole('radio', { name: 'Sem alvo' }).click()
    await page.getByRole('button', { name: /^Atacar com Rapieira/ }).click()
    await expect(page.getByRole('dialog', { name: 'Quanto saiu no dado?' })).toBeVisible()
  })
})

test('na vez dele, o jogador anda com a própria peça pelo celular, e o mestre vê', async ({ page, context, baseURL }) => {
  test.setTimeout(75_000)
  await fakeCodex(context)
  await fakeRealtime(context, SERVER)
  await ostria(page, baseURL!)
  await page.getByRole('button', { name: 'Começar agora' }).click()
  await page.getByRole('button', { name: 'Começar a jogar' }).click()
  const init = page.getByRole('region', { name: 'Iniciativa' })
  await (await gaveta(page, 'Iniciativa')).getByRole('radio', { name: 'Pipoca' }).click()
  await page.getByRole('button', { name: 'Luta!' }).click()
  await init.getByRole('button', { name: /^Grade/ }).click()
  await init.getByRole('textbox', { name: 'Nome' }).fill('Goblin')
  await init.getByRole('button', { name: 'Adicionar', exact: true }).click()
  await init.getByRole('combobox', { name: 'Quem começa?' }).selectOption({ label: 'Taren' })
  await init.getByRole('button', { name: 'Definir turnos' }).click()
  await expect(page.getByRole('group', { name: 'Tabuleiro da luta' })).toBeVisible()

  await page.locator('.sm-bar').getByRole('button', { name: 'Convidar jogadores' }).click()
  await page.getByRole('dialog', { name: 'Convidar jogadores' }).getByRole('button', { name: 'Criar o link do grupo' }).click()
  const link = await page.getByRole('textbox', { name: 'Link para os jogadores' }).inputValue()
  await page.keyboard.press('Escape')

  const taren = await context.newPage()
  await taren.setViewportSize(celular.viewport)
  await taren.goto(link)
  await taren.getByRole('region', { name: 'Qual é o seu personagem?' }).getByRole('button', { name: 'Taren' }).click()
  // Na grade, nada cobre a tela: a vez se joga no próprio tabuleiro.
  const tab = taren.getByRole('group', { name: 'Tabuleiro da luta' })
  await expect(tab).toBeVisible()
  await expect(taren.getByRole('dialog', { name: 'Sua vez, Taren' })).toHaveCount(0)
  await expect(taren.locator('.player-live')).toHaveText(/ao vivo/)
  const [x, y] = await lugar(taren, 'Taren')
  await tab.getByRole('button', { name: new RegExp(`^Andar para a coluna ${x}, linha ${y - 2}:`) }).click()
  await expect.poll(() => lugar(page, 'Taren')).toEqual([x, y - 2])
  // O mestre confirma, e o celular volta a mostrar até onde ainda dá.
  await expect(taren.locator('.luta-dica')).toContainText('ainda pode andar 6 m')
  await tab.getByRole('button', { name: /^Goblin/ }).click()
  await expect(taren.locator('.luta-dica')).toContainText('Goblin está a')
  expect(await problemas(taren)).toEqual([])
  // O mestre esconde o mapa: o Goblin some do celular, e no lugar do nome fica "Alguém escondido".
  await init.getByRole('button', { name: 'Montar o tabuleiro' }).click()
  const janela = page.getByRole('dialog', { name: 'Montar o tabuleiro' })
  await janela.getByRole('tab', { name: 'Esconder' }).click()
  await janela.getByRole('button', { name: 'Esconder tudo' }).click()
  await expect(tab.getByRole('button', { name: /^Goblin/ })).toHaveCount(0)
  await expect(taren.locator('.turn-queue')).not.toContainText('Goblin')
  await expect(taren.locator('.turn-queue')).toContainText('Alguém escondido')
  await janela.getByRole('button', { name: 'Mostrar tudo' }).click()
  // Guardar para usar de novo.
  await janela.getByRole('tab', { name: 'Chão' }).click()
  await janela.getByText('Guardar para usar de novo').click()
  await janela.getByRole('textbox', { name: 'Nome do tabuleiro' }).fill('Pátio da Torre')
  await janela.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(janela.getByRole('list', { name: 'Tabuleiros guardados' })).toContainText('Pátio da Torre')
  await page.keyboard.press('Escape')
  await expect(tab.getByRole('button', { name: /^Goblin/ })).toBeVisible()
  // Terminou: a vez passa, e a peça dele não anda mais.
  const vez = taren.getByRole('region', { name: 'Sua vez, Taren' })
  // Atacar e "Terminei" ficam no pé da tela, inteiros, sem rolar, e seguem nas outras abas.
  for (const width of [360, 390]) {
    await taren.setViewportSize({ width, height: 740 })
    await taren.evaluate(() => scrollTo(0, 0))
    await expect(vez.getByRole('button', { name: /Espada longa/ })).toBeInViewport({ ratio: 1 })
    await expect(vez.getByRole('button', { name: 'Terminei' })).toBeInViewport({ ratio: 1 })
  }
  await expect(taren.getByRole('button', { name: 'Rolar como Taren' })).toHaveCount(0)
  await taren.getByRole('navigation', { name: 'Partes da mesa' }).getByRole('button', { name: 'Eu' }).click()
  await expect(vez.getByRole('button', { name: 'Terminei' })).toBeInViewport({ ratio: 1 })
  await taren.getByRole('navigation', { name: 'Partes da mesa' }).getByRole('button', { name: 'Palco' }).click()
  await vez.getByRole('button', { name: 'Terminei' }).click()
  await vez.getByRole('group', { name: 'Terminei: quem vem agora?' }).getByRole('button', { name: 'Goblin' }).click()
  await expect(page.getByRole('region', { name: 'Vez de Goblin' })).toBeVisible()
  await expect(taren.locator('.luta-dica')).toContainText('Vez de Goblin')
  await expect(tab.locator('.tabu-pode')).toHaveCount(0)
  await expect(vez).toHaveCount(0)
  await expect(taren.getByRole('button', { name: 'Rolar como Taren' })).toBeVisible()
})
