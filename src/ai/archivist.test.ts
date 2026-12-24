import { expect, it, vi } from 'vitest'
import { universeSettingsSchema } from '../model/schema'
import { createUniverse } from '../model/universe'
import { askArchivist } from './archivist'

const config = { apiKey: 'sk-ant-teste', model: 'x', effort: 'low' as const }

it('num universo que nunca usa IA, a pergunta para antes de qualquer envio', async () => {
  const rede = vi.spyOn(globalThis, 'fetch')
  await expect(askArchivist({ noAi: true }, config, 'fichas', 'pergunta')).rejects.toThrow('nunca usa IA')
  expect(rede).not.toHaveBeenCalled()
  rede.mockRestore()
})

it('sem a escolha, o universo fica como era; um valor estranho conta como ligado', () => {
  const settings = createUniverse('X').settings
  expect(universeSettingsSchema.parse(settings).noAi).toBeUndefined()
  expect(universeSettingsSchema.parse({ ...settings, noAi: true }).noAi).toBe(true)
  expect(universeSettingsSchema.parse({ ...settings, noAi: 'talvez' }).noAi).toBe(true)
})
