import { irPara } from './areas.ts'
import { expect, type BrowserContext, type Page } from './fixtures.ts'

/* Uma mesa com jogadores de mentira: o servidor dos convites em memória e a campanha de Ostria ligada a ele. */
export const SERVER = 'https://papirus-teste.supabase.co'

/** As funções do supabase/codex.sql, em memória. */
export async function fakeCodex(context: BrowserContext) {
  const store = new Map<string, { data: unknown; updated_at: string }>()
  await context.route(`${SERVER}/rest/v1/rpc/*`, async (route) => {
    const fn = route.request().url().split('/rpc/')[1].split('?')[0]
    const body = route.request().postDataJSON() as Record<string, string>
    const json = (data: unknown) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(data), headers: { 'access-control-allow-origin': '*' } })
    if (fn === 'codex_put') {
      const updated_at = new Date().toISOString()
      store.set(body.codex_id, { data: body.codex_data, updated_at })
      return json(updated_at)
    }
    const row = store.get(body.codex_id)
    return json(fn === 'codex_get' && row ? [row] : [])
  })
  await context.route(`${SERVER}/realtime/v1/api/**`, (route) => route.abort())
}

/** Ostria com o servidor configurado, aberta na Mesa de RPG. */
export async function ostria(page: Page, baseURL: string) {
  await page.goto('/app/?exemplo=ostria')
  await expect(page.getByRole('button', { name: 'Continuar escrevendo' })).toBeVisible()
  await irPara(page, 'Ajustes e dados')
  // O servidor próprio fica em Ajustes › Avançado (fechado).
  await page.getByRole('navigation', { name: 'Categorias dos ajustes' }).getByText('Avançado').click()
  await page.getByRole('navigation', { name: 'Categorias dos ajustes' }).getByRole('button', { name: 'Servidor próprio' }).click()
  await page.getByRole('textbox', { name: 'Endereço do projeto' }).fill(SERVER)
  await page.getByRole('textbox', { name: 'Chave pública (anon key)' }).fill('eyJ.chave-de-teste')
  await page.getByRole('textbox', { name: 'Endereço público do Papirus' }).fill(baseURL + '/')
  await irPara(page, 'Mesa')
}
