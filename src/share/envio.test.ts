import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { CodexSnapshot } from './snapshot'

const sent: { round: number; done: () => void }[] = []
vi.mock('./server', async (real) => ({
  ...(await real<typeof import('./server')>()),
  publishCodex: (_c: unknown, _i: string, _k: string, s: CodexSnapshot) => new Promise<string>((ok) => sent.push({ round: s.combat!.round, done: () => ok('agora') })),
}))
const { publishNow } = await import('./useCodexSync')

const snap = (round: number) => ({ maps: [], sections: [], party: [], shown: null, scene: null, combat: { round, order: [] } }) as unknown as CodexSnapshot
const go = (round: number) => publishNow({ url: 'https://x', key: 'k' } as never, 'g', { id: 'mesa', key: 'k' }, snap(round))
const tick = () => new Promise((r) => setTimeout(r, 5))

describe('enviar aos jogadores', () => {
  beforeEach(() => void (sent.length = 0))

  it('um por vez, e o último pedido é o último a chegar: o que se escondeu não volta', async () => {
    const all = [go(1)]
    await tick()
    all.push(go(2), go(3))
    await tick()
    expect(sent.map((s) => s.round)).toEqual([1])
    sent[0].done()
    await tick()
    // O do meio já estava velho: nem saiu.
    expect(sent.map((s) => s.round)).toEqual([1, 3])
    sent[1].done()
    expect(await Promise.all(all)).toEqual([true, true, true])
  })
})
