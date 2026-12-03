import { expect, test } from './fixtures.ts'
import { abrirCriar, irPara } from './areas.ts'

test('tabelas de sorteio no Mundo: criar, encadear uma na outra e rolar', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await expect(page.getByRole('navigation', { name: 'Áreas' })).toBeVisible()
  await irPara(page, 'Mundo', { exact: true })
  await page.locator('[data-tour="partes"]').getByRole('button', { name: 'Fichas' }).click()
  const criar = await abrirCriar(page)
  await criar.getByRole('group', { name: 'Também dá para criar' }).getByRole('button', { name: 'Tabela' }).click()
  const janela = page.getByRole('dialog', { name: 'Tabelas de sorteio' })

  // Uma tabela de tavernas e outra de rumores que chama a primeira.
  for (const [nome, linhas] of [
    ['Taverna', 'O Javali Bêbado'],
    ['Rumores', 'Dizem que o rei bebe n{Taverna}.'],
  ] as const) {
    await janela.getByRole('textbox', { name: 'Nome da tabela' }).first().fill(nome)
    await janela.getByRole('button', { name: 'Tabela', exact: true }).click()
    await janela.getByRole('textbox', { name: new RegExp(`Opções de ${nome}`) }).fill(linhas)
  }
  await janela.locator('.table-card').last().getByRole('button', { name: /Rolar/ }).click()
  await expect(janela.locator('.table-result')).toHaveText('Dizem que o rei bebe nO Javali Bêbado.')
})
