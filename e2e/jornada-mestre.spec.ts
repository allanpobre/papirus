import { expect, test, type Locator } from '@playwright/test'
import { inicioDoMundo, botaoSecao, irPara } from './areas.ts'

/*
 * Jornada de quem mestra, no celular: cria a campanha, faz o mundo com a Semente, escolhe um sistema e cria 3
 * fichas de jogo, rola boatos no mundo, marca uma viagem no mapa, joga uma sessão, encerra e põe o ano no mundo.
 * Conta os toques por etapa (auditoria 16). O celular do jogador ao vivo tem a sua própria spec (jogador-celular).
 */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

function counter() {
  let taps = 0
  const marks: Record<string, number> = {}
  return {
    tap: async (l: Locator) => {
      taps++
      await l.click()
    },
    mark: (etapa: string) => {
      marks[etapa] = taps
    },
    marks: () => marks,
  }
}


test('o mestre vai da campanha ao fim da primeira sessão', async ({ page }) => {
  test.setTimeout(90_000)
  const { tap, mark, marks } = counter()

  // 1. Cria a campanha.
  await page.goto('/')
  await tap(page.getByRole('link', { name: 'Começar a mestrar' }))
  await page.getByRole('textbox', { name: 'Nome da campanha' }).fill('Brumas de Ostria')
  await tap(page.getByRole('button', { name: 'Criar campanha' }))
  await expect(page.getByRole('tablist', { name: 'Partes da Mesa' })).toBeVisible()
  mark('1 campanha')

  // 2. Faz o mundo com a Semente (pelo Início).
  await tap(botaoSecao(page))
  await tap(page.getByRole('group', { name: 'Seções e menu' }).getByRole('button', { name: /^Início/ }))
  await tap(page.getByRole('button', { name: /^Plantar a semente/ }))
  const seed = page.getByRole('dialog', { name: 'Semente do mundo' })
  await tap(seed.getByRole('radio', { name: 'Um império' }))
  await seed.getByRole('textbox', { name: 'Nome da ameaça (opcional)' }).fill('A Névoa')
  await tap(seed.getByRole('button', { name: 'Plantar a semente' }))
  // Plantada a semente, o convite sai do Início.
  await expect(seed).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Plantar a semente/ })).toHaveCount(0)
  mark('2 semente')

  // 3. Escolhe um sistema e cria 3 fichas de jogo.
  await irPara(page, 'Mesa')
  await tap(page.getByRole('tab', { name: 'Preparar' }))
  // Sem escolher na criação, a campanha nasce no Narrativo; aqui se troca por um d20 com modificador novo (1 toque na lista).
  await page.getByRole('combobox', { name: 'Sistema do grupo' }).selectOption({ label: '+ Novo: d20 com modificador' })
  await expect(page.getByRole('combobox', { name: 'Sistema do grupo' })).toContainText('d20 com modificador')
  await tap(page.getByRole('tab', { name: 'Personagens', exact: true }))
  const mesa = page.getByRole('region', { name: 'Personagens da mesa' })
  for (const [i, [personagem, jogador]] of [['Kaya', 'Ana'], ['Brenn', 'Bruno'], ['Lume', 'Carla']].entries()) {
    await mesa.getByRole('textbox', { name: `Personagem ${i + 1}` }).fill(personagem)
    await mesa.getByRole('textbox', { name: `Quem joga ${i + 1}` }).fill(jogador)
  }
  await tap(mesa.getByRole('button', { name: 'Criar 3 personagens' }))
  await expect(mesa.getByRole('button', { name: /Lume.*Carla/ })).toBeVisible()
  mark('3 sistema e fichas de jogo')

  // 4. Rola um boato do mundo e o vira pista.
  await inicioDoMundo(page)
  await tap(page.getByRole('button', { name: 'Rolar no mundo' }))
  const rolar = page.getByRole('dialog', { name: 'Rolar no mundo' })
  await tap(rolar.getByRole('radio', { name: /^Bo/ }))
  await tap(rolar.getByRole('button', { name: /^Rolar:/ }))
  await expect(rolar.getByRole('button', { name: 'Virar ponta solta' })).toBeVisible()
  await tap(rolar.getByRole('button', { name: 'Virar ponta solta' }))
  await page.keyboard.press('Escape')
  mark('4 boato rolado')

  // 5. Marca uma viagem no mapa: dois lugares e uma rota entre eles, com os dias de viagem.
  await tap(page.locator('[data-tour="partes"]').getByRole('button', { name: 'Mapas' }))
  await tap(page.getByRole('button', { name: 'Gerar', exact: true }))
  const mapa = page.locator('.atlas-image').first()
  const box = (await mapa.boundingBox())!
  for (const [nome, fx] of [['Porto Azul', 0.3], ['Monte Sol', 0.7]] as const) {
    await tap(page.getByRole('button', { name: 'Marcar lugar' }))
    await page.touchscreen.tap(box.x + box.width * fx, box.y + box.height * 0.5)
    await page.getByPlaceholder('Lugar…').fill(nome)
    await page.getByPlaceholder('Lugar…').press('Enter')
    await expect(page.locator('.pin')).toHaveCount(fx < 0.5 ? 1 : 2)
  }
  await tap(page.getByRole('button', { name: 'Rota', exact: true }))
  const pins = page.locator('.pin')
  for (const i of [0, 1]) {
    const b = (await pins.nth(i).boundingBox())!
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2)
  }
  await expect(page.getByText(/dias a pé/)).toBeVisible()
  mark('5 viagem no mapa')

  // 6. Joga a sessão 1 (o celular do jogador ao vivo é testado em jogador-celular.spec).
  await irPara(page, 'Mesa')
  await tap(page.getByRole('tab', { name: 'Preparar' }))
  await tap(page.getByRole('button', { name: 'Começar agora' }))
  await tap(page.getByRole('button', { name: 'Começar a jogar' }))
  await expect(page.locator('.session-mode-view')).toBeVisible()
  mark('6 sessão aberta')

  // 7. Encerra e põe o ano no mundo.
  await tap(page.getByRole('button', { name: 'Mais da sessão' }))
  await tap(page.getByRole('button', { name: 'Encerrar sessão', exact: true }))
  await tap(page.getByRole('group', { name: 'Encerrar a sessão?' }).getByRole('button', { name: 'Encerrar' }))
  const fim = page.getByRole('dialog', { name: 'Fim da sessão' })
  await fim.getByRole('textbox', { name: /O que aconteceu|Resumo da sessão/ }).fill('Kaya, Brenn e Lume chegaram a Porto Azul.')
  await fim.getByRole('spinbutton', { name: /Ano no mundo/ }).or(fim.getByLabel('Ano no mundo')).first().fill('359')
  await tap(fim.getByRole('button', { name: 'Fechar' }))
  mark('7 sessão encerrada')

  expect(marks()['7 sessão encerrada'], 'toques da jornada inteira').toBeLessThanOrEqual(60)
  console.log('TOQUES ACUMULADOS POR ETAPA', JSON.stringify(marks()))
})


test('convite sem servidor: diz o que falta e não fala de quem está conectado', async ({ page }) => {
  await page.goto('/app/?exemplo')
  await irPara(page, /^Mesa/)
  await page.getByRole('button', { name: 'Convidar jogadores' }).first().click()
  const convite = page.getByRole('dialog', { name: 'Convidar jogadores' })
  await expect(convite.getByRole('button', { name: 'Configurar o servidor' })).toBeVisible()
  await expect(convite.getByText('Conectados agora')).toHaveCount(0)
})
