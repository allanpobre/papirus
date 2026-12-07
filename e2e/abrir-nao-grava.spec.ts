import { expect, test, type Page } from './fixtures.ts'
import { irPara } from './areas.ts'

// Entrar num universo, abrir uma cena e sair, sem mexer em nada, não pode mudar o que está guardado.
// Antes o editor avisava "mudou" só por ficar editável, e isso gravava uma versão "Guardada sozinha" e a data da cena:
// com dois aparelhos, cada um gravava diferente e a junção achava que os dois tinham mexido na mesma cena.
const guardado = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<Record<string, { updatedAt: string; cenas: { id: string; updatedAt: string; versoes: number; texto: string }[] }>>((resolve) => {
        const abrir = indexedDB.open('papirus')
        abrir.onsuccess = () => {
          const cursor = abrir.result.transaction('kv', 'readonly').objectStore('kv').openCursor()
          const saida: Record<string, { updatedAt: string; cenas: { id: string; updatedAt: string; versoes: number; texto: string }[] }> = {}
          cursor.onsuccess = () => {
            const c = cursor.result
            if (!c) return resolve(saida)
            if (String(c.key).endsWith(':current')) {
              const u = (c.value as { universe: { updatedAt: string; scenes: { id: string; updatedAt: string; versions: unknown[]; doc: unknown }[] } }).universe
              saida[String(c.key)] = { updatedAt: u.updatedAt, cenas: u.scenes.map((s) => ({ id: s.id, updatedAt: s.updatedAt, versoes: s.versions.length, texto: JSON.stringify(s.doc) })) }
            }
            // As versões "Guardada sozinha" moram à parte, no aparelho: também não podem aparecer só por abrir.
            if (String(c.key).endsWith(':autos')) {
              const todas = Object.values(c.value as Record<string, unknown[]>).flat()
              saida[String(c.key)] = { updatedAt: '', cenas: todas.map((v) => ({ id: String((v as { id: string }).id), updatedAt: '', versoes: 1, texto: '' })) }
            }
            c.continue()
          }
        }
      }),
  )

// No celular, onde o botão de sair fica no alto.
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

test('abrir a cena e sair não grava nada', async ({ page }) => {
  await page.goto('/app/?exemplo=ostria')
  await expect(page.getByRole('navigation', { name: 'Áreas' })).toBeVisible()
  await page.waitForTimeout(2000)
  const antes = await guardado(page)
  expect(Object.keys(antes).length).toBeGreaterThan(0)

  for (let volta = 0; volta < 2; volta++) {
    await irPara(page, /^Escrever/)
    await expect(page.getByRole('textbox', { name: 'Texto da cena' })).toBeVisible()
    await page.waitForTimeout(1500)
    await page.getByRole('button', { name: 'Sair deste universo', exact: true }).click()
    await expect(page.getByRole('navigation', { name: 'Setores' })).toBeVisible()
    await page.waitForTimeout(800)
    if (volta === 0) {
      await page.getByRole('button', { name: /Ostria/ }).first().click()
      await expect(page.getByRole('navigation', { name: 'Áreas' })).toBeVisible()
    }
  }

  expect(await guardado(page)).toEqual(antes)
})
