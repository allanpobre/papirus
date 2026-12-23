// @vitest-environment jsdom
import type { SupabaseClient } from '@supabase/supabase-js'
import { expect, it, vi } from 'vitest'
import { bringAllTreinos } from './cloud'
import { savedTreinoIds } from './treino'

it('traz todos os treinos, página por página, e avisa se não ficaram gravados', async () => {
  const rows = Array.from({ length: 1200 }, (_, i) => ({ id: `t${i}`, day: '2026-12-01', prompt: 'p', daily: false, minutes: 5, target: 0, unit: 'palavras', words: 1, chars: 1, seconds: 60, done: true, text: 'x', at: `2026-12-01T00:00:${i}Z` }))
  const from = () => {
    let slice: [number, number] = [0, 1000]
    const q = {
      select: () => q,
      eq: () => q,
      order: () => q,
      // O servidor devolve no máximo 300 por vez, menos do que se pede.
      range: (a: number, b: number) => {
        slice = [a, Math.min(b + 1, a + 300)]
        return q
      },
      limit: (n: number) => {
        slice = [0, n]
        return q
      },
      then: (ok: (r: unknown) => unknown) => Promise.resolve({ data: rows.slice(...slice), error: null }).then(ok),
    }
    return q
  }
  const sb = { from } as unknown as SupabaseClient
  await bringAllTreinos(sb, 'ana')
  expect(savedTreinoIds().size).toBe(1200)

  // Sem espaço: valem na tela, mas não estão gravados.
  localStorage.clear()
  const cheio = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('QuotaExceededError')
  })
  await expect(bringAllTreinos(sb, 'ana')).rejects.toThrow('Sem espaço')
  cheio.mockRestore()
})
